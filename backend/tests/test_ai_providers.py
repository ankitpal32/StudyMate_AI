import json
import os
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import httpx
from pydantic import BaseModel

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.services import ai_providers  # noqa: E402
from app.services.ai_providers import (  # noqa: E402
    AIProviderManager,
    CostGuard,
    GeminiProvider,
    GroqProvider,
    OllamaProvider,
    OpenRouterProvider,
    ProviderError,
)


class SampleSchema(BaseModel):
    title: str
    points: list[str]


class HybridAIProvidersTests(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.orig_usage_file = ai_providers.USAGE_FILE
        ai_providers.USAGE_FILE = os.path.join(self.tmp_dir.name, "provider_usage.json")

    def tearDown(self):
        ai_providers.USAGE_FILE = self.orig_usage_file
        self.tmp_dir.cleanup()

    def test_01_cost_guard_blocks_paid_and_unverified_models(self):
        guard = CostGuard()
        with patch.dict(os.environ, {"AI_ZERO_COST_ONLY": "true", "GEMINI_FREE_TIER_ONLY": "true", "OPENROUTER_ENABLED": "false"}):
            # OpenRouter disabled by default
            with self.assertRaises(ProviderError) as ctx_or:
                guard.validate_provider_and_model("openrouter", "openrouter/free")
            self.assertEqual(ctx_or.exception.reason, "cost_blocked")

            # Unverified/paid Groq model blocked
            with self.assertRaises(ProviderError) as ctx_groq:
                guard.validate_provider_and_model("groq", "paid-enterprise-model")
            self.assertEqual(ctx_groq.exception.reason, "cost_blocked")

            # Paid Gemini model blocked under GEMINI_FREE_TIER_ONLY=true
            with self.assertRaises(ProviderError) as ctx_gem:
                guard.validate_provider_and_model("gemini", "gemini-2.5-pro-paid")
            self.assertEqual(ctx_gem.exception.reason, "cost_blocked")

            # Ollama cloud model blocked
            with self.assertRaises(ProviderError) as ctx_oll:
                guard.validate_provider_and_model("ollama", "qwen3:cloud")
            self.assertEqual(ctx_oll.exception.reason, "cost_blocked")

            # Approved free/local models pass
            guard.validate_provider_and_model("groq", "openai/gpt-oss-20b")
            guard.validate_provider_and_model("gemini", "gemini-3.8-flash")
            guard.validate_provider_and_model("ollama", "llama3.2:1b")

    def test_02_groq_retry_after_and_non_retryable_auth(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "gsk_test_123", "GROQ_MODEL": "openai/gpt-oss-20b"}):
            p = GroqProvider()
            rl_resp = SimpleNamespace(
                status_code=429,
                headers={"Retry-After": "12"},
                json=lambda: {},
            )
            with patch("httpx.post", return_value=rl_resp):
                with self.assertRaises(ProviderError) as ctx:
                    p.generate_text("Hi", timeout=10.0, max_tokens=256)
                self.assertEqual(ctx.exception.reason, "rate_limit")
                self.assertEqual(ctx.exception.retry_after, 12)

            auth_resp = SimpleNamespace(status_code=401, headers={}, json=lambda: {})
            with patch("httpx.post", return_value=auth_resp):
                with self.assertRaises(ProviderError) as ctx_auth:
                    p.generate_text("Hi", timeout=10.0, max_tokens=256)
                self.assertEqual(ctx_auth.exception.reason, "auth_error")

    def test_03_ollama_default_llama32_1b_health_and_local_inference(self):
        with patch.dict(os.environ, {"OLLAMA_ENABLED": "true", "OLLAMA_BASE_URL": "http://localhost:11434", "OLLAMA_MODEL": "llama3.2:1b"}):
            p = OllamaProvider()
            self.assertEqual(p.get_model(), "llama3.2:1b")
            tags_ok = SimpleNamespace(status_code=200, json=lambda: {"models": [{"name": "llama3.2:1b"}]})
            with patch("httpx.get", return_value=tags_ok):
                h = p.health_check()
                self.assertTrue(h["reachable"])
                self.assertTrue(h["model_available"])

            chat_ok = SimpleNamespace(
                status_code=200,
                json=lambda: {"message": {"content": "Local llama3.2:1b response"}, "prompt_eval_count": 12, "eval_count": 8},
            )
            with patch("httpx.post", return_value=chat_ok):
                resp = p.generate_text("Explain variables", timeout=90.0, max_tokens=512)
                self.assertEqual(resp.data, "Local llama3.2:1b response")
                self.assertEqual(resp.mode, "local")
                self.assertEqual(resp.input_tokens, 12)
                self.assertEqual(resp.output_tokens, 8)

    def test_04_privacy_consent_routing_and_failover(self):
        env = {
            "GROQ_API_KEY": "gsk_secret_key_never_log",
            "GEMINI_API_KEY": "AIza_secret_key_never_log",
            "GROQ_MODEL": "openai/gpt-oss-20b",
            "GEMINI_MODEL": "gemini-3.8-flash",
            "OLLAMA_ENABLED": "true",
            "OLLAMA_MODEL": "llama3.2:1b",
            "AI_EXTERNAL_PROVIDER_CONSENT_REQUIRED": "true",
            "AI_ALLOW_EXTERNAL_DOCUMENT_CONTEXT": "false",
        }
        with patch.dict(os.environ, env):
            mgr = AIProviderManager()

            # 1. Privacy mode active (consent=false): must route ONLY to Ollama, never cloud
            with patch.object(
                mgr.providers["groq"], "generate_text", side_effect=AssertionError("Groq should not be called without consent")
            ), patch.object(
                mgr.providers["ollama"],
                "generate_text",
                return_value=ai_providers.ProviderResponse(
                    provider="ollama", model="llama3.2:1b", mode="local", data="Local private answer"
                ),
            ):
                res = mgr.generate_response("SECRET_DOC_TEXT: explain this", has_document_context=True)
                self.assertEqual(res.provider, "ollama")
                self.assertEqual(res.data, "Local private answer")

            # 2. Authorize external consent: Groq 429 -> Gemini success
            mgr.set_external_consent(True)
            with patch.object(
                mgr.providers["groq"],
                "generate_text",
                side_effect=ProviderError("groq", "rate_limit", "429", 429, retry_after=10),
            ), patch.object(
                mgr.providers["gemini"],
                "generate_structured",
                return_value=ai_providers.ProviderResponse(
                    provider="gemini",
                    model="gemini-3.8-flash",
                    mode="cloud",
                    data=SampleSchema(title="Sum", points=["p1"]),
                    input_tokens=20,
                    output_tokens=10,
                ),
            ):
                sum_res = mgr.generate_summary("Doc context", schema_model=SampleSchema, has_document_context=True)
                self.assertEqual(sum_res.provider, "gemini")
                self.assertEqual(sum_res.data.title, "Sum")

            # Verify usage file never contains secrets or document text
            with open(ai_providers.USAGE_FILE, "r", encoding="utf-8") as f:
                raw_usage = f.read()
            self.assertNotIn("gsk_secret", raw_usage)
            self.assertNotIn("AIza_secret", raw_usage)
            self.assertNotIn("SECRET_DOC_TEXT", raw_usage)

            status_report = mgr.get_usage_status(check_health=False)
            self.assertEqual(status_report["privacy_mode"], "hybrid_cloud_authorized")
            self.assertTrue(status_report["cost_guard"]["zero_cost_only"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
