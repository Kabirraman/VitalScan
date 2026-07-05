from google import genai
from google.genai import types as genai_types
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from .config import get_settings
from .prompts import CHAT_SYSTEM_PROMPT

settings = get_settings()

_embeddings = None


def _get_embeddings():
    global _embeddings
    if _embeddings is None:
        _embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
    return _embeddings


class ChatAgent:
    """RAG-powered follow-up Q&A over a report, backed by Gemini."""

    def __init__(self):
        self.text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        self.model_name = "gemini-2.0-flash"
        self.enabled = bool(settings.GEMINI_API_KEY)
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY) if self.enabled else None

    def build_vector_store(self, text_content: str):
        text_content = text_content or "No report context available."
        texts = self.text_splitter.split_text(text_content) or [text_content]
        return FAISS.from_texts(texts, _get_embeddings())

    def get_response(self, query: str, vectorstore, chat_history: list[dict] | None = None) -> str:
        if not self.enabled:
            return "Error: GEMINI_API_KEY is not configured on the server."

        chat_history = chat_history or []

        try:
            retriever = vectorstore.as_retriever(search_kwargs={"k": 3})
            docs = retriever.invoke(query)
            context = "\n\n".join(d.page_content for d in docs)
            if context.strip() == "No report context available.":
                context = ""
        except Exception:
            context = ""

        history_text = ""
        if chat_history:
            recent = chat_history[-6:]
            history_text = "\n".join(
                f"{'User' if m['role'] == 'user' else 'Assistant'}: {m['content']}" for m in recent
            )

        if context.strip():
            user_message = f"Context from report:\n{context}\n\nConversation so far:\n{history_text}\n\nQuestion: {query}"
        else:
            user_message = f"Conversation so far:\n{history_text}\n\nQuestion: {query}\n\n(No report context available — answer from chat history only.)"

        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=user_message,
                config=genai_types.GenerateContentConfig(
                    system_instruction=CHAT_SYSTEM_PROMPT,
                    temperature=0.7,
                    max_output_tokens=500,
                ),
            )
            return response.text
        except Exception as e:
            return f"Error generating response: {str(e)}"

    def explain_term(self, term: str) -> str:
        if not self.enabled:
            return "Error: GEMINI_API_KEY is not configured on the server."
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=f"What is {term}?",
                config=genai_types.GenerateContentConfig(
                    system_instruction=(
                        "You explain medical/lab terms in 2-3 simple sentences for a general "
                        "audience, no jargon. End with nothing else — just the explanation."
                    ),
                    temperature=0.4,
                    max_output_tokens=150,
                ),
            )
            return response.text
        except Exception as e:
            return f"Error generating explanation: {str(e)}"
