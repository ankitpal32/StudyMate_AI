import json
import logging
import os
import re
import time
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any, Dict, List, Optional, Type

import httpx
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.genai.errors import ClientError, ServerError
from pydantic import BaseModel

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
load_dotenv(os.path.join(BASE_DIR, ".env"))
load_dotenv()

USAGE_FILE = os.path.join(BASE_DIR, "storage", "provider_usage.json")

# Verified free-tier / local model allowlists
APPROVED_GROQ_FREE_MODELS = {
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-safeguard-20b",
    "qwen/qwen3.8-27b",
    "llama-3.1-8b-instant",
    "llama-3.3-70b-versatile",
}

APPROVED_GEMINI_FREE_MODELS = {
    "gemini-3.8-flash",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
}

# Errors eligible for failover vs non-retryable config/validation errors
FAILOVER_ELIGIBLE_REASONS = {"rate_limit", "timeout", "unavailable"}
NON_RETRYABLE_REASONS = {"auth_error", "invalid_config", "invalid_request", "cost_blocked"}


def _env_bool(key: str, default: bool) -> bool:
    raw = os.getenv(key)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(key: str, default: int) -> int:
    raw = os.getenv(key)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


class ProviderError(Exception):
    """Structured error raised by an AI provider or CostGuard."""

    def __init__(
        self,
        provider: str,
        reason: str,
        message: str,
        status_code: Optional[int] = None,
        retry_after: Optional[int] = None,
    ):
        super().__init__(message)
        self.provider = provider
        self.reason = reason
        self.message = message
        self.status_code = status_code
        self.retry_after = retry_after


class ProviderResponse(BaseModel):
    """Consistent internal response format across all providers."""

    provider: str
    model: str
    mode: str  # "cloud" | "local"
    data: Any
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    latency_ms: int = 0


def _extract_json_text(raw_text: str) -> str:
    text = (raw_text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
    if fence_match:
        return fence_match.group(1).strip()
    return text


def _build_schema_prompt(prompt: str, schema_model: Type[BaseModel]) -> str:
    schema_json = json.dumps(schema_model.model_json_schema(), indent=2)
    return (
        f"{prompt}\n\n"
        "Respond with ONLY valid JSON (no markdown fences, no extra prose) matching this JSON Schema:\n"
        f"{schema_json}"
    )


def _parse_retry_after(headers: Any) -> Optional[int]:
    if not headers:
        return None
    raw = headers.get("retry-after") or headers.get("Retry-After")
    if not raw:
        return None
    try:
        return max(1, int(float(str(raw).strip())))
    except ValueError:
        return None


class CostGuard:
    """Centralized strict ₹0 cost enforcement policy."""

    def policy_summary(self) -> Dict[str, Any]:
        return {
            "zero_cost_only": _env_bool("AI_ZERO_COST_ONLY", True),
            "allow_paid_models": _env_bool("AI_ALLOW_PAID_MODELS", False),
            "allow_paid_fallback": _env_bool("AI_ALLOW_PAID_FALLBACK", False),
            "gemini_free_tier_only": _env_bool("GEMINI_FREE_TIER_ONLY", True),
            "openrouter_enabled": _env_bool("OPENROUTER_ENABLED", False),
        }

    def validate_provider_and_model(self, provider_name: str, model: str) -> None:
        zero_cost = _env_bool("AI_ZERO_COST_ONLY", True)
        allow_paid = _env_bool("AI_ALLOW_PAID_MODELS", False)

        if not model or not model.strip():
            raise ProviderError(provider_name, "cost_blocked", f"Model is not configured for '{provider_name}'.")

        m = model.strip()

        if provider_name == "openrouter":
            if not _env_bool("OPENROUTER_ENABLED", False):
                raise ProviderError("openrouter", "cost_blocked", "OpenRouter is disabled by default (OPENROUTER_ENABLED=false).")
            if (zero_cost or not allow_paid) and not (m == "openrouter/free" or m.endswith(":free")):
                raise ProviderError(
                    "openrouter",
                    "cost_blocked",
                    f"Blocked non-free OpenRouter model '{m}'. Only ':free' models or 'openrouter/free' are permitted.",
                )
            return

        if provider_name == "ollama":
            if ":cloud" in m.lower() or m.lower().endswith("-cloud"):
                raise ProviderError("ollama", "cost_blocked", f"Blocked Ollama cloud model '{m}'. Only local models are permitted.")
            return

        if provider_name == "groq":
            if zero_cost or not allow_paid:
                extra = {
                    x.strip()
                    for x in os.getenv("GROQ_APPROVED_FREE_MODELS", "").split(",")
                    if x.strip()
                }
                allowed = APPROVED_GROQ_FREE_MODELS | extra
                if m not in allowed:
                    raise ProviderError(
                        "groq",
                        "cost_blocked",
                        f"Blocked unverified/non-free Groq model '{m}'. Add to verified free allowlist if eligible.",
                    )
            return

        if provider_name == "gemini":
            if zero_cost or not allow_paid or _env_bool("GEMINI_FREE_TIER_ONLY", True):
                extra = {
                    x.strip()
                    for x in os.getenv("GEMINI_APPROVED_FREE_MODELS", "").split(",")
                    if x.strip()
                }
                allowed = APPROVED_GEMINI_FREE_MODELS | extra
                if m not in allowed:
                    raise ProviderError(
                        "gemini",
                        "cost_blocked",
                        f"Blocked unverified/paid Gemini model '{m}' under GEMINI_FREE_TIER_ONLY=true.",
                    )


cost_guard = CostGuard()


class BaseAIProvider(ABC):
    name: str = "base"
    display_name: str = "Base"
    mode: str = "cloud"

    @abstractmethod
    def is_enabled(self) -> bool:
        ...

    @abstractmethod
    def is_configured(self) -> bool:
        ...

    @abstractmethod
    def get_model(self) -> str:
        ...

    @abstractmethod
    def _call_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        ...

    @abstractmethod
    def _call_structured(
        self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int
    ) -> ProviderResponse:
        ...

    def health_check(self) -> Dict[str, Any]:
        if not self.is_enabled():
            return {"reachable": False, "eligible": False, "detail": "Disabled in configuration"}
        if not self.is_configured():
            return {"reachable": False, "eligible": False, "detail": "API key or model not configured"}
        try:
            cost_guard.validate_provider_and_model(self.name, self.get_model())
            return {"reachable": True, "eligible": True, "detail": "Eligible & configured"}
        except ProviderError as err:
            return {"reachable": False, "eligible": False, "detail": err.message}

    def generate_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        cost_guard.validate_provider_and_model(self.name, self.get_model())
        return self._call_text(prompt, timeout=timeout, max_tokens=max_tokens)

    def generate_structured(
        self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int
    ) -> ProviderResponse:
        cost_guard.validate_provider_and_model(self.name, self.get_model())
        return self._call_structured(prompt, schema_model=schema_model, timeout=timeout, max_tokens=max_tokens)


class GroqProvider(BaseAIProvider):
    name = "groq"
    display_name = "Groq (Free Tier)"
    mode = "cloud"

    def __init__(self):
        self.base_url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")

    def is_enabled(self) -> bool:
        return _env_bool("GROQ_ENABLED", True)

    def _get_api_key(self) -> str:
        return os.getenv("GROQ_API_KEY", "").strip()

    def get_model(self) -> str:
        raw = os.getenv("GROQ_MODEL", "").strip()
        return raw or "openai/gpt-oss-20b"

    def is_configured(self) -> bool:
        key = self._get_api_key()
        return self.is_enabled() and bool(key and not key.startswith("your_"))

    def _post_chat(self, prompt: str, timeout: float, max_tokens: int, json_mode: bool) -> ProviderResponse:
        api_key = self._get_api_key()
        if not self.is_enabled():
            raise ProviderError(self.name, "invalid_config", "Groq is disabled (GROQ_ENABLED=false).")
        if not api_key or api_key.startswith("your_"):
            raise ProviderError(self.name, "invalid_config", "GROQ_API_KEY is not configured.")

        model = self.get_model()
        payload: Dict[str, Any] = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2,
            "max_tokens": max_tokens,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        t0 = time.monotonic()
        try:
            res = httpx.post(f"{self.base_url}/chat/completions", headers=headers, json=payload, timeout=timeout)
        except httpx.TimeoutException as exc:
            raise ProviderError(self.name, "timeout", f"Groq timed out after {timeout}s.") from exc
        except httpx.HTTPError as exc:
            raise ProviderError(self.name, "unavailable", f"Groq connection error: {exc}") from exc

        retry_after = _parse_retry_after(getattr(res, "headers", None))
        if res.status_code == 429:
            raise ProviderError(self.name, "rate_limit", "Groq rate limit exceeded (HTTP 429).", 429, retry_after)
        if res.status_code in (401, 403):
            raise ProviderError(self.name, "auth_error", f"Groq authentication failed (HTTP {res.status_code}).", res.status_code)
        if res.status_code in (400, 404, 422):
            raise ProviderError(self.name, "invalid_request", f"Groq rejected request/model (HTTP {res.status_code}).", res.status_code)
        if res.status_code >= 500:
            raise ProviderError(self.name, "unavailable", f"Groq server error (HTTP {res.status_code}).", res.status_code)

        body = res.json()
        content = body.get("choices", [{}])[0].get("message", {}).get("content", "")
        if not content:
            raise ProviderError(self.name, "invalid_output", "Groq returned an empty response.")

        usage = body.get("usage") or {}
        return ProviderResponse(
            provider=self.name,
            model=model,
            mode=self.mode,
            data=content,
            input_tokens=usage.get("prompt_tokens"),
            output_tokens=usage.get("completion_tokens"),
            latency_ms=int((time.monotonic() - t0) * 1000),
        )

    def _call_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        return self._post_chat(prompt, timeout=timeout, max_tokens=max_tokens, json_mode=False)

    def _call_structured(self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int) -> ProviderResponse:
        resp = self._post_chat(_build_schema_prompt(prompt, schema_model), timeout=timeout, max_tokens=max_tokens, json_mode=True)
        try:
            resp.data = schema_model.model_validate_json(_extract_json_text(resp.data))
            return resp
        except Exception as exc:
            raise ProviderError(self.name, "invalid_output", f"Groq returned invalid structured JSON: {exc}") from exc


class GeminiProvider(BaseAIProvider):
    name = "gemini"
    display_name = "Google Gemini (Free Tier)"
    mode = "cloud"

    def is_enabled(self) -> bool:
        return _env_bool("GEMINI_ENABLED", True)

    def _get_api_key(self) -> str:
        return os.getenv("GEMINI_API_KEY", "").strip()

    def get_model(self) -> str:
        raw = os.getenv("GEMINI_MODEL", "").strip()
        return raw or "gemini-3.8-flash"

    def is_configured(self) -> bool:
        key = self._get_api_key()
        return self.is_enabled() and bool(key and not key.startswith("your_"))

    def _get_client(self):
        return genai.Client(api_key=self._get_api_key())

    def _handle_gemini_exception(self, err: Exception) -> None:
        if isinstance(err, ClientError):
            txt = str(err)
            if "429" in txt or "RESOURCE_EXHAUSTED" in txt:
                raise ProviderError(self.name, "rate_limit", "Gemini free-tier quota exhausted (HTTP 429).", 429) from err
            if "401" in txt or "403" in txt or "API_KEY_INVALID" in txt:
                raise ProviderError(self.name, "auth_error", "Gemini API key is invalid or unauthorized.", 401) from err
            raise ProviderError(self.name, "invalid_request", f"Gemini rejected request: {txt}", 400) from err
        if isinstance(err, ServerError):
            raise ProviderError(self.name, "unavailable", "Gemini service temporarily unavailable (503).", 503) from err
        raise ProviderError(self.name, "unavailable", f"Gemini error: {err}") from err

    def _call_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        if not self.is_configured():
            raise ProviderError(self.name, "invalid_config", "GEMINI_API_KEY is missing or Gemini is disabled.")
        model = self.get_model()
        t0 = time.monotonic()
        try:
            resp = self._get_client().models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(max_output_tokens=max_tokens),
            )
            if not getattr(resp, "text", None):
                raise ProviderError(self.name, "invalid_output", "Gemini returned an empty response.")
            meta = getattr(resp, "usage_metadata", None)
            return ProviderResponse(
                provider=self.name,
                model=model,
                mode=self.mode,
                data=resp.text,
                input_tokens=getattr(meta, "prompt_token_count", None) if meta else None,
                output_tokens=getattr(meta, "candidates_token_count", None) if meta else None,
                latency_ms=int((time.monotonic() - t0) * 1000),
            )
        except ProviderError:
            raise
        except Exception as err:
            self._handle_gemini_exception(err)
            raise

    def _call_structured(self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int) -> ProviderResponse:
        if not self.is_configured():
            raise ProviderError(self.name, "invalid_config", "GEMINI_API_KEY is missing or Gemini is disabled.")
        model = self.get_model()
        t0 = time.monotonic()
        try:
            resp = self._get_client().models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=schema_model,
                    max_output_tokens=max_tokens,
                ),
            )
            parsed = getattr(resp, "parsed", None)
            if parsed is None and getattr(resp, "text", None):
                parsed = schema_model.model_validate_json(_extract_json_text(resp.text))
            if parsed is None:
                raise ProviderError(self.name, "invalid_output", "Gemini returned an empty structured response.")
            meta = getattr(resp, "usage_metadata", None)
            return ProviderResponse(
                provider=self.name,
                model=model,
                mode=self.mode,
                data=parsed,
                input_tokens=getattr(meta, "prompt_token_count", None) if meta else None,
                output_tokens=getattr(meta, "candidates_token_count", None) if meta else None,
                latency_ms=int((time.monotonic() - t0) * 1000),
            )
        except ProviderError:
            raise
        except Exception as err:
            self._handle_gemini_exception(err)
            raise


class OllamaProvider(BaseAIProvider):
    name = "ollama"
    display_name = "Ollama (Local)"
    mode = "local"

    def is_enabled(self) -> bool:
        return _env_bool("OLLAMA_ENABLED", True)

    def get_base_url(self) -> str:
        return os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")

    def get_model(self) -> str:
        raw = os.getenv("OLLAMA_MODEL", "").strip()
        return raw or "llama3.2:1b"

    def is_configured(self) -> bool:
        return self.is_enabled() and bool(self.get_base_url() and self.get_model())

    def health_check(self) -> Dict[str, Any]:
        if not self.is_enabled():
            return {"reachable": False, "eligible": False, "model_available": False, "detail": "Disabled (OLLAMA_ENABLED=false)"}
        try:
            cost_guard.validate_provider_and_model(self.name, self.get_model())
        except ProviderError as err:
            return {"reachable": False, "eligible": False, "model_available": False, "detail": err.message}

        try:
            res = httpx.get(f"{self.get_base_url()}/api/tags", timeout=2.5)
            if res.status_code != 200:
                return {"reachable": False, "eligible": False, "model_available": False, "detail": f"HTTP {res.status_code}"}
            models = [m.get("name", "") for m in res.json().get("models", [])]
            target = self.get_model()
            model_ok = any(m == target or m.startswith(f"{target}:") for m in models)
            return {
                "reachable": True,
                "eligible": model_ok,
                "model_available": model_ok,
                "available_models": models,
                "detail": "Local model ready" if model_ok else f"Model '{target}' not found locally (run: ollama pull {target})",
            }
        except Exception as exc:
            return {"reachable": False, "eligible": False, "model_available": False, "detail": f"Offline ({exc.__class__.__name__})"}

    def _post_chat(self, prompt: str, timeout: float, max_tokens: int, format_json: bool) -> ProviderResponse:
        if not self.is_enabled():
            raise ProviderError(self.name, "invalid_config", "Ollama is disabled (OLLAMA_ENABLED=false).")
        model = self.get_model()
        payload: Dict[str, Any] = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "stream": False,
            "options": {"num_predict": max_tokens},
        }
        if format_json:
            payload["format"] = "json"
        t0 = time.monotonic()
        try:
            res = httpx.post(f"{self.get_base_url()}/api/chat", json=payload, timeout=timeout)
        except httpx.TimeoutException as exc:
            raise ProviderError(self.name, "timeout", f"Ollama timed out after {timeout}s.") from exc
        except httpx.HTTPError as exc:
            raise ProviderError(self.name, "unavailable", f"Ollama unreachable at {self.get_base_url()}.") from exc

        if res.status_code == 404:
            raise ProviderError(self.name, "invalid_request", f"Ollama model '{model}' not found locally.", 404)
        if res.status_code >= 400:
            raise ProviderError(self.name, "unavailable", f"Ollama error (HTTP {res.status_code}).", res.status_code)

        body = res.json()
        content = body.get("message", {}).get("content", "")
        if not content:
            raise ProviderError(self.name, "invalid_output", "Ollama returned an empty response.")

        return ProviderResponse(
            provider=self.name,
            model=model,
            mode=self.mode,
            data=content,
            input_tokens=body.get("prompt_eval_count"),
            output_tokens=body.get("eval_count"),
            latency_ms=int((time.monotonic() - t0) * 1000),
        )

    def _call_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        return self._post_chat(prompt, timeout=timeout, max_tokens=max_tokens, format_json=False)

    def _call_structured(self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int) -> ProviderResponse:
        resp = self._post_chat(_build_schema_prompt(prompt, schema_model), timeout=timeout, max_tokens=max_tokens, format_json=True)
        try:
            resp.data = schema_model.model_validate_json(_extract_json_text(resp.data))
            return resp
        except Exception as exc:
            raise ProviderError(self.name, "invalid_output", f"Ollama returned invalid structured JSON: {exc}") from exc


class OpenRouterProvider(BaseAIProvider):
    name = "openrouter"
    display_name = "OpenRouter (Optional Free)"
    mode = "cloud"

    def __init__(self):
        self.base_url = os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1").rstrip("/")

    def is_enabled(self) -> bool:
        return _env_bool("OPENROUTER_ENABLED", False)

    def _get_api_key(self) -> str:
        return os.getenv("OPENROUTER_API_KEY", "").strip()

    def get_model(self) -> str:
        raw = os.getenv("OPENROUTER_MODEL", "").strip()
        return raw or "openrouter/free"

    def is_configured(self) -> bool:
        key = self._get_api_key()
        return self.is_enabled() and bool(key and not key.startswith("your_"))

    def _post_chat(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        api_key = self._get_api_key()
        if not self.is_enabled():
            raise ProviderError(self.name, "cost_blocked", "OpenRouter is disabled (OPENROUTER_ENABLED=false).")
        if not api_key or api_key.startswith("your_"):
            raise ProviderError(self.name, "invalid_config", "OPENROUTER_API_KEY is not configured.")

        model = self.get_model()
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "StudyMate AI",
        }
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2,
            "max_tokens": max_tokens,
        }
        t0 = time.monotonic()
        try:
            res = httpx.post(f"{self.base_url}/chat/completions", headers=headers, json=payload, timeout=timeout)
        except httpx.TimeoutException as exc:
            raise ProviderError(self.name, "timeout", f"OpenRouter timed out after {timeout}s.") from exc
        except httpx.HTTPError as exc:
            raise ProviderError(self.name, "unavailable", f"OpenRouter connection error: {exc}") from exc

        retry_after = _parse_retry_after(getattr(res, "headers", None))
        if res.status_code == 429:
            raise ProviderError(self.name, "rate_limit", "OpenRouter rate limit exceeded (HTTP 429).", 429, retry_after)
        if res.status_code in (401, 402, 403):
            raise ProviderError(self.name, "auth_error", f"OpenRouter auth/credit error (HTTP {res.status_code}).", res.status_code)
        if res.status_code in (400, 404, 422):
            raise ProviderError(self.name, "invalid_request", f"OpenRouter rejected request (HTTP {res.status_code}).", res.status_code)
        if res.status_code >= 500:
            raise ProviderError(self.name, "unavailable", f"OpenRouter server error (HTTP {res.status_code}).", res.status_code)

        body = res.json()
        content = body.get("choices", [{}])[0].get("message", {}).get("content", "")
        if not content:
            raise ProviderError(self.name, "invalid_output", "OpenRouter returned an empty response.")
        usage = body.get("usage") or {}
        return ProviderResponse(
            provider=self.name,
            model=model,
            mode=self.mode,
            data=content,
            input_tokens=usage.get("prompt_tokens"),
            output_tokens=usage.get("completion_tokens"),
            latency_ms=int((time.monotonic() - t0) * 1000),
        )

    def _call_text(self, prompt: str, timeout: float, max_tokens: int) -> ProviderResponse:
        return self._post_chat(prompt, timeout=timeout, max_tokens=max_tokens)

    def _call_structured(self, prompt: str, schema_model: Type[BaseModel], timeout: float, max_tokens: int) -> ProviderResponse:
        resp = self._post_chat(_build_schema_prompt(prompt, schema_model), timeout=timeout, max_tokens=max_tokens)
        try:
            resp.data = schema_model.model_validate_json(_extract_json_text(resp.data))
            return resp
        except Exception as exc:
            raise ProviderError(self.name, "invalid_output", f"OpenRouter returned invalid structured JSON: {exc}") from exc


class AIProviderManager:
    """Centralized Hybrid AI router with strict ₹0 cost guard, consent routing, and usage tracking."""

    def __init__(self):
        self.providers: Dict[str, BaseAIProvider] = {
            "groq": GroqProvider(),
            "gemini": GeminiProvider(),
            "ollama": OllamaProvider(),
            "openrouter": OpenRouterProvider(),
        }
        self.selected_provider: str = os.getenv("AI_DEFAULT_PROVIDER", "auto").strip().lower() or "auto"
        self.external_consent_override: Optional[bool] = None
        self.last_used_provider: Optional[str] = None
        self.usage_state: Dict[str, Any] = self._load_usage()

    def _today(self) -> str:
        return datetime.now().strftime("%Y-%m-%d")

    def _default_provider_stats(self) -> Dict[str, Any]:
        return {
            "date": self._today(),
            "requests_total": 0,
            "requests_today": 0,
            "success_count": 0,
            "error_count": 0,
            "rate_limit_count": 0,
            "input_tokens_total": 0,
            "output_tokens_total": 0,
            "status": "ready",
            "last_error": None,
            "retry_after_seconds": None,
            "last_used_at": None,
            "last_successful_request": None,
        }

    def _load_usage(self) -> Dict[str, Any]:
        loaded: Dict[str, Any] = {}
        if os.path.exists(USAGE_FILE):
            try:
                with open(USAGE_FILE, "r", encoding="utf-8") as f:
                    parsed = json.load(f)
                    if isinstance(parsed, dict):
                        loaded = parsed
            except (OSError, json.JSONDecodeError):
                loaded = {}

        providers_stats = loaded.get("providers", {})
        today = self._today()
        for name in self.providers:
            entry = providers_stats.get(name, self._default_provider_stats())
            if entry.get("date") != today:
                entry["date"] = today
                entry["requests_today"] = 0
            providers_stats[name] = entry

        return {
            "providers": providers_stats,
            "recent_requests": loaded.get("recent_requests", [])[-25:],
            "fallback_history": loaded.get("fallback_history", [])[-20:],
        }

    def _save_usage(self) -> None:
        try:
            os.makedirs(os.path.dirname(USAGE_FILE), exist_ok=True)
            with open(USAGE_FILE, "w", encoding="utf-8") as f:
                json.dump(self.usage_state, f, indent=2)
        except OSError as exc:
            logger.warning("Could not persist usage stats: %s", exc)

    def is_external_consent_granted(self) -> bool:
        if not _env_bool("AI_EXTERNAL_PROVIDER_CONSENT_REQUIRED", True):
            return True
        if self.external_consent_override is not None:
            return self.external_consent_override
        return _env_bool("AI_ALLOW_EXTERNAL_DOCUMENT_CONTEXT", False)

    def set_external_consent(self, allow: bool) -> bool:
        self.external_consent_override = bool(allow)
        return self.external_consent_override

    def get_routing_order(self) -> List[str]:
        primary = os.getenv("AI_PRIMARY_PROVIDER", "groq").strip().lower()
        secondary = os.getenv("AI_SECONDARY_PROVIDER", "gemini").strip().lower()
        local = os.getenv("AI_LOCAL_PROVIDER", "ollama").strip().lower()
        order: List[str] = []
        for p in [primary, secondary, "openrouter", local]:
            if p in self.providers and p not in order:
                order.append(p)
        return order

    def _record_event(
        self,
        provider_name: str,
        model: str,
        request_type: str,
        success: bool,
        input_tokens: Optional[int] = None,
        output_tokens: Optional[int] = None,
        error: Optional[ProviderError] = None,
    ) -> None:
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        today = self._today()
        stats = self.usage_state["providers"].setdefault(provider_name, self._default_provider_stats())
        if stats.get("date") != today:
            stats["date"] = today
            stats["requests_today"] = 0

        stats["requests_total"] = int(stats.get("requests_total", 0)) + 1
        stats["requests_today"] = int(stats.get("requests_today", 0)) + 1
        stats["last_used_at"] = now_str

        if success:
            stats["success_count"] = int(stats.get("success_count", 0)) + 1
            stats["status"] = "ready"
            stats["last_error"] = None
            stats["retry_after_seconds"] = None
            stats["last_successful_request"] = now_str
            if input_tokens:
                stats["input_tokens_total"] = int(stats.get("input_tokens_total", 0)) + int(input_tokens)
            if output_tokens:
                stats["output_tokens_total"] = int(stats.get("output_tokens_total", 0)) + int(output_tokens)
            self.last_used_provider = provider_name
        elif error:
            stats["error_count"] = int(stats.get("error_count", 0)) + 1
            if error.reason == "rate_limit":
                stats["rate_limit_count"] = int(stats.get("rate_limit_count", 0)) + 1
                stats["status"] = "rate_limited"
                stats["retry_after_seconds"] = error.retry_after
            elif error.reason == "auth_error":
                stats["status"] = "auth_error"
            elif error.reason == "cost_blocked":
                stats["status"] = "blocked"
            else:
                stats["status"] = "error"
            stats["last_error"] = error.message

        # Sanitized request log (never stores document content or API keys)
        self.usage_state["recent_requests"].append({
            "provider": provider_name,
            "model": model,
            "request_type": request_type,
            "timestamp": now_str,
            "success": success,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "error_status": None if success else (error.reason if error else "error"),
        })
        self.usage_state["recent_requests"] = self.usage_state["recent_requests"][-25:]
        self._save_usage()

    def _record_fallback(self, from_provider: str, to_provider: str, reason: str, request_type: str) -> None:
        self.usage_state["fallback_history"].append({
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "from": from_provider,
            "to": to_provider,
            "reason": reason,
            "request_type": request_type,
        })
        self.usage_state["fallback_history"] = self.usage_state["fallback_history"][-20:]
        self._save_usage()

    def _eligible_candidates(self, has_document_context: bool) -> List[BaseAIProvider]:
        consent_ok = self.is_external_consent_granted()
        allow_cloud = (not has_document_context) or consent_ok

        names = (
            [self.selected_provider]
            if (self.selected_provider != "auto" and self.selected_provider in self.providers)
            else self.get_routing_order()
        )

        candidates: List[BaseAIProvider] = []
        for name in names:
            p = self.providers[name]
            if not p.is_configured():
                continue
            if p.mode == "cloud" and not allow_cloud:
                continue
            try:
                cost_guard.validate_provider_and_model(p.name, p.get_model())
            except ProviderError as err:
                logger.warning("CostGuard blocked %s: %s", p.name, err.message)
                continue
            candidates.append(p)
        return candidates

    def set_selected_provider(self, provider_name: str) -> str:
        normalized = (provider_name or "auto").strip().lower()
        if normalized == "auto":
            self.selected_provider = "auto"
            return "auto"
        if normalized not in self.providers:
            raise ValueError(f"Unknown AI provider '{provider_name}'.")
        p = self.providers[normalized]
        if not p.is_configured():
            raise ValueError(f"Provider '{normalized}' is not configured or disabled.")
        cost_guard.validate_provider_and_model(p.name, p.get_model())
        self.selected_provider = normalized
        return normalized

    def _execute(
        self,
        request_type: str,
        prompt: str,
        schema_model: Optional[Type[BaseModel]] = None,
        has_document_context: bool = True,
        timeout: Optional[float] = None,
    ) -> ProviderResponse:
        req_timeout = float(timeout or _env_int("AI_REQUEST_TIMEOUT_SECONDS", 90))
        max_tokens = _env_int("AI_MAX_OUTPUT_TOKENS", 2048)
        max_retries = max(0, min(2, _env_int("AI_MAX_RETRIES", 1)))

        candidates = self._eligible_candidates(has_document_context=has_document_context)
        if not candidates:
            if has_document_context and not self.is_external_consent_granted():
                raise ProviderError(
                    "privacy_blocked",
                    "invalid_config",
                    "Privacy mode is active (local-only) and local Ollama is unavailable. Enable external cloud consent in Settings or start Ollama.",
                )
            raise ProviderError(
                "none",
                "invalid_config",
                "No eligible zero-cost AI provider is configured. Configure Groq, Gemini free tier, or local Ollama.",
            )

        errors: List[str] = []
        for idx, provider in enumerate(candidates):
            attempts = 1 + (max_retries if provider.mode == "cloud" else 0)
            for attempt in range(attempts):
                try:
                    if schema_model is not None:
                        resp = provider.generate_structured(prompt, schema_model=schema_model, timeout=req_timeout, max_tokens=max_tokens)
                    else:
                        resp = provider.generate_text(prompt, timeout=req_timeout, max_tokens=max_tokens)

                    self._record_event(
                        provider.name,
                        resp.model,
                        request_type,
                        success=True,
                        input_tokens=resp.input_tokens,
                        output_tokens=resp.output_tokens,
                    )
                    if idx > 0:
                        self._record_fallback(candidates[idx - 1].name, provider.name, "failover_success", request_type)
                    return resp
                except ProviderError as err:
                    self._record_event(provider.name, provider.get_model(), request_type, success=False, error=err)
                    errors.append(f"{provider.display_name}: {err.message}")

                    if err.reason in NON_RETRYABLE_REASONS:
                        break
                    # Only retry once on transient server error if not rate-limited with long Retry-After
                    if err.reason == "unavailable" and attempt < attempts - 1:
                        continue
                    break

        raise ProviderError("all", "unavailable", " | ".join(errors))

    # Shared Phase 2 Provider Interface Operations
    def generate_response(self, prompt: str, has_document_context: bool = True, timeout: Optional[float] = None) -> ProviderResponse:
        return self._execute("ask", prompt, schema_model=None, has_document_context=has_document_context, timeout=timeout)

    def generate_summary(
        self, prompt: str, schema_model: Type[BaseModel], has_document_context: bool = True, timeout: Optional[float] = None
    ) -> ProviderResponse:
        return self._execute("summary", prompt, schema_model=schema_model, has_document_context=has_document_context, timeout=timeout)

    def generate_mcqs(
        self, prompt: str, schema_model: Type[BaseModel], has_document_context: bool = True, timeout: Optional[float] = None
    ) -> ProviderResponse:
        return self._execute("mcqs", prompt, schema_model=schema_model, has_document_context=has_document_context, timeout=timeout)

    def generate_flashcards(
        self, prompt: str, schema_model: Type[BaseModel], has_document_context: bool = True, timeout: Optional[float] = None
    ) -> ProviderResponse:
        return self._execute("flashcards", prompt, schema_model=schema_model, has_document_context=has_document_context, timeout=timeout)

    def generate_study_plan(
        self, prompt: str, schema_model: Type[BaseModel], has_document_context: bool = True, timeout: Optional[float] = None
    ) -> ProviderResponse:
        return self._execute("study_plan", prompt, schema_model=schema_model, has_document_context=has_document_context, timeout=timeout)

    def health_check(self) -> Dict[str, Any]:
        return {name: p.health_check() for name, p in self.providers.items()}

    def get_usage_status(self, check_health: bool = False) -> Dict[str, Any]:
        consent_granted = self.is_external_consent_granted()
        providers_list = []
        for name in self.get_routing_order():
            p = self.providers[name]
            configured = p.is_configured()
            stats = self.usage_state["providers"].get(name, self._default_provider_stats())
            health = p.health_check() if (check_health or name == "ollama") else {
                "reachable": configured,
                "eligible": configured,
                "detail": "Configured" if configured else ("Disabled" if not p.is_enabled() else "Not configured"),
            }

            if not p.is_enabled():
                status_val = "disabled"
            elif not configured:
                status_val = "unconfigured"
            elif name == "ollama" and not health.get("reachable"):
                status_val = "offline"
            elif p.mode == "cloud" and not consent_granted:
                status_val = "consent_required"
            else:
                status_val = stats.get("status", "ready")

            providers_list.append({
                "name": p.name,
                "display_name": p.display_name,
                "mode": p.mode,
                "model": p.get_model(),
                "enabled": p.is_enabled(),
                "configured": configured,
                "eligible": bool(health.get("eligible", False)) and (p.mode == "local" or consent_granted),
                "status": status_val,
                "health": health,
                "requests_total": stats.get("requests_total", 0),
                "requests_today": stats.get("requests_today", 0),
                "rate_limit_count": stats.get("rate_limit_count", 0),
                "retry_after_seconds": stats.get("retry_after_seconds"),
                "input_tokens_total": stats.get("input_tokens_total", 0),
                "output_tokens_total": stats.get("output_tokens_total", 0),
                "last_error": stats.get("last_error"),
                "last_used_at": stats.get("last_used_at"),
                "last_successful_request": stats.get("last_successful_request"),
            })

        return {
            "selected_mode": self.selected_provider,
            "last_used_provider": self.last_used_provider,
            "failover_order": self.get_routing_order(),
            "privacy_mode": "local_only" if not consent_granted else "hybrid_cloud_authorized",
            "external_consent_required": _env_bool("AI_EXTERNAL_PROVIDER_CONSENT_REQUIRED", True),
            "external_consent_granted": consent_granted,
            "cost_guard": cost_guard.policy_summary(),
            "fallback_history": self.usage_state.get("fallback_history", [])[-10:],
            "recent_requests": self.usage_state.get("recent_requests", [])[-10:],
            "providers": providers_list,
        }


ai_manager = AIProviderManager()
