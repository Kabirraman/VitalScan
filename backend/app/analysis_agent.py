import threading
from datetime import datetime, timedelta

from .config import get_settings
from .model_manager import ModelManager
from .prompts import ANALYSIS_SYSTEM_PROMPT

settings = get_settings()
_lock = threading.Lock()
# In-memory per-user rate limit tracking: {user_id: {"count": int, "reset_at": datetime}}
_usage: dict[str, dict] = {}


class AnalysisAgent:
    def __init__(self):
        self.model_manager = ModelManager()

    def check_rate_limit(self, user_id: str):
        with _lock:
            entry = _usage.get(user_id)
            now = datetime.utcnow()
            if not entry or now >= entry["reset_at"]:
                entry = {"count": 0, "reset_at": now + timedelta(days=1)}
                _usage[user_id] = entry

            if entry["count"] >= settings.ANALYSIS_DAILY_LIMIT:
                remaining = entry["reset_at"] - now
                hours, rem = divmod(remaining.seconds, 3600)
                minutes = rem // 60
                return False, f"Daily limit reached. Resets in {hours}h {minutes}m", entry
            return True, None, entry

    def analyze_report(self, user_id: str, patient_name: str, age, gender: str, report_text: str):
        can_analyze, error_msg, entry = self.check_rate_limit(user_id)
        if not can_analyze:
            return {"success": False, "error": error_msg}

        data = {
            "patient_name": patient_name or "",
            "age": age or "",
            "gender": gender or "",
            "report": report_text,
        }

        result = self.model_manager.generate_analysis(data, ANALYSIS_SYSTEM_PROMPT)

        if result["success"]:
            with _lock:
                entry["count"] += 1

        return result

    def usage_status(self, user_id: str):
        _, _, entry = self.check_rate_limit(user_id)
        return {
            "used": entry["count"],
            "limit": settings.ANALYSIS_DAILY_LIMIT,
            "reset_at": entry["reset_at"].isoformat(),
        }
