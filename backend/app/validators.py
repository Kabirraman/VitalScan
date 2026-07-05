from .config import get_settings

settings = get_settings()

MEDICAL_TERMS = [
    "blood", "test", "report", "laboratory", "lab", "patient", "specimen",
    "reference range", "analysis", "results", "medical", "diagnostic",
    "hemoglobin", "wbc", "rbc", "platelet", "glucose", "creatinine",
]


def validate_pdf_content(text: str):
    if len(text.strip()) < 50:
        return False, "Extracted text is too short. Please ensure the PDF contains valid text."

    text_lower = text.lower()
    term_matches = sum(1 for term in MEDICAL_TERMS if term in text_lower)
    if term_matches < 3:
        return False, "This doesn't look like a medical/blood report. Please upload a valid lab report PDF."

    return True, None
