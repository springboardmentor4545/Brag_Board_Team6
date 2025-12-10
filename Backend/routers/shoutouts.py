from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from typing import List, Dict

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/shoutouts", tags=["Shoutouts"])


# ----------------------------------
# Helper for structured responses
# ----------------------------------
def success(message: str, data=None):
    return {"status": "success", "message": message, "data": data}


# ============================================================
# CREATE SHOUTOUT
# ============================================================
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_shoutout(
    shoutout: schemas.ShoutoutCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    message = shoutout.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # Validate recipients
    if shoutout.recipient_ids:
        recipients = (
            db.query(models.User)
            .filter(models.User.id.in_(shoutout.recipient_ids))
            .all()
        )
        if len(recipients) != len(shoutout.recipient_ids):
            raise HTTPException(
                status_code=400,
                detail="One or more recipient IDs are invalid",
            )

    new_shoutout = models.Shoutout(
        sender_id=current_user.id,
        message=message,
    )
    db.add(new_shoutout)
    db.flush()

    # ADD RECIPIENTS
    for rid in shoutout.recipient_ids:
        db.add(
            models.ShoutoutRecipient(
                shoutout_id=new_shoutout.id,
                recipient_id=rid,
            )
        )

    db.commit()
    db.refresh(new_shoutout)

    return success(
        "Shoutout created successfully",
        data={"id": new_shoutout.id},
    )


# ============================================================
# BUILD REACTION DATA (for LinkedIn-style popup)
# ============================================================
def build_reaction_data(db: Session, shoutout_id: int, current_user_id: int):
    """
    Returns:
    - reactions = {like: count, clap: count, star: count}
    - my_reactions = ["like"]
    - reaction_users = {like:[{id,name}], clap:[...], star:[...]}
    """
    # Fetch all reactions for this shoutout
    reaction_rows = (
        db.query(models.Reaction)
        .filter(models.Reaction.shoutout_id == shoutout_id)
        .all()
    )

    # Counters
    reactions = {"like": 0, "clap": 0, "star": 0}
    my_reactions = []
    reaction_users = {"like": [], "clap": [], "star": []}

    for r in reaction_rows:
        reactions[r.type] += 1

        # Track logged-in user's reaction
        if r.user_id == current_user_id:
            my_reactions.append(r.type)

        # Add user details
        reaction_users[r.type].append(
            {
                "id": r.user.id,
                "name": r.user.name,
                "department": r.user.department,
            }
        )

    return reactions, my_reactions, reaction_users


# ============================================================
# GET ALL SHOUTOUTS  (UPDATED for reactions)
# ============================================================
@router.get("/", response_model=List[schemas.ShoutoutResponseFull])
def get_all_shoutouts(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    shoutouts = (
        db.query(models.Shoutout)
        .options(
            joinedload(models.Shoutout.sender),
            joinedload(models.Shoutout.recipients).joinedload(
                models.ShoutoutRecipient.recipient
            ),
        )
        .order_by(models.Shoutout.created_at.desc())
        .all()
    )

    # Comment counts
    comment_counts_raw = (
        db.query(
            models.Comment.shoutout_id,
            func.count(models.Comment.id).label("cnt"),
        )
        .group_by(models.Comment.shoutout_id)
        .all()
    )
    comment_counts = {sid: cnt for sid, cnt in comment_counts_raw}

    result = []

    for s in shoutouts:
        # build reaction data
        reactions, my_reactions, reaction_users = build_reaction_data(
            db, s.id, current_user.id
        )

        result.append(
            schemas.ShoutoutResponseFull(
                id=s.id,
                message=s.message,
                sender=s.sender,
                created_at=s.created_at,
                recipients=[
                    schemas.RecipientOut(
                        id=r.recipient.id,
                        name=r.recipient.name,
                        department=r.recipient.department,
                    )
                    for r in s.recipients
                ],
                comments_count=comment_counts.get(s.id, 0),
                reactions=reactions,
                my_reactions=my_reactions,
                reaction_users=reaction_users,
            )
        )

    return result


# ============================================================
# GET SINGLE SHOUTOUT  (UPDATED WITH reactions)
# ============================================================
@router.get("/{shoutout_id}", response_model=schemas.ShoutoutResponseFull)
def get_shoutout(
    shoutout_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    s = (
        db.query(models.Shoutout)
        .options(
            joinedload(models.Shoutout.sender),
            joinedload(models.Shoutout.recipients).joinedload(
                models.ShoutoutRecipient.recipient
            ),
        )
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )

    if not s:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    comment_count = (
        db.query(func.count(models.Comment.id))
        .filter(models.Comment.shoutout_id == shoutout_id)
        .scalar()
    )

    reactions, my_reactions, reaction_users = build_reaction_data(
        db, shoutout_id, current_user.id
    )

    return schemas.ShoutoutResponseFull(
        id=s.id,
        message=s.message,
        sender=s.sender,
        created_at=s.created_at,
        recipients=[
            schemas.RecipientOut(
                id=r.recipient.id,
                name=r.recipient.name,
                department=r.recipient.department,
            )
            for r in s.recipients
        ],
        comments_count=comment_count or 0,
        reactions=reactions,
        my_reactions=my_reactions,
        reaction_users=reaction_users,
    )


# ============================================================
# DELETE SHOUTOUT
# ============================================================
@router.delete("/{shoutout_id}")
def delete_shoutout(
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

    # Only admin or sender can delete
    if (
        current_user.role != models.UserRole.admin
        and shoutout.sender_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="Not authorized to delete this shoutout",
        )

    db.delete(shoutout)
    db.commit()

    return success("Shoutout deleted successfully")
