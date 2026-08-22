import sqlite3
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Response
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
from backend.app.memory.long_term import (
    MEMORY_CATEGORIES,
    forget_memory,
    initialize_memory,
    list_memories,
    memory_store,
    remember_fact,
    search_memory,
)
from backend.app.knowledge import (
    get_index_status,
    index_project,
    initialize_project_knowledge,
    search_project_knowledge,
)


app = FastAPI(
    title="NEXUS AI OS",
    description="Personal agentic AI operating layer",
    version="0.7.0",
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
initialize_memory()
initialize_project_knowledge()

nexus = NexusAgent()


class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None


class MemoryCreate(BaseModel):
    category: str
    key: str
    content: str
    source: str = "user"
    importance: int = 5


class MemoryUpdate(BaseModel):
    category: Optional[str] = None
    key: Optional[str] = None
    content: Optional[str] = None
    source: Optional[str] = None
    importance: Optional[int] = None


@app.get("/")
async def root():
    return {
        "name": "NEXUS",
        "version": "0.7.0",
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
        relevant_memories=search_memory(request.message, limit=5),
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


@app.get("/api/memories")
async def memories(
    category: Optional[str] = None,
    query: Optional[str] = Query(default=None, min_length=2),
):
    if category and category not in MEMORY_CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid memory category")
    items = search_memory(query, limit=50) if query else list_memories(category)
    return {"memories": items, "categories": sorted(MEMORY_CATEGORIES)}


@app.post("/api/memories", status_code=201)
async def create_memory(request: MemoryCreate):
    try:
        return remember_fact(**request.model_dump())
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@app.patch("/api/memories/{memory_id}")
async def edit_memory(memory_id: str, request: MemoryUpdate):
    try:
        memory = memory_store.update(
            memory_id, **request.model_dump(exclude_none=True)
        )
    except (ValueError, sqlite3.IntegrityError) as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    if not memory:
        raise HTTPException(status_code=404, detail="Memory not found")
    return memory


@app.delete("/api/memories/{memory_id}", status_code=204)
async def delete_memory(memory_id: str):
    if not forget_memory(memory_id):
        raise HTTPException(status_code=404, detail="Memory not found")
    return Response(status_code=204)


@app.get("/api/projects")
async def projects():
    return {"projects": [get_index_status()]}


@app.post("/api/projects/index")
async def refresh_project_index():
    return index_project()


@app.get("/api/projects/search")
async def search_project(query: str = Query(min_length=2), limit: int = 5):
    return {"results": search_project_knowledge(query, limit)}
