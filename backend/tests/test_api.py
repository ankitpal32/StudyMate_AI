import io
import os
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import docx
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.main import app  # noqa: E402
from app.services import ai_providers, document_manager, performance as perf_service  # noqa: E402
from app.services.ai_providers import ProviderError, ProviderResponse  # noqa: E402
from app.services.rag import Flashcard, FlashcardSet, MCQ, MCQSet, StudySummary  # noqa: E402
from app.services.study_plan import StudyDay, StudyPlan  # noqa: E402


class StudyMateBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp_dir = tempfile.TemporaryDirectory()
        cls.orig_docs_file = document_manager.DOCUMENTS_FILE
        cls.orig_perf_file = perf_service.PERFORMANCE_FILE
        cls.orig_usage_file = ai_providers.USAGE_FILE

        document_manager.DOCUMENTS_FILE = os.path.join(cls.tmp_dir.name, "documents.json")
        perf_service.PERFORMANCE_FILE = os.path.join(cls.tmp_dir.name, "performance.json")
        ai_providers.USAGE_FILE = os.path.join(cls.tmp_dir.name, "provider_usage.json")

        cls.client = TestClient(app)
        cls.created_doc_ids = []

    @classmethod
    def tearDownClass(cls):
        for doc_id in list(cls.created_doc_ids):
            try:
                cls.client.delete(f"/documents/{doc_id}")
            except Exception:
                pass
        document_manager.DOCUMENTS_FILE = cls.orig_docs_file
        perf_service.PERFORMANCE_FILE = cls.orig_perf_file
        ai_providers.USAGE_FILE = cls.orig_usage_file
        cls.tmp_dir.cleanup()

    def test_01_root_and_health(self):
        r_root = self.client.get("/")
        self.assertEqual(r_root.status_code, 200)
        self.assertEqual(r_root.json()["status"], "success")

        r_health = self.client.get("/health")
        self.assertEqual(r_health.status_code, 200)
        self.assertEqual(r_health.json()["status"], "healthy")

    def test_02_upload_validation_errors(self):
        # Unsupported extension
        r_bad = self.client.post(
            "/upload",
            files={"file": ("archive.zip", b"PK\x05\x06dummy", "application/zip")},
        )
        self.assertEqual(r_bad.status_code, 400)

        # Empty file
        r_empty = self.client.post(
            "/upload",
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        self.assertEqual(r_empty.status_code, 400)

        # Oversized (> 10 MB)
        oversized = b"A" * (10 * 1024 * 1024 + 10)
        r_over = self.client.post(
            "/upload",
            files={"file": ("huge.txt", oversized, "text/plain")},
        )
        self.assertEqual(r_over.status_code, 413)

    def test_03_upload_txt_docx_duplicate_and_list(self):
        # Upload TXT
        txt_content = b"Kubernetes Pods are the smallest deployable units of computing in a cluster."
        r_txt = self.client.post(
            "/upload",
            files={"file": ("k8s_notes.txt", txt_content, "text/plain")},
        )
        self.assertEqual(r_txt.status_code, 200, r_txt.text)
        txt_doc = r_txt.json()["document"]
        self.created_doc_ids.append(txt_doc["document_id"])

        # Duplicate upload should return 409 Conflict
        r_dup = self.client.post(
            "/upload",
            files={"file": ("k8s_notes_copy.txt", txt_content, "text/plain")},
        )
        self.assertEqual(r_dup.status_code, 409)

        # Upload DOCX
        doc = docx.Document()
        doc.add_paragraph("Docker containers package software and dependencies into standardized units.")
        buf = io.BytesIO()
        doc.save(buf)
        r_docx = self.client.post(
            "/upload",
            files={
                "file": (
                    "docker_notes.docx",
                    buf.getvalue(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        self.assertEqual(r_docx.status_code, 200, r_docx.text)
        docx_doc = r_docx.json()["document"]
        self.created_doc_ids.append(docx_doc["document_id"])

        # List documents
        r_list = self.client.get("/documents")
        self.assertEqual(r_list.status_code, 200)
        ids = [d["document_id"] for d in r_list.json()["documents"]]
        self.assertIn(txt_doc["document_id"], ids)
        self.assertIn(docx_doc["document_id"], ids)

        self.__class__.k8s_doc_id = txt_doc["document_id"]
        self.__class__.docker_doc_id = docx_doc["document_id"]

    def test_04_ask_with_document_filtering_mocked_ai(self):
        with patch(
            "app.services.rag.ai_manager.generate_response",
            return_value=ProviderResponse(
                provider="groq",
                model="openai/gpt-oss-20b",
                mode="cloud",
                data="A Kubernetes Pod is the smallest deployable unit in Kubernetes.",
            ),
        ):
            r = self.client.post(
                "/ask",
                json={
                    "question": "What is a Kubernetes Pod?",
                    "history": [],
                    "document_id": self.k8s_doc_id,
                },
            )
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertIn("Kubernetes Pod", body["answer"])
        self.assertTrue(all(s["document_id"] == self.k8s_doc_id for s in body["sources"]))

    def test_05_summary_mcqs_flashcards_with_document_filtering(self):
        fake_summary = StudySummary(
            summary="Pods are the smallest deployable units in Kubernetes.",
            key_concepts=["Pod lifecycle"],
            important_definitions=["Pod: Smallest deployable computing unit"],
            revision_points=["Remember Pods wrap containers"],
        )
        with patch(
            "app.services.rag.ai_manager.generate_summary",
            return_value=ProviderResponse(provider="groq", model="openai/gpt-oss-20b", mode="cloud", data=fake_summary),
        ):
            r_sum = self.client.post(
                "/summary",
                json={"topic": "Kubernetes Pods", "document_id": self.k8s_doc_id},
            )
        self.assertEqual(r_sum.status_code, 200)
        self.assertEqual(
            r_sum.json()["summary"]["summary"],
            "Pods are the smallest deployable units in Kubernetes.",
        )
        self.assertTrue(all(s["document_id"] == self.k8s_doc_id for s in r_sum.json()["sources"]))

        fake_mcqs = MCQSet(
            questions=[
                MCQ(
                    question="What is the smallest deployable unit in Kubernetes?",
                    options=["Pod", "Node", "Cluster", "Service"],
                    correct_answer="Pod",
                    explanation="Pods are the smallest deployable units.",
                    difficulty="Easy",
                )
            ]
        )
        with patch(
            "app.services.rag.ai_manager.generate_mcqs",
            return_value=ProviderResponse(provider="groq", model="openai/gpt-oss-20b", mode="cloud", data=fake_mcqs),
        ):
            r_mcq = self.client.post(
                "/mcqs",
                json={
                    "topic": "Kubernetes Pods",
                    "number_of_questions": 1,
                    "document_id": self.k8s_doc_id,
                },
            )
        self.assertEqual(r_mcq.status_code, 200)
        self.assertEqual(len(r_mcq.json()["mcqs"]["questions"]), 1)
        self.assertTrue(all(s["document_id"] == self.k8s_doc_id for s in r_mcq.json()["sources"]))

        fake_cards = FlashcardSet(
            flashcards=[
                Flashcard(
                    question="What is a Pod?",
                    answer="Smallest deployable unit in Kubernetes.",
                    difficulty="Easy",
                )
            ]
        )
        with patch(
            "app.services.rag.ai_manager.generate_flashcards",
            return_value=ProviderResponse(provider="groq", model="openai/gpt-oss-20b", mode="cloud", data=fake_cards),
        ):
            r_fc = self.client.post(
                "/flashcards",
                json={
                    "topic": "Kubernetes Pods",
                    "number_of_cards": 1,
                    "document_id": self.k8s_doc_id,
                },
            )
        self.assertEqual(r_fc.status_code, 200)
        self.assertEqual(len(r_fc.json()["flashcards"]["flashcards"]), 1)
        self.assertTrue(all(s["document_id"] == self.k8s_doc_id for s in r_fc.json()["sources"]))

    def test_06_quiz_submission_performance_weak_topics_and_study_plan(self):
        # Invalid submission (correct > total)
        r_bad = self.client.post(
            "/performance",
            json={"topic": "Kubernetes Pods", "total_questions": 5, "correct_answers": 6},
        )
        self.assertEqual(r_bad.status_code, 400)

        # Submit weak score (40%) with document_id
        r_post = self.client.post(
            "/performance",
            json={
                "topic": "Kubernetes Pods",
                "total_questions": 5,
                "correct_answers": 2,
                "document_id": self.k8s_doc_id,
            },
        )
        self.assertEqual(r_post.status_code, 201)
        record = r_post.json()["record"]
        self.assertEqual(record["score"], 40.0)
        self.assertTrue(record["quiz_id"].startswith("quiz_"))
        self.assertEqual(record["document_id"], self.k8s_doc_id)

        # Verify persistence across a fresh TestClient instance
        fresh_client = TestClient(app)
        r_perf = fresh_client.get("/performance")
        self.assertEqual(r_perf.status_code, 200)
        self.assertEqual(r_perf.json()["total_attempts"], 1)
        self.assertEqual(r_perf.json()["attempts"][0]["quiz_id"], record["quiz_id"])

        # GET /weak-topics
        r_weak = self.client.get("/weak-topics")
        self.assertEqual(r_weak.status_code, 200)
        weak_names = [t["topic"] for t in r_weak.json()["weak_topics"]]
        self.assertIn("Kubernetes Pods", weak_names)

        # POST /study-plan with mocked AI provider
        fake_plan = StudyPlan(
            title="3-Day Kubernetes Revision Plan",
            overview="Focused revision on Kubernetes Pods.",
            weak_topics=["Kubernetes Pods"],
            days=[
                StudyDay(
                    day=1,
                    topic="Kubernetes Pods",
                    tasks=["Read Pod notes", "Practice 5 MCQs"],
                    goal="Score 80%+",
                )
            ],
        )
        with patch(
            "app.services.study_plan.ai_manager.generate_study_plan",
            return_value=ProviderResponse(provider="groq", model="openai/gpt-oss-20b", mode="cloud", data=fake_plan),
        ):
            r_plan = self.client.post("/study-plan", json={"days": 3})
        self.assertEqual(r_plan.status_code, 200)
        self.assertEqual(r_plan.json()["status"], "success")
        self.assertEqual(r_plan.json()["plan"]["title"], "3-Day Kubernetes Revision Plan")

        # GET /ai/providers, POST /ai/provider, POST /ai/consent
        r_prov = self.client.get("/ai/providers")
        self.assertEqual(r_prov.status_code, 200)
        self.assertEqual(len(r_prov.json()["providers"]), 4)
        r_sel = self.client.post("/ai/provider", json={"provider": "auto"})
        self.assertEqual(r_sel.status_code, 200)
        r_consent = self.client.post("/ai/consent", json={"allow_external_document_context": True})
        self.assertEqual(r_consent.status_code, 200)
        self.assertTrue(r_consent.json()["external_consent_granted"])

    def test_07_gemini_failure_and_empty_retrieval(self):
        # Empty retrieval for non-existent document_id must return empty sources, no invented citations
        r_empty_ask = self.client.post(
            "/ask",
            json={"question": "What is a Pod?", "history": [], "document_id": "doc_nonexistent"},
        )
        self.assertEqual(r_empty_ask.status_code, 200)
        self.assertEqual(r_empty_ask.json()["sources"], [])

        # Gemini failure when context exists should return HTTP 503
        with patch("app.services.rag.generate_summary", return_value=None):
            r_fail = self.client.post(
                "/summary",
                json={"topic": "Kubernetes Pods", "document_id": self.k8s_doc_id},
            )
        self.assertEqual(r_fail.status_code, 503)

    def test_08_real_pdf_upload_and_delete(self):
        pdf_path = os.path.join(BACKEND_DIR, "data", "study.pdf")
        if not os.path.exists(pdf_path):
            self.skipTest("backend/data/study.pdf not present")
        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()
        r_pdf = self.client.post(
            "/upload",
            files={"file": ("test_study.pdf", pdf_bytes, "application/pdf")},
        )
        self.assertEqual(r_pdf.status_code, 200, r_pdf.text)
        pdf_id = r_pdf.json()["document"]["document_id"]
        self.assertGreater(r_pdf.json()["document"]["chunks_count"], 0)
        r_del = self.client.delete(f"/documents/{pdf_id}")
        self.assertEqual(r_del.status_code, 200)

    def test_09_delete_document(self):
        r_del = self.client.delete(f"/documents/{self.docker_doc_id}")
        self.assertEqual(r_del.status_code, 200)
        self.created_doc_ids.remove(self.docker_doc_id)

        r_del_404 = self.client.delete(f"/documents/{self.docker_doc_id}")
        self.assertEqual(r_del_404.status_code, 404)


if __name__ == "__main__":
    unittest.main(verbosity=2)
