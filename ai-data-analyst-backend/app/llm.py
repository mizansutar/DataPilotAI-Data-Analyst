from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings


def get_llm(level: str = "low"):
    models = {
        "low": "gemini-3.5-flash-lite",
        "medium": "gemini-3.5-flash",
        "high": "gemini-3.5-flash",
    }
    model = models.get(level.lower())
    if not model:
        raise ValueError("level must be low, medium or high")
    return ChatGoogleGenerativeAI(
        model=model,
        google_api_key=settings.gemini_api_key,
        max_retries=2,
        temperature=0,
    )


def response_text(message) -> str:
    content = getattr(message, "content", message)
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts = []
        for block in content:
            if isinstance(block, dict) and block.get("type") == "text":
                parts.append(block.get("text", ""))
            elif isinstance(block, str):
                parts.append(block)
        return "\n".join(parts).strip()
    return str(content).strip()
