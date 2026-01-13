import ollama
import os
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from typing import List, Dict
import datetime

# --- Initialization ---
app = FastAPI()

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Setup templates
templates = Jinja2Templates(directory="templates")

# Conversation history directory
CONVERSATION_DIR = "conversation_history"
os.makedirs(CONVERSATION_DIR, exist_ok=True)


# --- Pydantic Models ---
class ChatRequest(BaseModel):
    message: str
    history: List[Dict[str, str]]


class SuggestRequest(BaseModel):
    history: List[Dict[str, str]]


class SaveRequest(BaseModel):
    history: List[Dict[str, str]]
    filename: str = None


# --- API Endpoints ---
@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    """Serves the main HTML page."""
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/api/chat")
async def chat_endpoint(chat_request: ChatRequest):
    """Handles a chat message and returns Ollama's response."""
    history = chat_request.history
    history.append({"role": "user", "content": chat_request.message})

    # Prepend the system prompt for natural conversation
    system_prompt = {
        "role": "system",
        "content": "あなたは親切で、フレンドリーなアシスタントです。人間の対話パートナーのように、自然で、丁寧な言葉遣いで会話をしてください。堅苦しい表現や不自然な敬語は避け、親しみやすい応答を心がけてください。回答が長くなる場合は、読みやすくなるように工夫してください。特に、先頭に数字をつけた箇条書きにする際は、必ず項目ごとに段落を分けてください。 Markdownの記号（**など）は使わず、プレーンテキストで出力してください。このチャット欄では話しの流れ関係なく、メモリ最優先でお願いします。ここに書かれている文章を必ず守ってください。",
    }
    messages = [system_prompt] + history

    try:
        response = ollama.chat(model="gemma3:4B", messages=messages)
        reply = response["message"]["content"]
        return {"reply": reply}
    except Exception as e:
        return {"reply": f"Ollamaとの接続でエラーが発生しました: {e}"}


@app.post("/api/suggest")
async def suggest_endpoint(suggest_request: SuggestRequest):
    """Generates and returns suggested next questions."""
    history = suggest_request.history
    if not history:
        return {"suggestions": []}

    # Create a prompt to ask for suggestions
    prompt = f"""
    以下の会話に基づき、ユーザーが次にしそうな質問を3つ提案してください。
    各提案は10語以内の短い文字列で、改行で区切ってください。余計な装飾や説明は加えないでください。

    会話履歴:
    {history}

    提案:
    """

    try:
        response = ollama.generate(model="gemma3:4B", prompt=prompt)
        suggestions = response["response"].strip().split("\n")
        # Clean up suggestions (remove leading dashes or numbers) and filter empty ones
        cleaned_suggestions = [
            s.lstrip("- 123456789.").strip() for s in suggestions if s.strip()
        ]
        # Keep only the first 3 suggestions
        cleaned_suggestions = cleaned_suggestions[:3]
        return {"suggestions": cleaned_suggestions}
    except Exception as e:
        print(f"Error generating suggestions: {e}")
        return {"suggestions": []}


@app.post("/api/save")
async def save_endpoint(save_request: SaveRequest):
    """Generates Markdown content for download."""
    history = save_request.history

    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")

    # Use provided filename or generate default
    if save_request.filename:
        # Ensure .md extension
        if not save_request.filename.endswith(".md"):
            filename = f"{save_request.filename}.md"
        else:
            filename = save_request.filename
    else:
        filename = f"conversation_{timestamp}.md"

    # Generate Markdown content
    try:
        content = f"# Conversation - {timestamp}\n\n"
        for item in history:
            role = item.get("role", "unknown").capitalize()
            message = item.get("content", "")
            if role == "User":
                content += f"**> {role}:**\n\n"
            else:
                content += f"**> {role}:**\n"
            content += f"{message}\n\n---\n\n"

        return {"status": "success", "filename": filename, "content": content}
    except Exception as e:
        return {"status": "error", "message": str(e)}


# To run this app:
# uvicorn main:app --reload
