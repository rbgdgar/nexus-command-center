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

app = FastAPI(
    title="NEXUS AI OS",
    description="Personal agentic AI operating layer",
    version="0.1.0",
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
nexus = NexusAgent()


class ChatRequest(BaseModel):
    message: str


@app.get("/")
async def root():
    return {
        "name": "NEXUS",
        "version": "0.1.0",
        "status": "online",
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "agent": "online",
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):
    response = await nexus.run(request.message)

    return {
        "response": response,
    }
    
@app.get("/api/system")
async def system_status():
    return {
        "system": get_system_info(),
        "cpu": get_cpu_usage(),
        "memory": get_memory_usage(),
        "disk": get_disk_usage(),
    }