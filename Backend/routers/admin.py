# routers/admin.py
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from .. import models, database, schemas
from ..security import get_current_admin_user

router = APIRouter(prefix="/admin", tags=["Admin"])


def success(message: str, data=None):
    return {"status": "success", "message": message, "data": data}


# -----------------------------
# SCHEMAS
# -----------------------------
class RoleUpdate(BaseModel):
    role: models.UserRole


# =============================================================
# GET ALL REPORTS
# =============================================================
@router.get("/reports")
def get_all_reports(
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    reports = db.query(models.Report).all()

    output = []
    for r in reports:
        shoutout = r.shoutout
        reporter = r.reporter

        output.append(
            {
                "id": r.id,
                "reason": r.reason,
                "created_at": r.created_at,
                "shoutout": {
                    "id": shoutout.id if shoutout else None,
                    "message": shoutout.message if shoutout else None,
                    "sender": {
                        "id": shoutout.sender.id,
                        "name": shoutout.sender.name,
                        "department": shoutout.sender.department,
                    }
                    if shoutout and shoutout.sender
                    else None,
                },
                "reported_by": {
                    "id": reporter.id,
                    "name": reporter.name,
                    "department": reporter.department,
                }
                if reporter
                else None,
            }
        )

    return success("Reports fetched", data=output)


# =============================================================
# DELETE REPORT
# =============================================================
@router.delete("/reports/{report_id}")
def delete_report(
    report_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    report = db.query(models.Report).filter(models.Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    db.delete(report)
    db.commit()

    return success("Report resolved (deleted)")


# =============================================================
# USERS LIST (FIXED)
# =============================================================
@router.get("/users")
def get_all_users(
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    users = db.query(models.User).order_by(models.User.id.asc()).all()

    output = []
    for u in users:
        output.append(
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "department": u.department,
                "role": u.role,
                "is_active": u.is_active,
                "joined_at": u.joined_at,
            }
        )

    return success("Users fetched successfully", data=output)


# =============================================================
# DELETE USER
# =============================================================
@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user)
    db.commit()

    return success("User deleted successfully")


# =============================================================
# UPDATE USER ROLE
# =============================================================
@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    payload: RoleUpdate,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.role = payload.role
    db.commit()

    return success("User role updated")


# =============================================================
# TOGGLE ACTIVE
# =============================================================
@router.patch("/users/{user_id}/active")
def toggle_user_active(
    user_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.is_active = not user.is_active
    db.commit()

    return success(
        "User active status updated",
        data={"user_id": user_id, "is_active": user.is_active},
    )


# =============================================================
# BLOCK USER
# =============================================================
@router.patch("/users/{user_id}/block")
def block_user(
    user_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.is_active = False
    user.is_blocked = True
    db.commit()

    return success("User blocked")


# =============================================================
# GET ALL COMMENTS
# =============================================================
@router.get("/comments")
def admin_get_all_comments(
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    comments = db.query(models.Comment).all()

    result = []
    for c in comments:
        result.append(
            {
                "id": c.id,
                "content": c.content,
                "flag_reason": c.flag_reason,
                "created_at": c.created_at,
                "user": {
                    "id": c.user.id,
                    "name": c.user.name,
                    "department": c.user.department,
                }
                if c.user
                else None,
            }
        )

    return success("Comments fetched", data=result)


# =============================================================
# GET FLAGGED COMMENTS
# =============================================================
@router.get("/comments/flagged")
def admin_get_flagged_comments(
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    comments = (
        db.query(models.Comment)
        .filter(models.Comment.is_flagged == True)
        .all()
    )

    result = []
    for c in comments:
        result.append(
            {
                "id": c.id,
                "content": c.content,
                "flag_reason": c.flag_reason,
                "created_at": c.created_at,
                "user": {
                    "id": c.user.id,
                    "name": c.user.name,
                    "department": c.user.department,
                }
                if c.user
                else None,
                "flagged_by": {
                    "id": c.flagger.id,
                    "name": c.flagger.name,
                    "department": c.flagger.department,
                }
                if c.flagger
                else None,
            }
        )

    return success("Flagged comments fetched", data=result)


# =============================================================
# DELETE COMMENT
# =============================================================
@router.delete("/comments/{comment_id}")
def admin_delete_comment(
    comment_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    comment = db.query(models.Comment).filter(models.Comment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    db.delete(comment)
    db.commit()

    return success("Comment deleted by admin")


# =============================================================
# DELETE SHOUTOUT
# =============================================================
@router.delete("/shoutouts/{shoutout_id}")
def admin_delete_shoutout(
    shoutout_id: int,
    db: Session = Depends(database.get_db),
    admin: models.User = Depends(get_current_admin_user),
):
    shoutout = db.query(models.Shoutout).filter(models.Shoutout.id == shoutout_id).first()
    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    db.delete(shoutout)
    db.commit()

    return success("Shoutout deleted by admin")
