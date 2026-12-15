import os
import re
import io
import docx
from pypdf import PdfReader
from app.services.pdf_processor import create_chunks

# Maximum allowed file size: 10 MB
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}


def validate_file_header(filename: str, header_bytes: bytes) -> str:
    """
    Validates file extension and basic file signature.
    Returns normalized extension if valid, raises ValueError if invalid.
    """
    ext = os.path.splitext(filename)[1].lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file format '{ext}'. Only PDF, DOCX, TXT, and MD are supported."
        )

    # Magic byte checks
    if ext == ".pdf":
        if not header_bytes.startswith(b"%PDF-"):
            raise ValueError("Invalid PDF file: Missing standard PDF file header.")
    elif ext == ".docx":
        # DOCX is a zip container starting with PK\x03\x04
        if not header_bytes.startswith(b"PK\x03\x04"):
            raise ValueError("Invalid DOCX file: Missing valid Word document container.")
    elif ext in {".txt", ".md"}:
        # Plain text shouldn't have binary null bytes
        if b"\x00" in header_bytes[:512]:
            raise ValueError("Invalid text file: File appears to contain binary executable data.")

    return ext


def extract_content_from_file(file_bytes: bytes, ext: str, original_filename: str):
    """
    Extracts text and structured pages/sections from uploaded file bytes.
    Returns list of page/section dicts: [{"page": int_or_str, "source_location": str, "text": str}]
    """
    if not file_bytes or len(file_bytes.strip()) == 0:
        raise ValueError("The uploaded file is empty.")

    pages = []

    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(file_bytes))
        except Exception as e:
            raise ValueError(f"Failed to parse PDF document: {str(e)}")

        if len(reader.pages) == 0:
            raise ValueError("PDF document contains no pages.")

        has_readable_text = False
        for page_number, page in enumerate(reader.pages, start=1):
            try:
                page_text = page.extract_text() or ""
            except Exception:
                page_text = ""

            cleaned = page_text.strip()
            if cleaned:
                has_readable_text = True
                pages.append({
                    "page": page_number,
                    "source_location": f"Page {page_number}",
                    "text": cleaned
                })

        if not has_readable_text:
            raise ValueError(
                "PDF contains no readable text. Scanned documents or image-only PDFs without embedded text are not supported."
            )

    elif ext == ".docx":
        try:
            doc = docx.Document(io.BytesIO(file_bytes))
        except Exception as e:
            raise ValueError(f"Failed to parse Word (.docx) document: {str(e)}")

        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]

        # Also extract table text if any
        table_texts = []
        for table in doc.tables:
            for row in table.rows:
                row_str = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_str:
                    table_texts.append(row_str)

        all_text_blocks = paragraphs + table_texts
        if not all_text_blocks:
            raise ValueError("Word document (.docx) contains no readable text.")

        # Group paragraphs into logical sections (~3-5 paragraphs or ~1000 chars per section)
        current_section = []
        current_len = 0
        section_idx = 1

        for block in all_text_blocks:
            current_section.append(block)
            current_len += len(block)
            if current_len >= 1200:
                pages.append({
                    "page": section_idx,
                    "source_location": f"Section {section_idx}",
                    "text": "\n\n".join(current_section)
                })
                section_idx += 1
                current_section = []
                current_len = 0

        if current_section:
            pages.append({
                "page": section_idx,
                "source_location": f"Section {section_idx}",
                "text": "\n\n".join(current_section)
            })

    elif ext in {".txt", ".md"}:
        # Try UTF-8 first, fallback to latin-1
        text = ""
        for encoding in ("utf-8", "utf-8-sig", "latin-1", "cp1252"):
            try:
                text = file_bytes.decode(encoding)
                break
            except (UnicodeDecodeError, LookupError):
                continue

        if not text or not text.strip():
            raise ValueError("Text file is empty or contains no readable content.")

        clean_text = text.strip()
        # Group text into logical sections
        # For markdown or txt, split on double newlines or headers
        paragraphs = [p.strip() for p in re.split(r"\n\s*\n", clean_text) if p.strip()]

        if not paragraphs:
            paragraphs = [clean_text]

        current_section = []
        current_len = 0
        section_idx = 1

        for para in paragraphs:
            current_section.append(para)
            current_len += len(para)
            if current_len >= 1200:
                pages.append({
                    "page": section_idx,
                    "source_location": f"Section {section_idx}" if ext == ".md" else f"Paragraph Block {section_idx}",
                    "text": "\n\n".join(current_section)
                })
                section_idx += 1
                current_section = []
                current_len = 0

        if current_section:
            pages.append({
                "page": section_idx,
                "source_location": f"Section {section_idx}" if ext == ".md" else f"Paragraph Block {section_idx}",
                "text": "\n\n".join(current_section)
            })

    return pages


def process_and_chunk_document(file_bytes: bytes, filename: str):
    """
    Validates, extracts and chunks an uploaded document.
    Returns:
    - ext: normalized extension
    - chunks: list of chunk dicts
    """
    header_sample = file_bytes[:512]
    ext = validate_file_header(filename, header_sample)
    pages = extract_content_from_file(file_bytes, ext, filename)

    raw_chunks = create_chunks(pages, chunk_size=500, overlap=50)
    if not raw_chunks:
        raise ValueError("Could not extract any meaningful text chunks from the document.")

    # Attach source_location to chunk
    page_to_loc = {p["page"]: p.get("source_location", f"Page {p['page']}") for p in pages}
    for chunk in raw_chunks:
        chunk["source_location"] = page_to_loc.get(chunk["page"], f"Page {chunk['page']}")

    return ext, raw_chunks
