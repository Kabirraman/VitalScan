import io

import pdfplumber

from .config import get_settings
from .validators import validate_pdf_content

settings = get_settings()


class PdfExtractionError(Exception):
    pass


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract and validate text from PDF bytes. Raises PdfExtractionError on failure."""
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            if len(pdf.pages) > settings.MAX_PDF_PAGES:
                raise PdfExtractionError(
                    f"PDF exceeds the maximum page limit of {settings.MAX_PDF_PAGES}."
                )

            text = ""
            for page in pdf.pages:
                extracted = page.extract_text()
                if not extracted:
                    raise PdfExtractionError(
                        "Could not extract text from this PDF. It may be a scanned image — "
                        "please upload a text-based PDF."
                    )
                text += extracted + "\n"
    except PdfExtractionError:
        raise
    except Exception as e:
        raise PdfExtractionError(f"Error reading PDF: {str(e)}") from e

    is_valid, error = validate_pdf_content(text)
    if not is_valid:
        raise PdfExtractionError(error)

    return text
