import io
import re

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

STATUS_COLORS = {
    "normal": colors.HexColor("#16a34a"),
    "borderline": colors.HexColor("#ca8a04"),
    "high": colors.HexColor("#dc2626"),
    "low": colors.HexColor("#dc2626"),
}


def _markdown_to_paragraphs(md_text: str, styles) -> list:
    flow = []
    for raw_line in (md_text or "").split("\n"):
        line = raw_line.strip()
        if not line:
            flow.append(Spacer(1, 6))
            continue
        line = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", line)
        if line.startswith("### "):
            flow.append(Paragraph(line[4:], styles["Heading3"]))
        elif line.startswith("#### "):
            flow.append(Paragraph(line[5:], styles["Heading4"]))
        elif line.startswith("> "):
            flow.append(Paragraph(f"<i>{line[2:]}</i>", styles["Italic"]))
        elif line.startswith("- "):
            flow.append(Paragraph(f"&bull;&nbsp;&nbsp;{line[2:]}", styles["Normal"]))
        else:
            flow.append(Paragraph(line, styles["Normal"]))
    return flow


def build_report_pdf(report_name: str, patient_name: str, health_score, biomarkers: list[dict], analysis_md: str) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2 * cm, bottomMargin=2 * cm)
    styles = getSampleStyleSheet()
    if "Heading4" not in styles:
        styles.add(ParagraphStyle(name="Heading4", parent=styles["Heading3"], fontSize=11))

    flow = []
    flow.append(Paragraph("VitalScan AI — Blood Report Analysis", styles["Title"]))
    subtitle = report_name + (f" · {patient_name}" if patient_name else "")
    flow.append(Paragraph(subtitle, styles["Normal"]))
    if health_score is not None:
        flow.append(Spacer(1, 8))
        flow.append(Paragraph(f"<b>Health Score:</b> {health_score}/100 (informational only)", styles["Normal"]))
    flow.append(Spacer(1, 14))

    if biomarkers:
        flow.append(Paragraph("Biomarker Summary", styles["Heading2"]))
        table_data = [["Biomarker", "Value", "Reference Range", "Status"]]
        for b in biomarkers:
            table_data.append([
                b["label"],
                f"{b['value']} {b['unit']}",
                f"{b['range_low']}–{b['range_high']} {b['unit']}",
                b["status"].capitalize(),
            ])
        table = Table(table_data, colWidths=[5 * cm, 3.5 * cm, 5 * cm, 3 * cm])
        style_cmds = [
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ]
        for i, b in enumerate(biomarkers, start=1):
            style_cmds.append(("TEXTCOLOR", (3, i), (3, i), STATUS_COLORS.get(b["status"], colors.black)))
        table.setStyle(TableStyle(style_cmds))
        flow.append(table)
        flow.append(Spacer(1, 16))

    flow.append(Paragraph("AI Analysis", styles["Heading2"]))
    flow.extend(_markdown_to_paragraphs(analysis_md, styles))

    doc.build(flow)
    return buffer.getvalue()
