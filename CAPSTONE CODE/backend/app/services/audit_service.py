from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional
from app.models.models import AuditLog


def log_audit_event(
    db: Session,
    action: str,
    entity_type: str,
    entity_id: int,
    user_id: Optional[int] = None,
    details: Optional[str] = None
) -> AuditLog:
    """Records an audit log entry for system traceability."""
    audit_entry = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=details,
        created_at=datetime.utcnow()
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)
    return audit_entry
