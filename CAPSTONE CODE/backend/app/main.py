from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import Optional
import logging

from app.core.config import settings
from app.database.session import Base, engine
from app.api.v1.router import api_router
from app.websocket.manager import ws_manager

# Initialize tables
Base.metadata.create_all(bind=engine)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Hospital Appointment and Patient Queue Management System...")
    logger.info(f"Course: {settings.COURSE_NAME} | Guide: {settings.GUIDE}")
    yield
    logger.info("Shutting down application...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Full-stack Hospital Appointment and Patient Queue Management System for CSA1111 OOAD",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permits local React Vite frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {
        "project": settings.PROJECT_NAME,
        "course": settings.COURSE_NAME,
        "institution": settings.INSTITUTION,
        "guide": settings.GUIDE,
        "status": "Online",
        "docs_url": "/docs"
    }


# WebSocket Endpoint for Live Real-Time Queue Updates & Notifications
@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    doctor_id: Optional[int] = Query(None),
    user_id: Optional[int] = Query(None)
):
    await ws_manager.connect(websocket, doctor_id=doctor_id, user_id=user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Handle client ping or subscription change if sent
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        ws_manager.disconnect(websocket)
