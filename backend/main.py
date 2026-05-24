import io
import json
import re

import anthropic
import pypdf
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Job Application Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/analyze")
async def analyze(
    resume: UploadFile = File(...),
    job_description: str = Form(...),
    api_key: str = Form(...),
):
    pdf_bytes = await resume.read()
    try:
        reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
        resume_text = "\n".join(page.extract_text() or "" for page in reader.pages)
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read PDF file.")

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="No text could be extracted from the PDF.")

    prompt = f"""You are an expert career coach, resume writer, and hiring manager with 20 years of experience.

Carefully analyze the candidate's resume against the job description below and provide a comprehensive assessment.

---
RESUME:
{resume_text}

---
JOB DESCRIPTION:
{job_description}

---
Respond with a single JSON object (no markdown, no extra text) with exactly these keys:

{{
  "match_score": <integer 0-100 reflecting how well this candidate fits the role>,
  "match_reasoning": "<2-3 sentences explaining the score, highlighting key strengths and gaps>",
  "rewritten_summary": "<3-4 sentence professional summary rewritten to target this specific role, written in first person, highlighting the most relevant experience and value proposition>",
  "cover_letter": "<complete, personalized 3-4 paragraph cover letter addressed to the hiring team, referencing specific details from both the resume and job description>",
  "skill_gaps": [
    {{"skill": "<gap name>", "suggestion": "<concrete actionable step to close this gap>"}},
    {{"skill": "<gap name>", "suggestion": "<concrete actionable step to close this gap>"}},
    {{"skill": "<gap name>", "suggestion": "<concrete actionable step to close this gap>"}},
    {{"skill": "<gap name>", "suggestion": "<concrete actionable step to close this gap>"}},
    {{"skill": "<gap name>", "suggestion": "<concrete actionable step to close this gap>"}}
  ]
}}"""

    client = anthropic.Anthropic(api_key=api_key)

    try:
        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4096,
            messages=[{"role": "user", "content": prompt}],
        )
    except anthropic.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Anthropic API key.")
    except anthropic.RateLimitError:
        raise HTTPException(status_code=429, detail="Anthropic rate limit reached. Please try again.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI request failed: {str(e)}")

    raw = message.content[0].text.strip()

    # Strip markdown code fences if present
    json_match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", raw)
    if json_match:
        raw = json_match.group(1)

    try:
        result = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="Failed to parse AI response as JSON.")

    required_keys = {"match_score", "match_reasoning", "rewritten_summary", "cover_letter", "skill_gaps"}
    if not required_keys.issubset(result.keys()):
        raise HTTPException(status_code=500, detail="AI response was missing required fields.")

    return result
