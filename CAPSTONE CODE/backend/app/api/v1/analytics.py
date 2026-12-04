from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from app.database.session import get_db
from app.services.analytics_service import AnalyticsService
from app.api.deps import require_admin
from app.schemas.schemas import DashboardOverview

router = APIRouter()


@router.get("/overview", response_model=DashboardOverview)
def get_analytics_overview(
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Admin dashboard high-level metric cards."""
    return AnalyticsService.get_dashboard_overview(db)


@router.get("/appointments")
def get_appointment_analytics(
    days: int = 7,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Daily appointment trends and status distribution."""
    trends = AnalyticsService.get_daily_appointment_trends(db, days)
    status_dist = AnalyticsService.get_status_distribution(db)
    priority_dist = AnalyticsService.get_priority_distribution(db)
    return {
        "daily_trends": trends,
        "status_distribution": status_dist,
        "priority_distribution": priority_dist
    }


@router.get("/doctors")
def get_doctor_analytics(
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Doctor workloads and performance metrics."""
    return AnalyticsService.get_doctor_performance(db)


@router.get("/registrations")
def get_registration_analytics(
    days: int = 7,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Patient registration trends over time."""
    return AnalyticsService.get_registration_trends(db, days)
