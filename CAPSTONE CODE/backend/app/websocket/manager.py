from typing import List, Dict, Set
from fastapi import WebSocket
import json
import logging

logger = logging.getLogger(__name__)


class ConnectionManager:
    """
    Manages active WebSocket connections for real-time queue tracking,
    doctor console events, and in-app patient notifications.
    """

    def __init__(self):
        # All active connections
        self.active_connections: List[WebSocket] = []
        # Doctor queue subscribers: doctor_id -> Set[WebSocket]
        self.doctor_channels: Dict[int, Set[WebSocket]] = {}
        # User notifications: user_id -> Set[WebSocket]
        self.user_channels: Dict[int, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, doctor_id: int = None, user_id: int = None):
        await websocket.accept()
        self.active_connections.append(websocket)

        if doctor_id is not None:
            if doctor_id not in self.doctor_channels:
                self.doctor_channels[doctor_id] = set()
            self.doctor_channels[doctor_id].add(websocket)

        if user_id is not None:
            if user_id not in self.user_channels:
                self.user_channels[user_id] = set()
            self.user_channels[user_id].add(websocket)

        logger.info(f"WebSocket client connected. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

        for doc_id, subscribers in list(self.doctor_channels.items()):
            if websocket in subscribers:
                subscribers.remove(websocket)
                if not subscribers:
                    del self.doctor_channels[doc_id]

        for u_id, subscribers in list(self.user_channels.items()):
            if websocket in subscribers:
                subscribers.remove(websocket)
                if not subscribers:
                    del self.user_channels[u_id]

        logger.info(f"WebSocket client disconnected. Remaining: {len(self.active_connections)}")

    async def broadcast(self, message: dict):
        """Broadcasts event to all connected clients."""
        payload = json.dumps(message)
        dead_connections = []
        for connection in self.active_connections:
            try:
                await connection.send_text(payload)
            except Exception:
                dead_connections.append(connection)

        for dead in dead_connections:
            self.disconnect(dead)

    async def broadcast_to_doctor_queue(self, doctor_id: int, message: dict):
        """Broadcasts queue updates specifically to listeners of a doctor's queue."""
        payload = json.dumps(message)
        subscribers = self.doctor_channels.get(doctor_id, set())
        dead_connections = []
        for connection in subscribers:
            try:
                await connection.send_text(payload)
            except Exception:
                dead_connections.append(connection)

        for dead in dead_connections:
            self.disconnect(dead)

    async def send_to_user(self, user_id: int, message: dict):
        """Sends targeted notification to a specific user's active sockets."""
        payload = json.dumps(message)
        subscribers = self.user_channels.get(user_id, set())
        dead_connections = []
        for connection in subscribers:
            try:
                await connection.send_text(payload)
            except Exception:
                dead_connections.append(connection)

        for dead in dead_connections:
            self.disconnect(dead)


ws_manager = ConnectionManager()
