from typing import Optional

from pydantic import BaseModel, EmailStr


class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AnalyzeRequest(BaseModel):
    report_id: str
    patient_name: Optional[str] = None
    age: Optional[str] = None
    gender: Optional[str] = None


class ChatRequest(BaseModel):
    report_id: str
    message: str


class RenameRequest(BaseModel):
    name: str


class ExplainTermRequest(BaseModel):
    term: str
