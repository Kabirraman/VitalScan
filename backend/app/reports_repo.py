from datetime import datetime, timezone

from .database import get_supabase

TABLE = "reports"


def create_report(user_id: str, name: str, report_text: str, biomarkers: list[dict], health_score):
    supabase = get_supabase()
    row = {
        "user_id": user_id,
        "name": name,
        "report_text": report_text,
        "biomarkers": biomarkers,
        "health_score": health_score,
        "analysis": None,
        "chat_history": [],
    }
    res = supabase.table(TABLE).insert(row).execute()
    return res.data[0]


def update_analysis(report_id: str, user_id: str, analysis: str, model_used: str):
    supabase = get_supabase()
    res = (
        supabase.table(TABLE)
        .update({"analysis": analysis, "model_used": model_used})
        .eq("id", report_id)
        .eq("user_id", user_id)
        .execute()
    )
    return res.data[0] if res.data else None


def list_reports(user_id: str, search: str | None = None):
    supabase = get_supabase()
    query = supabase.table(TABLE).select(
        "id, name, health_score, created_at, updated_at"
    ).eq("user_id", user_id).order("created_at", desc=True)
    if search:
        query = query.ilike("name", f"%{search}%")
    return query.execute().data


def get_report(report_id: str, user_id: str):
    supabase = get_supabase()
    res = (
        supabase.table(TABLE)
        .select("*")
        .eq("id", report_id)
        .eq("user_id", user_id)
        .single()
        .execute()
    )
    return res.data


def delete_report(report_id: str, user_id: str):
    supabase = get_supabase()
    supabase.table(TABLE).delete().eq("id", report_id).eq("user_id", user_id).execute()


def rename_report(report_id: str, user_id: str, name: str):
    supabase = get_supabase()
    res = (
        supabase.table(TABLE)
        .update({"name": name})
        .eq("id", report_id)
        .eq("user_id", user_id)
        .execute()
    )
    return res.data[0] if res.data else None


def append_chat_message(report_id: str, user_id: str, role: str, content: str):
    supabase = get_supabase()
    report = get_report(report_id, user_id)
    history = report.get("chat_history") or []
    history.append({
        "role": role,
        "content": content,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })
    supabase.table(TABLE).update({"chat_history": history}).eq("id", report_id).eq(
        "user_id", user_id
    ).execute()
    return history
