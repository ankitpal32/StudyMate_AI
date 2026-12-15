import os
import chromadb
from sentence_transformers import SentenceTransformer
try:
    from app.services.pdf_processor import extract_text_from_pdf, create_chunks
except ImportError:
    from pdf_processor import extract_text_from_pdf, create_chunks


BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROMA_PATH = os.path.join(BASE_DIR, "storage", "chroma_db")
PDF_PATH = os.path.join(BASE_DIR, "data", "study.pdf")

# 1. Load embedding model

model = SentenceTransformer(
    "sentence-transformers/all-MiniLM-L6-v2"
)


# 2. Connect to ChromaDB

client = chromadb.PersistentClient(
    path=CHROMA_PATH
)

collection = client.get_or_create_collection(
    name="study_material"
)


# 3. Read PDF

pages = extract_text_from_pdf(
    PDF_PATH
)

print("Pages extracted:", len(pages))


# 4. Create chunks

chunks = create_chunks(
    pages,
    chunk_size=500,
    overlap=50
)

print("Chunks created:", len(chunks))


# 5. Prepare data

documents = []
ids = []
metadatas = []

for chunk in chunks:

    documents.append(chunk["text"])

    ids.append(
        f"chunk_{chunk['chunk_id']}"
    )

    metadatas.append({
        "page": chunk["page"]
    })


# 6. Create embeddings

embeddings = model.encode(
    documents
).tolist()

print("Embeddings created!")


# 7. Store in ChromaDB

collection.add(
    ids=ids,
    documents=documents,
    embeddings=embeddings,
    metadatas=metadatas
)

# 8. Search the PDF

question = "Who invented Python?"

question_embedding = model.encode(
    [question]
).tolist()

results = collection.query(
    query_embeddings=question_embedding,
    n_results=3
)

print("\nQuestion:", question)
print("\nRelevant passages:")

for i, document in enumerate(
    results["documents"][0]
):

    page = results["metadatas"][0][i]["page"]

    print(f"\nResult {i + 1}")
    print("Page:", page)
    print("Text:", document)
print("PDF successfully stored in ChromaDB!")