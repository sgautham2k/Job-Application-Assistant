# AI-Powered Job Application Assistant

Upload your resume. Paste a job description. Get a match score, a rewritten summary, a full cover letter, and your top skill gaps — in seconds.

> **Resume bullet point:** Built a full-stack AI web app using FastAPI and React that orchestrates a single Claude API call to simultaneously score resume-job alignment, rewrite the candidate's summary, generate a personalized cover letter, and surface the top 5 skill gaps with actionable learning paths.

---

## What It Does

A user uploads their resume as a PDF and pastes a job description. The app extracts the resume text, sends both to Claude in one structured prompt, and parses a JSON response containing five outputs — all returned to the frontend in a clean tabbed interface.

---

## How It Works

```
User (Browser)
    │
    │  POST /analyze
    │  multipart/form-data
    │  ├── resume.pdf
    │  ├── job_description (text)
    │  └── api_key
    ▼
FastAPI Backend
    │
    ├── PyPDF extracts text from resume PDF
    │
    ├── Builds single structured prompt
    │   (resume text + job description → JSON instructions)
    │
    ├── Sends to Claude (claude-sonnet-4-6)
    │   via Anthropic Python SDK
    │
    └── Parses JSON response
        │
        ▼
    {
      match_score,
      match_reasoning,
      rewritten_summary,
      cover_letter,
      skill_gaps [ × 5 ]
    }
        │
        ▼
React Frontend
    │
    ├── Overview tab  →  circular score indicator + reasoning
    ├── Resume tab    →  rewritten summary + copy button
    ├── Cover Letter  →  full letter + copy button
    └── Skill Gaps    →  5 cards with suggestions
```

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Backend framework | FastAPI | Async-native, automatic OpenAPI docs, multipart form support out of the box |
| AI model | Claude (`claude-sonnet-4-6`) via Anthropic Python SDK | Best-in-class instruction following; reliable JSON output from a single prompt |
| PDF parsing | PyPDF | Lightweight, no external dependencies, handles most resume PDF formats |
| Frontend framework | React + Vite | Component model maps cleanly to the tab-based result layout |
| HTTP client | Axios | FormData support and clean error handling for multipart uploads |
| Styling | Tailwind CSS | Utility-first keeps component styles co-located without a separate stylesheet |

---

## Project Structure

```
job-application-assistant/
├── backend/
│   └── main.py          # FastAPI app — /analyze and /health endpoints
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx
│       ├── index.css
│       └── App.jsx      # Full UI — two-panel layout, tabs, circular score
├── requirements.txt
└── README.md
```

---

## Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- An Anthropic API key — [console.anthropic.com](https://console.anthropic.com)

---

### Backend

```bash
# 1. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the API server (from the project root)
uvicorn backend.main:app --reload
```

API is available at `http://localhost:8000`.

---

### Frontend

```bash
# 1. Navigate to the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

App is available at `http://localhost:5173`.

---

## Using the App

1. Open `http://localhost:5173`
2. Enter your Anthropic API key
3. Upload your resume as a PDF (drag-and-drop or click to browse)
4. Paste the full job description
5. Click **Analyze Application**
6. Review results across four tabs:

| Tab | Content |
|---|---|
| **Overview** | Circular match score (0–100) with color-coded badge and reasoning paragraph |
| **Resume** | AI-rewritten professional summary targeted to the role — copy button included |
| **Cover Letter** | Complete personalized cover letter — copy button included |
| **Skill Gaps** | 5 numbered cards, each with the gap name and a concrete action to close it |

---

## API Reference

### `GET /health`

```json
{ "status": "ok" }
```

---

### `POST /analyze`

Accepts `multipart/form-data`.

| Field | Type | Description |
|---|---|---|
| `resume` | file | PDF resume |
| `job_description` | string | Full job posting text |
| `api_key` | string | Anthropic API key |

**Example request (curl)**

```bash
curl -X POST http://localhost:8000/analyze \
  -F "resume=@resume.pdf" \
  -F "job_description=We are looking for a senior backend engineer..." \
  -F "api_key=sk-ant-..."
```

**Example response**

```json
{
  "match_score": 74,
  "match_reasoning": "Strong Python and API design experience aligns well with the core requirements. The candidate lacks direct Kubernetes exposure and the team lead experience the role emphasizes.",
  "rewritten_summary": "Backend engineer with 6 years building high-throughput Python APIs and distributed data pipelines. Experienced in leading cross-functional delivery and designing systems that scale to millions of requests. Passionate about developer experience and clean service boundaries.",
  "cover_letter": "Dear Hiring Team,\n\nI am excited to apply for the Senior Backend Engineer role...",
  "skill_gaps": [
    {
      "skill": "Kubernetes",
      "suggestion": "Complete the CKA (Certified Kubernetes Administrator) certification and deploy a personal project to a managed cluster such as GKE or EKS."
    },
    {
      "skill": "Technical leadership",
      "suggestion": "Seek opportunities to lead sprint planning and architecture reviews in your current role, or contribute to open-source projects as a maintainer."
    },
    {
      "skill": "gRPC / Protocol Buffers",
      "suggestion": "Build a small service-to-service project using gRPC and compare it with your existing REST experience."
    },
    {
      "skill": "Observability tooling",
      "suggestion": "Instrument a project with OpenTelemetry and set up dashboards in Grafana to build hands-on experience with distributed tracing."
    },
    {
      "skill": "System design at scale",
      "suggestion": "Work through 'Designing Data-Intensive Applications' and practice system design interviews on platforms like Excalidraw with mock interviewers."
    }
  ]
}
```

---

## Key Design Decisions

**Single prompt for all five outputs**
All five outputs (score, reasoning, summary, cover letter, skill gaps) are requested in one Claude call. This avoids five round-trips, keeps latency low, and ensures the outputs are coherent with each other — the reasoning and the skill gaps, for instance, reference the same analysis.

**Circular score indicator**
A number alone (74/100) is harder to read at a glance than a filled arc. The circular SVG indicator communicates magnitude immediately and uses color (green / amber / red) to add a second signal without additional text.

**Tab layout for results**
The four outputs vary significantly in length and type — a number, a paragraph, a multi-paragraph letter, a list of cards. Showing them all at once would create an overwhelming wall of text. Tabs let the user focus on one output at a time and navigate naturally from assessment → action.

**API key passed per request, not stored**
The key is sent as a form field and used directly to instantiate the Anthropic client. Nothing is persisted server-side, which means no secrets management infrastructure and no risk of key leakage from a database.
