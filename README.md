# StudyMate AI

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![ChromaDB](https://img.shields.io/badge/Vector_DB-ChromaDB-FF6F00?style=flat)](https://www.trychroma.com/)
[![Google Gemini](https://img.shields.io/badge/LLM-Google_Gemini-4285F4?style=flat&logo=google&logoColor=white)](https://ai.google.dev/)

> **StudyMate AI** is a full-stack AI study companion that uses **Retrieval-Augmented Generation (RAG)** to help students study directly from their own uploaded course materials, textbooks, and lecture notes.

Instead of relying on generic web knowledge, StudyMate AI extracts and indexes your uploaded documents into a local vector store (**ChromaDB**) and uses **Google Gemini** to generate grounded answers with source citations, structured summaries, multiple-choice quizzes, flashcards, weak-topic diagnostics, and personalized study plans.

---

## Features

- **In-Browser Document Upload & Management**: Upload `.pdf`, `.docx`, `.txt`, and `.md` files (up to 10 MB) with magic-byte validation, SHA-256 duplicate detection, chunking (`500` chars, `50` overlap), ChromaDB indexing, and deletion.
- **Document-Scoped AI Generation**: Target a specific uploaded document (`document_id`) or query across all indexed materials for **Ask AI**, **Summaries**, **MCQ Practice**, and **Flashcards**.
- **Document-Grounded Q&A (`POST /ask`)**: Semantic similarity search with chat history and source page/section citations.
- **Structured Summaries (`POST /summary`)**: Pydantic-validated overview, key concepts, important definitions, and exam revision points.
- **Interactive MCQ Practice (`POST /mcqs`)**: Context-grounded multiple-choice questions with explanations, difficulty levels, and automatic score persistence.
- **Revision Flashcards (`POST /flashcards`)**: 3D-flip spaced-recall flashcards with mastery tracking.
- **Quiz Performance Analytics (`GET /performance`, `POST /performance`)**: Tracks quiz attempts, accuracy, and scores in `backend/storage/performance.json`.
- **Weak-Topic Diagnostics (`GET /weak-topics`)**: Classifies topics into **Strong** (`>= 80%`), **Developing** (`60%–79%`), and **Needs Practice** (`< 60%`).
- **Personalized Study Planner (`POST /study-plan`)**: Generates a multi-day revision schedule grounded in your weak/developing topics and retrieved study material.

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite 8 | Single-page application & dashboard workspace |
| **Styling** | Vanilla CSS | Custom design system (`#F7F7F3` / `#FFFFFF` / `#D9FF3F` / `Inter`) |
| **Backend** | Python 3.10+, FastAPI, Uvicorn, Pydantic | Async REST API, request validation, structured LLM schemas |
| **Document Parsing** | `pypdf`, `pymupdf`, `python-docx` | Text extraction from PDF, Word, Markdown, and plain text |
| **Embeddings & Vector DB** | `sentence-transformers` (`all-MiniLM-L6-v2`), `chromadb` | Dense embeddings & local persistent vector search |
| **LLM** | `google-genai` (`gemini-3.8-flash`) | Grounded generation with structured JSON output |
| **Persistence** | Local JSON + SQLite-backed ChromaDB | `backend/storage/documents.json`, `performance.json`, `chroma_db/` |

---

## System Architecture

```mermaid
flowchart TD
    A[Student] --> B[React 19 + Vite 8 Frontend]
    B --> C[FastAPI Backend]

    C --> D[Document Processor: PDF / DOCX / TXT / MD]
    D --> E[Chunking & SentenceTransformer Embeddings]
    E --> F[ChromaDB Persistent Store]

    C --> G[RAG Service + Google Gemini API]
    F --> G

    C --> H[Quiz & Performance Service]
    H --> I[performance.json]
    I --> J[Weak Topic Analyzer]
    J --> K[Personalized Study Planner]
    K --> G
```

---

## Folder Structure

```text
StudyMate_AI/
├── backend/
│   ├── app/
│   │   ├── main.py                        # FastAPI app, CORS, Pydantic schemas, API routes
│   │   └── services/
│   │       ├── document_manager.py        # Metadata CRUD, SHA-256 deduplication, ChromaDB sync
│   │       ├── document_processor.py      # File validation & text extraction (PDF/DOCX/TXT/MD)
│   │       ├── pdf_processor.py           # Sliding-window text chunker
│   │       ├── performance.py             # Quiz score persistence (performance.json)
│   │       ├── quiz.py                    # Quiz scoring helper
│   │       ├── rag.py                     # Retrieval, context builder, Gemini Q&A/Summary/MCQ/Flashcards
│   │       ├── study_plan.py              # Weak-topic retrieval & Gemini study plan generator
│   │       ├── vector_store.py            # Standalone PDF indexing script
│   │       └── weak_topics.py             # Topic score aggregation & tier classification
│   ├── data/                              # Sample study files (study.pdf, sample.txt)
│   ├── scripts/                           # Manual verification scripts (gemini_test.py, test_upload_suite.py)
│   ├── storage/                           # Persistent ChromaDB & JSON stores
│   ├── tests/                             # Automated backend unit/API tests (test_api.py)
│   ├── .env.example                       # Environment variable template
│   └── requirements.txt                   # Python dependencies
└── frontend/
    ├── public/                            # Static assets, robots.txt, sitemap.xml
    ├── src/
    │   ├── components/
    │   │   ├── dashboard/                 # Sidebar, Topbar, Layout, DocumentUploadSection
    │   │   ├── landing/                   # Landing page sections & LegalModal
    │   │   └── ui/                        # Reusable UI primitives (Button, EmptyState, MetricCard, etc.)
    │   ├── data/mockData.js               # Offline demo fallback data
    │   ├── hooks/                         # useNavigation, useSEO
    │   ├── pages/                         # LandingPage.jsx, DashboardPage.jsx
    │   ├── services/api.js                # Centralized API client with configurable timeouts
    │   └── styles/                        # components.css, dashboard.css, landing.css
    ├── tests/api.test.js                  # Frontend API client unit tests
    ├── package.json
    └── vite.config.js
```

---

## Setup & Running Locally (Windows PowerShell)

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Backend Setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env` (see `backend/.env.example`) with any combination of zero-cost providers:

```ini
AI_PROVIDER_ORDER=groq,gemini,openrouter,ollama
AI_DEFAULT_PROVIDER=auto

# Optional cloud free tiers (no credit card required for free tier; subject to provider RPM/RPD caps)
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b

GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash

# OpenRouter requires :free suffix or openrouter/free (enforced by backend)
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=openrouter/free

# Optional 100% local AI via Ollama (no API key required)
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2.5:3b
```

#### Ollama Local Mode (Hardware Notes)
- Small 4-bit quantized 3B models (such as `qwen2.5:3b` or `llama3.2:3b`, ~2 GB download) typically run comfortably on **8 GB+ system RAM** (CPU) or **4 GB+ VRAM** (GPU).
- StudyMate AI **never** auto-downloads models; pull your chosen model manually with `ollama pull qwen2.5:3b` and check availability in **Dashboard → Preferences → Check Health**.

Start the FastAPI server from inside `backend/`:

```powershell
uvicorn app.main:app --reload --reload-dir app
```

- **Backend API:** `http://127.0.0.1:8000`
- **Interactive Swagger UI:** `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

In a separate terminal from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

- **Frontend URL:** `http://localhost:5173`
- Optional environment variables in `frontend/.env`:
  - `VITE_API_BASE_URL` (default: `http://127.0.0.1:8000`)
  - `VITE_API_TIMEOUT_MS` (default: `10000`)
  - `VITE_AI_TIMEOUT_MS` (default: `45000`)

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Root status check |
| `GET` | `/health` | Server health check |
| `POST` | `/upload` | Upload & index a PDF, DOCX, TXT, or MD file (max 10 MB) |
| `GET` | `/documents` | List all indexed documents |
| `DELETE` | `/documents/{document_id}` | Delete a document's metadata and ChromaDB chunks |
| `POST` | `/ask` | Grounded Q&A (`question`, `history`, optional `document_id`) |
| `POST` | `/summary` | Generate structured summary (`topic`, optional `document_id`) |
| `POST` | `/mcqs` | Generate MCQs (`topic`, `number_of_questions`, optional `document_id`) |
| `POST` | `/flashcards` | Generate flashcards (`topic`, `number_of_cards`, optional `document_id`) |
| `GET` | `/performance` | Retrieve all quiz attempt records |
| `POST` | `/performance` | Save a quiz attempt (`topic`, `total_questions`, `correct_answers`) |
| `GET` | `/weak-topics` | Retrieve Strong / Developing / Needs Practice topic breakdown |
| `POST` | `/study-plan` | Generate a multi-day personalized study plan (`days`) |
| `GET` | `/ai/providers` | Inspect configured AI providers, health, and daily usage counters |
| `POST` | `/ai/provider` | Switch active AI mode (`auto`, `groq`, `gemini`, `openrouter`, `ollama`) |

---

## Testing & Verification

### Backend Tests (Mocked Gemini, Isolated Temp Storage)
```powershell
.\backend\venv\Scripts\python.exe -m unittest discover -s backend\tests -v
```

### Frontend Tests, Lint & Production Build
```powershell
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

---

## Known Limitations

- **Single-User Local Storage**: Uses local JSON files (`documents.json`, `performance.json`) and embedded ChromaDB without user authentication or multi-tenant isolation.
- **Scanned PDFs**: Image-only PDFs without embedded text are rejected (no OCR pipeline).
- **Gemini API Quotas**: Live generation depends on your `GEMINI_API_KEY` quota and rate limits.
- **Offline Demo Fallback**: When the backend server is unreachable, the frontend falls back to `mockData.js` for demo exploration.
