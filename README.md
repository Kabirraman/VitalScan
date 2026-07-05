# 🩸 VitalScan AI

**AI-powered blood report insights** — upload a lab report PDF and get an instant, plain-language health summary, color-coded biomarker breakdown, charts, personalized recommendations, and a chat assistant to ask follow-up questions.

Rebuilt from the original Streamlit prototype into a modern **Next.js + FastAPI** application, powered by **Google Gemini**.

<!-- ![Dashboard screenshot](docs/screenshots/dashboard.png) -->
> 📸 Add screenshots to `docs/screenshots/` and a demo GIF once you've run the app locally — see [Screenshots](#-screenshots) below.

---

## ✨ Features

### 🎨 UI & UX
- Next.js 15 (App Router) + Tailwind CSS v4 + shadcn/ui-style components
- Dark / light mode toggle (system-aware)
- Fully responsive, mobile-friendly layout
- Calm, professional healthcare color palette with a custom "pulse line" motif
- Drag-and-drop PDF upload with progress bar
- Animated processing timeline (Uploading → Extracting → AI Analysis → Generating → Complete)
- Empty state ("Upload your blood report to begin")
- Toast notifications for success/error states

### 🩸 Blood Report Dashboard
- Biomarkers rendered as color-coded cards (🟢 Normal · 🟡 Borderline · 🔴 High/Low)
- Reference ranges shown for every biomarker, with a visual range indicator
- Overall Health Score (0–100) with a clear "informational only" disclaimer
- Grouped into categories: Blood Count, Liver Function, Kidney Function, Diabetes, Vitamins, Lipid Profile

### 📊 Visualization
- Key-parameters bar chart (Hemoglobin, Glucose, Cholesterol, etc.) via Recharts
- Per-biomarker range bar showing exactly where a value falls vs. normal range

### 🤖 AI (Google Gemini)
- Chat with your report — ask things like *"What does high cholesterol mean?"*
- Suggested follow-up questions
- Personalized recommendations grouped into Diet / Exercise / Lifestyle / Medical Follow-up
- Click-to-explain medical terms (e.g. *"What is HbA1c?"*) inline on every biomarker card
- Multi-model fallback cascade (if one Gemini model is rate-limited, it automatically retries on the next)

### 📄 Reports
- Download analysis as a formatted PDF
- Copy analysis to clipboard
- Print-friendly report layout (dedicated print stylesheet)

### 📁 Report Management
- Full report history sidebar
- Rename, delete, and search previous reports
- Deterministic biomarker parsing (regex + reference-range table), independent of the AI narrative — so your dashboard numbers are always consistent

### ⚙️ Quality of Life
- Robust error handling for invalid/scanned/non-medical PDFs
- Per-user daily analysis rate limiting
- Upload size & page-count limits

### 🚀 Developer Experience
- Docker + Docker Compose for one-command startup
- `.env.example` for both backend and frontend
- One-click `setup.sh` script
- Fully typed FastAPI backend + TypeScript frontend

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["Next.js + Tailwind + shadcn/ui"]
    end

    subgraph Server["FastAPI Backend"]
        API["REST API"]
        BM["Biomarker Parser<br/>(regex + reference ranges)"]
        AN["Analysis Agent<br/>(Gemini cascade)"]
        CH["Chat Agent<br/>(RAG · FAISS + Gemini)"]
        PDF["PDF Extractor / Report Generator"]
    end

    subgraph External["External Services"]
        GEMINI["Google Gemini API"]
        SB[("Supabase<br/>Auth + Postgres")]
    end

    UI -- "HTTPS / JSON" --> API
    API --> BM
    API --> AN
    API --> CH
    API --> PDF
    AN --> GEMINI
    CH --> GEMINI
    API -- "Auth + report storage" --> SB
```

**Why this split?** The original app was a single Streamlit process. Splitting it into a stateless FastAPI backend + Next.js frontend means:
- The biomarker parser is deterministic (regex against a reference-range table), so the dashboard is reliable even though the AI narrative is generative.
- Auth and report storage go through Supabase (Postgres + Row Level Security), so each user only ever sees their own reports.
- The frontend can be deployed separately (Vercel, static hosting) from the backend (any container host).

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, TypeScript, Tailwind CSS v4, Radix UI primitives, Recharts, react-dropzone |
| Backend | FastAPI, Python 3.12 |
| AI | Google Gemini (`google-genai` SDK) — analysis, chat (RAG via FAISS + LangChain), term explainer |
| Auth & DB | Supabase (Auth + Postgres with Row Level Security) |
| PDF | pdfplumber (extraction), ReportLab (generation) |
| Infra | Docker, Docker Compose |

---

## 🚀 Getting Started

### Option A — One-click setup
```bash
git clone <your-fork-url> vitalscan-ai
cd vitalscan-ai
./setup.sh
```
The script will create your `.env` files and offer to launch everything with Docker Compose, or set up a local Python venv + npm install if you'd rather run things natively.

### Option B — Manual setup

**1. Prerequisites**
- A free [Gemini API key](https://aistudio.google.com/apikey)
- A [Supabase](https://supabase.com) project (free tier is enough)
- Docker (recommended) *or* Python 3.11+ and Node.js 20+

**2. Configure Supabase**
- Create a new Supabase project
- Open the SQL editor and run [`backend/supabase_schema.sql`](backend/supabase_schema.sql) — this creates the `reports` table with Row Level Security so users can only see their own data
- Copy your Project URL and anon key from Settings → API

**3. Environment variables**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```
Fill in `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_KEY` in `backend/.env`, and the matching `NEXT_PUBLIC_*` values in `frontend/.env.local`.

**4a. Run with Docker Compose**
```bash
docker compose up --build
```
- Backend: http://localhost:8000/docs (interactive API docs)
- Frontend: http://localhost:3000

**4b. Run natively**
```bash
# Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## 📁 Project Structure

```
vitalscan-ai/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI routes
│   │   ├── biomarkers.py      # Reference ranges + deterministic parser
│   │   ├── analysis_agent.py  # Rate-limited AI analysis orchestration
│   │   ├── chat_agent.py      # RAG chat + term explainer (Gemini)
│   │   ├── model_manager.py   # Gemini model fallback cascade
│   │   ├── pdf_extractor.py   # PDF → text
│   │   ├── pdf_report.py      # Analysis → downloadable PDF
│   │   ├── auth.py            # Supabase JWT verification
│   │   ├── database.py        # Supabase client
│   │   └── reports_repo.py    # Report CRUD
│   ├── supabase_schema.sql
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js routes (/, /login, /signup)
│   │   ├── components/
│   │   │   ├── ui/              # shadcn-style primitives
│   │   │   └── dashboard/       # Upload, biomarker cards, charts, chat, sidebar
│   │   ├── context/auth-context.tsx
│   │   └── lib/                 # Supabase client + typed API client
│   └── Dockerfile
├── docker-compose.yml
└── setup.sh
```

---

## 🔒 Notes on Rate Limiting & Cost

VitalScan AI uses **Gemini exclusively** — no other LLM provider keys are required. The free tier is generous enough for personal/demo use. The backend also enforces a per-user daily analysis limit (`ANALYSIS_DAILY_LIMIT`, default 15) to help you stay within Gemini's free-tier quotas.

## 📸 Screenshots

Once you have the app running locally with your own Gemini + Supabase keys:
1. Upload a sample blood report PDF
2. Capture the dashboard, chat, and dark-mode views
3. Drop them into `docs/screenshots/` and reference them at the top of this README
4. Record a short screen capture and save it as `docs/demo.gif`

## ⚠️ Disclaimer

VitalScan AI provides AI-generated informational content only. It is **not** a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider about your lab results.

## 📄 License

See [LICENSE](LICENSE).
