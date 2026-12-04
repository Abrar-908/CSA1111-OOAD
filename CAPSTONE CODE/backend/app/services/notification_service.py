from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
from app.models.models import Notification
from app.websocket.manager import ws_manager


async def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notification_type: str = "general"
) -> Notification:
    """Creates a notification record and dispatches real-time WebSocket update."""
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        notification_type=notification_type,
        is_read=False,
        created_at=datetime.utcnow()
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)

    # Dispatch to user via WebSocket if connected
    await ws_manager.send_to_user(
        user_id=user_id,
        message={
            "type": "NEW_NOTIFICATION",
            "data": {
                "notification_id": notification.notification_id,
                "title": notification.title,
                "message": notification.message,
                "notification_type": notification.notification_type,
                "created_at": notification.created_at.isoformat()
            }
        }
    )

    return notification
