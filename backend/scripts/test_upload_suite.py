import io
import os
import sys
import docx
from pypdf import PdfWriter
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app
from app.services.rag import collection
from app.services.document_manager import load_documents_metadata

client = TestClient(app)

print("=== STARTING 14-POINT VALIDATION SUITE ===\n")

# Initial count
initial_chroma_count = collection.count()
print(f"Initial baseline ChromaDB count: {initial_chroma_count}")

# 1. Upload a readable PDF
print("\n[Test 1] Upload a readable PDF...")
sample_pdf_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "study.pdf")
with open(sample_pdf_path, "rb") as f:
    pdf_data = f.read()
r_pdf = client.post("/upload", files={"file": ("lecture_notes.pdf", pdf_data, "application/pdf")})
assert r_pdf.status_code == 200, f"Expected 200, got {r_pdf.status_code}: {r_pdf.text}"
pdf_doc = r_pdf.json()["document"]
pdf_id = pdf_doc["document_id"]
print(f"PASS: Uploaded PDF {pdf_id} with {pdf_doc['chunks_count']} chunks.")

# 2. Upload a DOCX document
print("\n[Test 2] Upload a DOCX document...")
doc_writer = docx.Document()
doc_writer.add_heading("Cloud Computing Architecture", 0)
doc_writer.add_paragraph("Microservices communicate via lightweight APIs such as REST and gRPC.")
docx_buf = io.BytesIO()
doc_writer.save(docx_buf)
docx_buf.seek(0)
r_docx = client.post("/upload", files={"file": ("cloud_arch.docx", docx_buf.getvalue(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")})
assert r_docx.status_code == 200, f"Expected 200, got {r_docx.status_code}"
docx_doc = r_docx.json()["document"]
docx_id = docx_doc["document_id"]
print(f"PASS: Uploaded DOCX {docx_id} with {docx_doc['chunks_count']} chunks.")

# 3. Upload a TXT and an MD file
print("\n[Test 3] Upload TXT and MD files...")
txt_bytes = b"Docker containers package code and all its dependencies so the application runs quickly."
r_txt = client.post("/upload", files={"file": ("devops_summary.txt", txt_bytes, "text/plain")})
assert r_txt.status_code == 200
txt_doc = r_txt.json()["document"]
txt_id = txt_doc["document_id"]

md_bytes = b"# Kubernetes Overview\n\nPods are the smallest deployable units of computing in Kubernetes."
r_md = client.post("/upload", files={"file": ("k8s_guide.md", md_bytes, "text/markdown")})
assert r_md.status_code == 200
md_doc = r_md.json()["document"]
md_id = md_doc["document_id"]
print(f"PASS: Uploaded TXT ({txt_id}) and MD ({md_id}).")

# 4. Reject unsupported format
print("\n[Test 4] Reject unsupported format (.zip)...")
r_bad = client.post("/upload", files={"file": ("archive.zip", b"PK\x05\x06dummy", "application/zip")})
assert r_bad.status_code == 400
print(f"PASS: Rejected unsupported file format: {r_bad.json()['detail']}")

# 5. Reject file exceeding 10MB
print("\n[Test 5] Reject file exceeding 10MB...")
oversized = b"X" * (11 * 1024 * 1024)
r_over = client.post("/upload", files={"file": ("huge.txt", oversized, "text/plain")})
assert r_over.status_code == 413
print(f"PASS: Rejected oversized file: {r_over.json()['detail']}")

# 6. Handle empty and scanned/unreadable PDF
print("\n[Test 6] Handle empty & scanned/unreadable documents...")
r_empty = client.post("/upload", files={"file": ("empty.md", b"", "text/markdown")})
assert r_empty.status_code == 400
print(f"PASS: Rejected empty file: {r_empty.json()['detail']}")

pw = PdfWriter()
pw.add_blank_page(width=100, height=100)
blank_pdf_buf = io.BytesIO()
pw.write(blank_pdf_buf)
blank_pdf_buf.seek(0)
r_blank_pdf = client.post("/upload", files={"file": ("scanned_page.pdf", blank_pdf_buf.getvalue(), "application/pdf")})
assert r_blank_pdf.status_code == 400
print(f"PASS: Reported unreadable/scanned PDF: {r_blank_pdf.json()['detail']}")

# 7. Verify uploaded content is indexed
print("\n[Test 7] Verify uploaded content is indexed in ChromaDB...")
new_chroma_count = collection.count()
assert new_chroma_count > initial_chroma_count
print(f"PASS: Vector store increased from {initial_chroma_count} to {new_chroma_count} chunks.")

# 8. Ask question restricted to selected document
print("\n[Test 8] Ask question restricted to selected document...")
r_ask_doc = client.post("/ask", json={"question": "What are pods in Kubernetes?", "document_id": md_id})
assert r_ask_doc.status_code == 200
ans_doc = r_ask_doc.json()
print("PASS: Targeted answer received.")

# 9. Verify answer source references
print("\n[Test 9] Verify answer source references...")
sources = ans_doc.get("sources", [])
assert len(sources) > 0
first_src = sources[0]
assert first_src.get("document_id") == md_id
assert first_src.get("filename") == "k8s_guide.md"
print(f"PASS: Verified accurate source citation: {first_src['filename']} - {first_src['source_location']}")

# 10. List uploaded documents
print("\n[Test 10] List indexed documents...")
r_list = client.get("/documents")
assert r_list.status_code == 200
docs_list = r_list.json()["documents"]
assert len(docs_list) >= 4
print(f"PASS: Listed {len(docs_list)} indexed documents.")

# 11. Delete one document without deleting other documents
print("\n[Test 11] Delete one document without deleting others...")
count_before_del = collection.count()
r_del = client.delete(f"/documents/{txt_id}")
assert r_del.status_code == 200
r_list_after = client.get("/documents")
remaining_ids = [d["document_id"] for d in r_list_after.json()["documents"]]
assert txt_id not in remaining_ids
assert md_id in remaining_ids
assert docx_id in remaining_ids
assert pdf_id in remaining_ids
count_after_del = collection.count()
assert count_after_del < count_before_del
print(f"PASS: Document {txt_id} deleted cleanly. Other 3 documents remain preserved.")

# 12. Simulate restart & verify persistence
print("\n[Test 12] Verify persistent storage (documents.json)...")
persisted_docs = load_documents_metadata()
persisted_ids = [d["document_id"] for d in persisted_docs]
assert md_id in persisted_ids
assert docx_id in persisted_ids
assert pdf_id in persisted_ids
print(f"PASS: Verified documents.json loaded {len(persisted_docs)} documents on reload.")

# Clean up remaining test docs
client.delete(f"/documents/{md_id}")
client.delete(f"/documents/{docx_id}")
client.delete(f"/documents/{pdf_id}")
final_count = collection.count()
assert final_count == initial_chroma_count
print(f"PASS: Cleaned up test files; database restored to exact baseline: {final_count} chunks.")

# 13. Verify all existing endpoints still work
print("\n[Test 13] Verify all existing endpoints...")
assert client.get("/").status_code == 200
assert client.get("/health").status_code == 200
assert client.get("/performance").status_code == 200
assert client.get("/weak-topics").status_code == 200
assert client.get("/docs").status_code == 200
print("PASS: All original routes (/ , /health, /performance, /weak-topics, /docs) active.")

# 14. Verify CORS and frontend communication
print("\n[Test 14] Verify CORS headers...")
r_cors = client.options("/upload", headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"})
assert r_cors.status_code == 200
assert "access-control-allow-origin" in r_cors.headers
print("PASS: CORS configured for http://localhost:5173.")

print("\n=== ALL 14 TESTS PASSED FLAWLESSLY! ===")
