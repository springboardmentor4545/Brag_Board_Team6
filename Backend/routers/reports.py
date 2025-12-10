# routers/reports.py

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, constr

from .. import models, database
from ..security import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])


def success(message: str, data=None):
    return {"status": "success", "message": message, "data": data}


# --------------------------
# Report Input Schema
# --------------------------
class ReportCreate(BaseModel):
    reason: constr(min_length=3, max_length=300)


# --------------------------------------------------
#   REPORT A SHOUTOUT  → POST /reports/{shoutout_id}
# --------------------------------------------------
@router.post("/{shoutout_id}", status_code=status.HTTP_201_CREATED)
def report_shoutout(
    shoutout_id: int,
    payload: ReportCreate,
    db: Session = Depends(database.get_db),
    current_user=Depends(get_current_user),
):
    # Check if shoutout exists
    shoutout = (
        db.query(models.Shoutout)
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )

    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    # Create report entry
    report = models.Report(
        shoutout_id=shoutout_id,
        reported_by=current_user.id,
        reason=payload.reason.strip(),
    )

    db.add(report)
    db.commit()
    db.refresh(report)

    return success("Shoutout reported successfully", {"id": report.id})
