from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.app.agents.nexus import NexusAgent

from backend.app.tools.system_tools import (
    get_system_info,
    get_cpu_usage,
    get_memory_usage,
    get_disk_usage,
)

from backend.app.memory.store import (
    initialize_database,
    create_conversation,
    add_message,
    get_messages,
    list_conversations,
    conversation_exists,
)


app = FastAPI(
    title="NEXUS AI OS",
    description="Personal agentic AI operating layer",
    version="0.5.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


initialize_database()

nexus = NexusAgent()


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


@app.get("/")
async def root():
    return {
        "name": "NEXUS",
        "version": "0.5.0",
        "status": "online",
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "agent": "online",
        "memory": "online",
    }


@app.get("/api/system")
async def system_status():
    return {
        "system": get_system_info(),
        "cpu": get_cpu_usage(),
        "memory": get_memory_usage(),
        "disk": get_disk_usage(),
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):

    conversation_id = request.conversation_id

    if (
        not conversation_id
        or not conversation_exists(conversation_id)
    ):
        title = request.message[:60]

        conversation_id = create_conversation(
            title=title
        )

    history = get_messages(
        conversation_id,
        limit=20,
    )

    response = await nexus.run(
        request.message,
        history=history,
    )

    add_message(
        conversation_id,
        "user",
        request.message,
    )

    add_message(
        conversation_id,
        "assistant",
        response,
    )

    return {
        "conversation_id": conversation_id,
        "response": response,
    }


@app.get("/api/conversations")
async def conversations():
    return {
        "conversations": list_conversations()
    }


@app.get("/api/conversations/{conversation_id}")
async def conversation(conversation_id: str):
    return {
        "conversation_id": conversation_id,
        "messages": get_messages(
            conversation_id,
            limit=100,
        ),
    }