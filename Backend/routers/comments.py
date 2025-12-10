# routers/comments.py
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, constr

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/comments", tags=["Comments"])


def success(message: str, data=None):
    return {"status": "success", "message": message, "data": data}


class FlagCommentRequest(BaseModel):
    reason: constr(min_length=1, max_length=300)


# -----------------------------------
#        ADD COMMENT
# -----------------------------------
@router.post(
    "/{shoutout_id}",
    status_code=status.HTTP_201_CREATED,
    response_model=schemas.CommentResponse,
)
def add_comment(
    shoutout_id: int,
    comment_in: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    shoutout = (
        db.query(models.Shoutout)
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )
    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    content = comment_in.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Comment cannot be empty")

    new_comment = models.Comment(
        shoutout_id=shoutout_id,
        user_id=current_user.id,
        content=content,
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)

    return new_comment


# -----------------------------------
#   GET COMMENTS FOR A SHOUTOUT
# -----------------------------------
@router.get(
    "/{shoutout_id}",
    response_model=List[schemas.CommentResponse],
)
def get_comments_for_shoutout(
    shoutout_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    shoutout = (
        db.query(models.Shoutout)
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )
    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    comments = (
        db.query(models.Comment)
        .filter(models.Comment.shoutout_id == shoutout_id)
        .order_by(models.Comment.created_at.asc())
        .all()
    )

    return comments


# -----------------------------------
#        DELETE COMMENT
# -----------------------------------
@router.delete("/{comment_id}")
def delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    comment = (
        db.query(models.Comment)
        .filter(models.Comment.id == comment_id)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    if (
        current_user.role != models.UserRole.admin
        and comment.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to delete this comment",
        )

    db.delete(comment)
    db.commit()

    return success("Comment deleted successfully")


# -----------------------------------
#        FLAG COMMENT
# -----------------------------------
@router.post("/{comment_id}/flag")
def flag_comment(
    comment_id: int,
    payload: FlagCommentRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    comment = (
        db.query(models.Comment)
        .filter(models.Comment.id == comment_id)
        .first()
    )
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    reason = payload.reason.strip()
    if not reason:
        raise HTTPException(status_code=400, detail="Reason is required")

    comment.flag_reason = reason
    comment.is_flagged = True
    comment.flagged_by = current_user.id
    comment.flagged_at = datetime.utcnow()

    db.commit()

    return success("Comment flagged successfully")
