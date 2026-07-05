import logging
import time
from enum import Enum

from google import genai
from google.genai import types as genai_types

from .config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class ModelTier(Enum):
    PRIMARY = "primary"
    SECONDARY = "secondary"
    TERTIARY = "tertiary"
    FALLBACK = "fallback"


class ModelManager:
    """Manages Gemini model selection with automatic fallback across a free-tier cascade."""

    MODEL_CONFIG = {
        ModelTier.PRIMARY: {"model": "gemini-2.5-flash", "max_tokens": 2000, "temperature": 0.7},
        ModelTier.SECONDARY: {"model": "gemini-2.0-flash", "max_tokens": 2000, "temperature": 0.7},
        ModelTier.TERTIARY: {"model": "gemini-2.5-flash-lite", "max_tokens": 2000, "temperature": 0.7},
        ModelTier.FALLBACK: {"model": "gemini-2.0-flash-lite", "max_tokens": 2000, "temperature": 0.7},
    }

    def __init__(self):
        self.enabled = bool(settings.GEMINI_API_KEY)
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY) if self.enabled else None

    def generate_analysis(self, data, system_prompt, retry_count=0):
        if not self.enabled:
            return {"success": False, "error": "GEMINI_API_KEY is not configured on the server."}

        if retry_count > 3:
            return {"success": False, "error": "All models failed after multiple retries"}

        tier = list(ModelTier)[min(retry_count, 3)]
        model_config = self.MODEL_CONFIG[tier]
        model_name = model_config["model"]

        try:
            response = self.client.models.generate_content(
                model=model_name,
                contents=str(data),
                config=genai_types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=model_config["temperature"],
                    max_output_tokens=model_config["max_tokens"],
                ),
            )
            return {
                "success": True,
                "content": response.text,
                "model_used": f"gemini/{model_name}",
            }
        except Exception as e:
            error_message = str(e).lower()
            logger.warning("Model %s failed: %s", model_name, error_message)
            if "rate limit" in error_message or "quota" in error_message or "429" in error_message:
                time.sleep(1.5)
            return self.generate_analysis(data, system_prompt, retry_count + 1)
