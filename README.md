# StudyMate AI

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![ChromaDB](https://img.shields.io/badge/Vector_DB-ChromaDB-FF6F00?style=flat)](https://www.trychroma.com/)
[![Google Gemini](https://img.shields.io/badge/LLM-Google_Gemini-4285F4?style=flat&logo=google&logoColor=white)](https://ai.google.dev/)

> **StudyMate AI** is an AI-powered study companion designed to help students study directly from their own course materials, textbooks, and lecture notes.

Instead of answering questions from broad general web knowledge, StudyMate AI uses **Retrieval-Augmented Generation (RAG)** to retrieve relevant passages from your uploaded documents before generating answers, summaries, multiple-choice quizzes, flashcards, and personalized revision schedules.

---

## Project Status

| Component | Status | Notes |
| :--- | :--- | :--- |
| **PDF Extraction & Chunking** | Complete | PyMuPDF text extraction with sliding-window chunking |
| **Vector Search Pipeline** | Complete | Local ChromaDB with Sentence Transformers (`all-MiniLM-L6-v2`) |
| **Document-Grounded Q&A** | Complete | Context-injected prompt with page citations and chat history |
| **Structured Summaries** | Complete | Pydantic-validated key concepts, definitions, and revision points |
| **MCQ Quiz Generation** | Complete | Context-grounded MCQs with answers, explanations, and difficulty |
| **Flashcard Generator** | Complete | Pydantic-structured question/answer revision cards |
| **Quiz Scoring & Storage** | Complete | Local JSON persistence for quiz attempts and historical scores |
| **Weak-Topic Analysis** | Complete | Categorizes topics into Strong, Developing, and Needs Practice |
| **Personalized Study Planner** | Complete | Gemini-generated multi-day schedule based on weak topics |
| **FastAPI REST API** | Complete | Fully functional endpoints with interactive Swagger UI at `/docs` |
| **React + Vite Frontend** | In Development | Landing page and dashboard UI built; backend API integration active |
| **In-Browser Document Upload** | Planned | Ingestion currently runs via backend pipeline script; upload UI is in progress |
| **User Authentication** | Planned | No multi-user login yet; operates locally |

> **Note on Document Ingestion:** Document ingestion is currently available through the backend pipeline (`vector_store.py`), and direct frontend upload integration is in progress.

---

## Why StudyMate AI? (The Learning Journey)

I built StudyMate AI not only as a useful learning assistant, but also as a practical way to understand how modern AI applications are designed and engineered from the ground up.

Rather than building a basic wrapper around an LLM chat endpoint, I wanted to understand the full machine learning and software engineering lifecycle:
- How text is extracted from raw PDFs and split into semantic chunks with overlap.
- How transformer models generate dense vector embeddings.
- How vector databases perform approximate nearest-neighbor similarity search.
- How to implement a Retrieval-Augmented Generation (RAG) pipeline to ground LLM outputs.
- How to enforce structured, schema-validated JSON outputs using Pydantic models with the Google Gemini API.
- How to build a clean REST API using FastAPI with asynchronous endpoints and CORS handling.
- How to analyze historical quiz performance to build an automated, personalized feedback loop.

---

## How RAG Works

When a student asks an LLM a question directly, the model relies strictly on parametric memory trained on public web data. This leads to two major issues for students:
1. The model cannot answer questions from specific university syllabi, custom class notes, or unreleased textbooks.
2. The model may sound confident while hallucinating answers or citing non-existent pages.

StudyMate AI addresses this with **Retrieval-Augmented Generation (RAG)**:

```
Student uploads study material (PDF)
        ↓
PDF text extraction (PyMuPDF)
        ↓
Text chunking (500 chars, 50-char overlap)
        ↓
Embedding generation (Sentence Transformers: all-MiniLM-L6-v2)
        ↓
Vector storage & indexing (ChromaDB)
        ↓
Semantic similarity search (Cosine / Euclidean on query embedding)
        ↓
Top-K relevant chunks retrieved with page metadata
        ↓
Prompt assembled (Retrieved Context + Chat History + Student Question)
        ↓
Google Gemini generates grounded response
        ↓
Response delivered with source page references
```

### Why Retrieval Helps
- **Grounded Responses:** The LLM is explicitly instructed to prioritize the provided text passages and avoid guessing.
- **Verifiable Citations:** Responses include the exact source page numbers from the uploaded study material so students can verify the information in their textbooks.
- **Focused Scope:** Reduces hallucinations by giving the model the exact source material it needs to answer the question.

> **Honest Note:** While RAG significantly improves factual accuracy and anchors responses to the material, it does **not** completely eliminate hallucinations. The quality of generated answers depends directly on text clarity in the source PDF and retrieval relevance.

---

## System Architecture

```mermaid
flowchart TD
    A[Student] --> B[React + Vite Frontend]
    B --> C[FastAPI Backend]

    C --> D[PDF / Study Material Processing]
    D --> E[Text Chunking]
    E --> F[Sentence Transformer Embeddings]
    F --> G[ChromaDB]

    C --> H[Gemini API]

    G --> I[Relevant Context]
    I --> H

    H --> J[AI Response]

    C --> K[Quiz System]
    K --> L[Performance Storage]
    L --> M[Weak Topic Analysis]
    M --> N[Personalized Study Plan]
    N --> H
```

---

## Core Features

### 1. Document-Based Q&A (`POST /ask`)
- Ask questions directly about the uploaded study materials.
- Semantic similarity search pulls the most relevant text chunks from ChromaDB.
- Incorporates conversational message history for multi-turn follow-up questions.
- Returns clear answers alongside the specific source page references.

### 2. Structured Summarization (`POST /summary`)
- Retrieves comprehensive context for a given topic.
- Gemini produces a structured summary validated by Pydantic:
  - **Overview Summary:** High-level conceptual explanation.
  - **Key Concepts:** Bulleted conceptual takeaways.
  - **Important Definitions:** Exact terms and definitions directly supported by the text.
  - **Revision Points:** Fast-recall points for exam prep.

### 3. MCQ Quiz Generation (`POST /mcqs`)
- Generates practice multiple-choice quizzes grounded in retrieved study passages.
- Configurable question count with 4 options per question.
- Each generated question includes the correct answer, difficulty level (`Easy`, `Medium`, `Hard`), and an explanation.

### 4. Revision Flashcards (`POST /flashcards`)
- Generates targeted flashcards with question and answer pairs.
- Helps students test recall on critical syntax, formulas, and concepts.

### 5. Quiz Performance Tracking (`GET /performance`)
- Saves quiz attempts locally in `performance.json`.
- Records topic name, total questions, correct answers, wrong answers, percentage score, and attempt timestamp.

### 6. Weak-Topic Detection (`GET /weak-topics`)
- Aggregates performance data across all quiz attempts by topic.
- Calculates running average scores and classifies topics into three tiers:
  - **Strong:** Average score &ge; 80%
  - **Developing:** Average score between 60% and 79%
  - **Needs Practice (Weak):** Average score &lt; 60%

### 7. Personalized AI Study Plan (`POST /study-plan`)
- Identifies topics flagged as "Needs Practice".
- Queries ChromaDB to retrieve relevant study material for those specific weak areas.
- Uses Gemini to construct a realistic, multi-day study schedule with daily tasks, practice goals, and revision milestones.

---

## Technology Stack

| Layer | Technology | Details / Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 18 | Declarative component-based user interface |
| | Vite | Build tool and fast development server |
| | JavaScript (ES6+) | Application logic and client-side state |
| | Vanilla CSS | Custom responsive styles and design system |
| **Backend** | Python 3.10+ | Core server runtime |
| | FastAPI | High-performance asynchronous REST API framework |
| | Pydantic | Request validation and structured LLM response schemas |
| | PyMuPDF (`fitz`) | Text extraction from PDF documents |
| **AI / Machine Learning** | Google Gemini API (`gemini-3.8-flash`) | Large Language Model for generation and planning |
| | Sentence Transformers | Embedding model: `all-MiniLM-L6-v2` |
| | ChromaDB | Persistent local vector database for embedding search |
| **Storage & Config** | JSON | Local file storage for quiz performance history |
| | python-dotenv | Environment variable configuration (`.env`) |

---

## Project Structure

```text
StudyMate_AI/
│
├── backend/
│   ├── chroma_db/             # Local ChromaDB vector database files (persisted embeddings)
│   ├── data/                  # Source study materials (e.g. study.pdf, sample.txt)
│   ├── gemini_test.py         # Verification script to test Gemini API connectivity
│   ├── main.py                # FastAPI entry point, CORS config, and API routes
│   ├── pdf_processor.py       # PDF text extraction and sliding chunk generator
│   ├── performance.json       # Local JSON datastore for quiz attempt records
│   ├── performance.py         # Quiz scoring logic, record saving, and retrieval
│   ├── quiz.py                # MCQ scoring calculation helper
│   ├── rag.py                 # Core RAG logic: vector retrieval, prompts, Gemini handlers
│   ├── requirements.txt       # Python package dependencies
│   ├── study_plan.py          # Weak-topic material retrieval and study plan generation
│   ├── vector_store.py        # PDF indexing script to embed and store chunks in ChromaDB
│   └── weak_topics.py         # Performance analysis and topic classification logic
│
└── frontend/
    ├── public/                # Static public assets
    ├── src/
    │   ├── components/        # React components (Landing page, Dashboard, UI)
    │   ├── hooks/             # Custom React hooks (navigation, state)
    │   ├── services/          # Centralized API service with offline fallbacks
    │   ├── styles/            # CSS stylesheets and design tokens
    │   ├── App.jsx            # Main application layout and view router
    │   └── main.jsx           # React DOM root mounting
    ├── index.html             # HTML entry template
    ├── package.json           # Frontend dependencies and npm scripts
    └── vite.config.js         # Vite bundler configuration
```

### Important Files Explained

- **`backend/main.py`**: The FastAPI application exposing all REST endpoints with CORS middleware enabled for local React access.
- **`backend/rag.py`**: The core RAG module. Connects to ChromaDB and Gemini, builds retrieval context, handles exponential backoff retries, and validates structured outputs.
- **`backend/pdf_processor.py`**: Uses PyMuPDF to extract text by page and slices text into uniform chunks with overlap to maintain continuity across boundaries.
- **`backend/vector_store.py`**: Ingestion script that loads `data/study.pdf`, calculates embeddings via Sentence Transformers, and stores documents in ChromaDB.
- **`backend/performance.py` & `backend/quiz.py`**: Manages quiz scoring and stores attempt records in `performance.json`.
- **`backend/weak_topics.py`**: Evaluates quiz performance history, calculates average topic scores, and groups topics into Strong, Developing, and Needs Practice.
- **`backend/study_plan.py`**: Pulls weak topics, retrieves their specific reference text from ChromaDB, and asks Gemini to generate a day-by-day revision schedule.
- **`backend/requirements.txt`**: Complete list of Python libraries needed to run the backend.
- **`frontend/src/`**: Modular React application containing the landing page, dashboard views (Ask AI, Summary, Quiz, Flashcards, Performance, Study Plan), and the API integration service.

---

## Setup Guide (Windows PowerShell)

Follow these steps to run both the FastAPI backend and React frontend locally.

### Prerequisites
- Python 3.10 or higher
- Node.js 18+ and npm
- A Google Gemini API key ([Get one from Google AI Studio](https://aistudio.google.com/))

---

### Step 1: Clone the Repository

```powershell
git clone https://github.com/your-username/StudyMate_AI.git
cd StudyMate_AI
```

---

### Step 2: Backend Setup

Open a PowerShell terminal:

```powershell
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

> **PowerShell Execution Policy:** If you receive an error running `Activate.ps1`, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` and retry.

#### Configure Environment Variables

Create a `.env` file inside the `backend/` directory:

```ini
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Security:** Never commit your `.env` file or real API key to GitHub.

#### (Optional) Index Study Material

Place your study PDF inside `backend/data/study.pdf` and run the vector store ingestion script to populate ChromaDB:

```powershell
python vector_store.py
```

#### Start the Backend Server

```powershell
fastapi dev main.py
```

- **Backend API:** `http://127.0.0.1:8000`
- **Interactive Swagger Docs:** `http://127.0.0.1:8000/docs`

---

### Step 3: Frontend Setup

Open a **separate** PowerShell terminal (keep the backend running):

```powershell
# Navigate to frontend from repository root
cd frontend

# Install npm packages
npm install

# Start Vite development server
npm run dev
```

- **Frontend URL:** `http://localhost:5173`

The frontend and backend run as independent processes during development.

---

## Cross-Origin Resource Sharing (CORS)

During development, the React frontend runs on `http://localhost:5173` while the FastAPI backend runs on `http://127.0.0.1:8000`. 

Because they run on different ports, the browser treats requests from the frontend as cross-origin requests and blocks them by default. FastAPI uses `CORSMiddleware` in `backend/main.py` to permit incoming requests from `http://localhost:5173` and `http://127.0.0.1:5173`.

---

## API Reference

Interactive documentation is automatically generated by FastAPI and available at `http://127.0.0.1:8000/docs`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API root check and running status |
| `GET` | `/health` | Server health check endpoint |
| `POST` | `/ask` | Ask a question against study materials with conversation history |
| `POST` | `/summary` | Generate a structured study summary for a topic |
| `POST` | `/mcqs` | Generate a multiple-choice practice quiz with explanations |
| `POST` | `/flashcards` | Generate revision flashcards for a specific topic |
| `GET` | `/performance` | Retrieve all historical quiz scores and attempt records |
| `GET` | `/weak-topics` | Retrieve topic performance breakdown and weak areas |
| `POST` | `/study-plan` | Generate an AI revision study plan focused on weak topics |

---

## Example API Requests

### 1. Document Q&A (`POST /ask`)

**Request:**
```bash
curl -X POST "http://127.0.0.1:8000/ask" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is a PHP variable?",
    "history": []
  }'
```

**Response Structure:**
```json
{
  "question": "What is a PHP variable?",
  "answer": "In PHP, a variable starts with the $ sign, followed by the name of the variable. PHP is a loosely typed language, meaning you do not have to declare data types explicitly.",
  "sources": [
    {
      "source": 1,
      "page": 4,
      "text": "Variables in PHP start with a dollar sign ($)..."
    }
  ]
}
```

### 2. Personalized Study Plan (`POST /study-plan`)

**Request:**
```bash
curl -X POST "http://127.0.0.1:8000/study-plan" \
  -H "Content-Type: application/json" \
  -d '{
    "days": 7
  }'
```

**Response Structure:**
```json
{
  "status": "success",
  "plan": {
    "title": "7-Day PHP Revision Plan",
    "overview": "Focus on strengthening PHP variable scope and superglobals based on recent quiz scores.",
    "weak_topics": ["PHP Variables", "Superglobals"],
    "days": [
      {
        "day": 1,
        "topic": "PHP Variables & Syntax Rules",
        "tasks": [
          "Review variable naming conventions on Page 4",
          "Practice assigning and reassigning different variable types",
          "Attempt 5 practice MCQs"
        ],
        "goal": "Achieve 80%+ accuracy on basic variable syntax"
      }
    ]
  }
}
```

---

## User Workflow

1. **Start Services:** Launch the FastAPI backend and Vite frontend development servers.
2. **Ingest Material:** Ingest study notes or a textbook PDF into ChromaDB via `python vector_store.py`.
3. **Ask Questions:** Use the Ask AI feature to ask specific conceptual questions with automatic page references.
4. **Summarize Topics:** Generate structured definitions, key concepts, and exam revision points.
5. **Practice:** Generate MCQs and flashcards from the study material to test understanding.
6. **Track Progress:** Complete quizzes; scores and results are saved to local performance tracking.
7. **Identify Gaps:** View the Weak Topics dashboard to inspect areas labeled "Needs Practice".
8. **Follow Revision Plan:** Generate an AI-curated study plan tailored specifically around those weak areas.

---

## Known Limitations

- **LLM Accuracy:** Like all generative models, Gemini can occasionally produce inaccuracies. Generated answers must always be verified against the cited source pages.
- **Source Material Dependency:** The system can only retrieve information present in the ingested documents. If a topic is absent or poorly formatted in the PDF, answers will be limited.
- **API Quotas:** Relies on the Google Gemini API. Rate limits or exhausted daily quotas on free-tier keys will temporarily pause generation.
- **Local Vector Storage:** ChromaDB runs embedded on the local filesystem rather than a distributed cloud vector database.
- **Local Persistence:** Quiz attempts are saved to a local JSON file (`performance.json`) rather than a multi-user relational database.
- **No User Accounts:** There is currently no authentication or multi-tenant user profile support.
- **No Automated Test Suite:** Unit and integration testing currently rely on manual verification scripts (`gemini_test.py`, test blocks inside modules).

---

## Future Improvements

- [ ] **Frontend Document Upload:** Drag-and-drop PDF upload directly in the React interface.
- [ ] **Multi-Document Collections:** Organize study materials by course, subject, or semester.
- [ ] **Spaced-Repetition System:** Leitner box or SM-2 algorithm for flashcard revision timing.
- [ ] **Database Migration:** Replace local JSON and SQLite-backed ChromaDB with PostgreSQL and hosted vector search (e.g., pgvector).
- [ ] **User Authentication:** Multi-user accounts with secure token-based authentication.
- [ ] **Export Options:** Export generated summaries, study plans, and flashcards to Markdown or PDF.
- [ ] **Automated Testing:** Pytest test suite for backend routes and Jest/Playwright tests for frontend components.

---

## Security Practices

- **Never commit `.env`:** The `.gitignore` file excludes `.env` to prevent leaking API keys.
- **Never commit virtual environments:** `backend/venv/` is excluded from git.
- **Do not commit vector embeddings:** Generated local files in `backend/chroma_db/` should remain local to each machine.
- **API Key Management:** Always access `GEMINI_API_KEY` through environment variables, never hardcoded in scripts.
