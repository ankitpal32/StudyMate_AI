from pypdf import PdfReader


def extract_text_from_pdf(filepath):
    reader = PdfReader(filepath)
    return [
        {
            "page": page_number,
            "text": page.extract_text() or ""
        }
        for page_number, page in enumerate(reader.pages, start=1)
    ]


def create_chunks(pages, chunk_size=500, overlap=50):
    chunks = []
    chunk_id = 0

    for page in pages:
        text = page["text"]

        start = 0

        while start < len(text):
            end = start + chunk_size

            chunk_text = text[start:end].strip()

            if chunk_text:
                chunks.append({
                    "chunk_id": chunk_id,
                    "page": page["page"],
                    "text": chunk_text
                })

                chunk_id += 1

            start += chunk_size - overlap

    return chunks

if __name__ == "__main__":
    import os
    BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    pdf_path = os.path.join(BASE_DIR, "data", "study.pdf")
    pages = extract_text_from_pdf(pdf_path)

    chunks = create_chunks(pages)

    print("Total chunks:", len(chunks))

    for chunk in chunks[:3]:
        print("\n--- Chunk", chunk["chunk_id"], "---")
        print("Page:", chunk["page"])
        print(chunk["text"][:300])