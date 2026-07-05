import os
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()


class Settings:
    APP_NAME: str = "VitalScan AI"
    APP_TAGLINE: str = "AI-Powered Blood Report Insights"

    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "")
    SUPABASE_JWT_SECRET: str = os.getenv("SUPABASE_JWT_SECRET", "")

    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", 20))
    MAX_PDF_PAGES: int = int(os.getenv("MAX_PDF_PAGES", 50))
    ANALYSIS_DAILY_LIMIT: int = int(os.getenv("ANALYSIS_DAILY_LIMIT", 15))

    CORS_ORIGINS: list[str] = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")


@lru_cache
def get_settings() -> Settings:
    return Settings()
