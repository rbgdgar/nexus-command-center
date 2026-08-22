from fastapi import FastAPI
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