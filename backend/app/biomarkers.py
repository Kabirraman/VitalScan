"""
Deterministic biomarker extraction & classification.

Rather than relying on the LLM to produce structured numbers (which is
unreliable), we regex-scan the extracted PDF text against a curated
reference-range table. This powers the dashboard cards, charts, category
grouping, and health score independently of the free-text AI narrative.
"""
import re
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class BiomarkerDef:
    key: str
    label: str
    aliases: list[str]
    unit: str
    low: float
    high: float
    category: str
    female_low: Optional[float] = None
    female_high: Optional[float] = None


# Reference ranges are typical adult ranges for general guidance only.
BIOMARKERS: list[BiomarkerDef] = [
    # Blood Count
    BiomarkerDef("hemoglobin", "Hemoglobin", ["hemoglobin", "haemoglobin", "hb"], "g/dL", 13.5, 17.5, "Blood Count", female_low=12.0, female_high=15.5),
    BiomarkerDef("rbc", "RBC Count", ["rbc count", "red blood cell", "rbc"], "mill/uL", 4.5, 5.9, "Blood Count", female_low=4.0, female_high=5.2),
    BiomarkerDef("wbc", "WBC Count", ["wbc count", "white blood cell", "total leucocyte count", "tlc", "wbc"], "cells/uL", 4000, 11000, "Blood Count"),
    BiomarkerDef("platelet", "Platelet Count", ["platelet count", "platelets"], "lakhs/uL", 1.5, 4.5, "Blood Count"),
    BiomarkerDef("hematocrit", "Hematocrit (PCV)", ["hematocrit", "haematocrit", "pcv"], "%", 38.8, 50.0, "Blood Count", female_low=34.9, female_high=44.5),
    # Liver Function
    BiomarkerDef("alt", "ALT (SGPT)", ["alt", "sgpt"], "U/L", 7, 56, "Liver Function"),
    BiomarkerDef("ast", "AST (SGOT)", ["ast", "sgot"], "U/L", 5, 40, "Liver Function"),
    BiomarkerDef("alp", "ALP", ["alkaline phosphatase", "alp"], "U/L", 44, 147, "Liver Function"),
    BiomarkerDef("bilirubin_total", "Total Bilirubin", ["total bilirubin", "bilirubin total", "bilirubin"], "mg/dL", 0.1, 1.2, "Liver Function"),
    BiomarkerDef("albumin", "Albumin", ["albumin"], "g/dL", 3.5, 5.0, "Liver Function"),
    # Kidney Function
    BiomarkerDef("creatinine", "Creatinine", ["creatinine"], "mg/dL", 0.7, 1.3, "Kidney Function", female_low=0.6, female_high=1.1),
    BiomarkerDef("urea", "Blood Urea", ["blood urea", "urea"], "mg/dL", 15, 45, "Kidney Function"),
    BiomarkerDef("uric_acid", "Uric Acid", ["uric acid"], "mg/dL", 3.4, 7.2, "Kidney Function", female_low=2.4, female_high=6.0),
    BiomarkerDef("egfr", "eGFR", ["egfr"], "mL/min", 90, 120, "Kidney Function"),
    # Diabetes
    BiomarkerDef("glucose_fasting", "Fasting Glucose", ["fasting blood glucose", "fasting glucose", "fbs", "glucose fasting"], "mg/dL", 70, 100, "Diabetes"),
    BiomarkerDef("hba1c", "HbA1c", ["hba1c", "glycated hemoglobin"], "%", 4.0, 5.6, "Diabetes"),
    # Vitamins
    BiomarkerDef("vitamin_d", "Vitamin D (25-OH)", ["vitamin d", "25-oh vitamin d", "vitamin d3"], "ng/mL", 30, 100, "Vitamins"),
    BiomarkerDef("vitamin_b12", "Vitamin B12", ["vitamin b12", "cobalamin"], "pg/mL", 200, 900, "Vitamins"),
    BiomarkerDef("folate", "Folate", ["folate", "folic acid"], "ng/mL", 3.0, 17.0, "Vitamins"),
    # Lipid Profile
    BiomarkerDef("total_cholesterol", "Total Cholesterol", ["total cholesterol", "cholesterol total", "cholesterol"], "mg/dL", 0, 200, "Lipid Profile"),
    BiomarkerDef("ldl", "LDL Cholesterol", ["ldl cholesterol", "ldl"], "mg/dL", 0, 100, "Lipid Profile"),
    BiomarkerDef("hdl", "HDL Cholesterol", ["hdl cholesterol", "hdl"], "mg/dL", 40, 60, "Lipid Profile"),
    BiomarkerDef("triglycerides", "Triglycerides", ["triglycerides"], "mg/dL", 0, 150, "Lipid Profile"),
]

CATEGORY_ORDER = [
    "Blood Count", "Liver Function", "Kidney Function",
    "Diabetes", "Vitamins", "Lipid Profile",
]

NUM_RE = r"([-+]?\d{1,4}(?:[.,]\d{1,3})?)"


def _range_for(bd: BiomarkerDef, gender: Optional[str]):
    if gender and gender.lower().startswith("f") and bd.female_low is not None:
        return bd.female_low, bd.female_high
    return bd.low, bd.high


def _classify(value: float, low: float, high: float) -> str:
    span = max(high - low, 0.0001)
    if low <= value <= high:
        return "normal"
    tolerance = span * 0.10
    if low - tolerance <= value <= high + tolerance:
        return "borderline"
    return "low" if value < low else "high"


def extract_biomarkers(text: str, gender: Optional[str] = None) -> list[dict]:
    """Scan report text and return matched biomarkers with status + ranges."""
    results: list[dict] = []
    seen = set()
    lines = text.split("\n")

    for bd in BIOMARKERS:
        if bd.key in seen:
            continue
        for alias in sorted(bd.aliases, key=len, reverse=True):
            pattern = re.compile(r"\b" + re.escape(alias) + r"\b[^\d\n]{0,25}" + NUM_RE, re.IGNORECASE)
            match = None
            # search line-by-line first (more precise), then full text as fallback
            for line in lines:
                m = pattern.search(line)
                if m:
                    match = m
                    break
            if not match:
                match = pattern.search(text)
            if match:
                raw = match.group(1).replace(",", ".")
                try:
                    value = float(raw)
                except ValueError:
                    continue
                low, high = _range_for(bd, gender)
                status = _classify(value, low, high)
                results.append({
                    "key": bd.key,
                    "label": bd.label,
                    "value": value,
                    "unit": bd.unit,
                    "range_low": low,
                    "range_high": high,
                    "status": status,
                    "category": bd.category,
                })
                seen.add(bd.key)
                break
    return results


def compute_health_score(biomarkers: list[dict]) -> Optional[int]:
    if not biomarkers:
        return None
    points = {"normal": 100, "borderline": 60, "low": 25, "high": 25}
    total = sum(points.get(b["status"], 50) for b in biomarkers)
    return round(total / len(biomarkers))


def group_by_category(biomarkers: list[dict]) -> dict[str, list[dict]]:
    grouped: dict[str, list[dict]] = {c: [] for c in CATEGORY_ORDER}
    for b in biomarkers:
        grouped.setdefault(b["category"], []).append(b)
    return {k: v for k, v in grouped.items() if v}
