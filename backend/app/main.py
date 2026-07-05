import logging

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from . import reports_repo
from .analysis_agent import AnalysisAgent
from .auth import CurrentUser, get_current_user
from .biomarkers import compute_health_score, extract_biomarkers, group_by_category
from .chat_agent import ChatAgent
from .config import get_settings
from .database import get_supabase
from .pdf_extractor import PdfExtractionError, extract_text_from_pdf
from .pdf_report import build_report_pdf
from .prompts import FOLLOW_UP_SUGGESTIONS
from .schemas import ChatRequest, ExplainTermRequest, LoginRequest, RenameRequest, SignupRequest
from .vector_cache import get_or_build

logging.basicConfig(level=logging.INFO)
settings = get_settings()

app = FastAPI(title=settings.APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

analysis_agent = AnalysisAgent()
chat_agent = ChatAgent()


@app.get("/api/health")
def health():
    return {"status": "ok", "app": settings.APP_NAME}


# ---------------------------------------------------------------------------
# Auth (thin proxy to Supabase Auth so the frontend never needs the anon key
# directly if you don't want to expose it — optional, frontend can also call
# Supabase JS SDK directly)
# ---------------------------------------------------------------------------

@app.post("/api/auth/signup")
def signup(payload: SignupRequest):
    supabase = get_supabase()
    try:
        res = supabase.auth.sign_up({
            "email": payload.email,
            "password": payload.password,
            "options": {"data": {"name": payload.name}},
        })
        return {"user": res.user, "session": res.session}
    except Exception as e:
        raise HTTPException(400, str(e))


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    supabase = get_supabase()
    try:
        res = supabase.auth.sign_in_with_password({
            "email": payload.email, "password": payload.password,
        })
        return {"user": res.user, "session": res.session}
    except Exception as e:
        raise HTTPException(401, str(e))


# ---------------------------------------------------------------------------
# Reports: upload -> extract -> biomarkers -> analyze
# ---------------------------------------------------------------------------

@app.post("/api/reports/upload")
async def upload_report(
    file: UploadFile = File(...),
    gender: str | None = None,
    user: CurrentUser = Depends(get_current_user),
):
    if file.content_type != "application/pdf":
        raise HTTPException(400, "Invalid file type. Please upload a PDF file.")

    file_bytes = await file.read()
    size_mb = len(file_bytes) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(400, f"File size ({size_mb:.1f}MB) exceeds the {settings.MAX_UPLOAD_SIZE_MB}MB limit.")

    try:
        text = extract_text_from_pdf(file_bytes)
    except PdfExtractionError as e:
        raise HTTPException(422, str(e))

    biomarkers = extract_biomarkers(text, gender)
    health_score = compute_health_score(biomarkers)

    report_name = file.filename.rsplit(".", 1)[0] if file.filename else "Blood Report"
    report = reports_repo.create_report(user.id, report_name, text, biomarkers, health_score)

    return {
        "report_id": report["id"],
        "name": report["name"],
        "biomarkers": biomarkers,
        "grouped_biomarkers": group_by_category(biomarkers),
        "health_score": health_score,
    }


@app.post("/api/reports/{report_id}/analyze")
def analyze_report(report_id: str, patient_name: str | None = None, age: str | None = None,
                    gender: str | None = None, user: CurrentUser = Depends(get_current_user)):
    report = reports_repo.get_report(report_id, user.id)
    if not report:
        raise HTTPException(404, "Report not found")

    result = analysis_agent.analyze_report(
        user_id=user.id,
        patient_name=patient_name,
        age=age,
        gender=gender,
        report_text=report["report_text"],
    )

    if not result["success"]:
        raise HTTPException(429 if "limit" in result["error"].lower() else 502, result["error"])

    reports_repo.update_analysis(report_id, user.id, result["content"], result["model_used"])

    biomarkers = report.get("biomarkers") or []
    detected_labels = [b["label"] for b in biomarkers if b["status"] != "normal"] or [b["label"] for b in biomarkers[:3]]
    suggestions = [
        FOLLOW_UP_SUGGESTIONS[0].format(biomarker=detected_labels[0]) if detected_labels else FOLLOW_UP_SUGGESTIONS[1],
        *FOLLOW_UP_SUGGESTIONS[1:4],
    ]

    return {"analysis": result["content"], "model_used": result["model_used"], "suggested_questions": suggestions}


@app.get("/api/reports")
def list_reports(search: str | None = Query(default=None), user: CurrentUser = Depends(get_current_user)):
    return reports_repo.list_reports(user.id, search)


@app.get("/api/reports/{report_id}")
def get_report(report_id: str, user: CurrentUser = Depends(get_current_user)):
    report = reports_repo.get_report(report_id, user.id)
    if not report:
        raise HTTPException(404, "Report not found")
    report["grouped_biomarkers"] = group_by_category(report.get("biomarkers") or [])
    return report


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: str, user: CurrentUser = Depends(get_current_user)):
    reports_repo.delete_report(report_id, user.id)
    return {"deleted": True}


@app.patch("/api/reports/{report_id}")
def rename_report(report_id: str, payload: RenameRequest, user: CurrentUser = Depends(get_current_user)):
    updated = reports_repo.rename_report(report_id, user.id, payload.name)
    if not updated:
        raise HTTPException(404, "Report not found")
    return updated


@app.get("/api/reports/{report_id}/pdf")
def download_pdf(report_id: str, user: CurrentUser = Depends(get_current_user)):
    report = reports_repo.get_report(report_id, user.id)
    if not report:
        raise HTTPException(404, "Report not found")
    if not report.get("analysis"):
        raise HTTPException(400, "This report hasn't been analyzed yet.")

    pdf_bytes = build_report_pdf(
        report_name=report["name"],
        patient_name="",
        health_score=report.get("health_score"),
        biomarkers=report.get("biomarkers") or [],
        analysis_md=report["analysis"],
    )
    filename = f"{report['name'].replace(' ', '_')}_analysis.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# ---------------------------------------------------------------------------
# Chat with report
# ---------------------------------------------------------------------------

@app.post("/api/chat")
def chat(payload: ChatRequest, user: CurrentUser = Depends(get_current_user)):
    report = reports_repo.get_report(payload.report_id, user.id)
    if not report:
        raise HTTPException(404, "Report not found")

    history = report.get("chat_history") or []
    context_text = report.get("report_text", "")
    vector_store = get_or_build(payload.report_id, context_text, chat_agent)

    reports_repo.append_chat_message(payload.report_id, user.id, "user", payload.message)
    response_text = chat_agent.get_response(payload.message, vector_store, history)
    reports_repo.append_chat_message(payload.report_id, user.id, "assistant", response_text)

    return {"response": response_text}


@app.post("/api/explain-term")
def explain_term(payload: ExplainTermRequest, user: CurrentUser = Depends(get_current_user)):
    return {"term": payload.term, "explanation": chat_agent.explain_term(payload.term)}


@app.get("/api/usage")
def usage(user: CurrentUser = Depends(get_current_user)):
    return analysis_agent.usage_status(user.id)
