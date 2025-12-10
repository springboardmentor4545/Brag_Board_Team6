# Backend/routers/reactions.py

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/reactions", tags=["Reactions"])


def success(message: str, data=None):
    return {"status": "success", "message": message, "data": data}


# ================================================================
# ADD / UPDATE REACTION (Like LinkedIn → one reaction per user)
# ================================================================
@router.post("/{shoutout_id}", status_code=status.HTTP_201_CREATED)
def add_or_update_reaction(
    shoutout_id: int,
    reaction: schemas.ReactionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    # Ensure shoutout exists
    shoutout = (
        db.query(models.Shoutout)
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )
    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    # Ensure single reaction per user per shoutout
    existing = (
        db.query(models.Reaction)
        .filter(
            models.Reaction.shoutout_id == shoutout_id,
            models.Reaction.user_id == current_user.id,
        )
        .first()
    )

    if existing:
        # Update reaction ONLY if type changed
        existing.type = reaction.type
    else:
        new_reaction = models.Reaction(
            shoutout_id=shoutout_id,
            user_id=current_user.id,
            type=reaction.type,
        )
        db.add(new_reaction)

    db.commit()

    return success(
        f"Reaction set to '{reaction.type}'",
        data={
            "shoutout_id": shoutout_id,
            "user_id": current_user.id,
            "type": reaction.type,
        },
    )


# ================================================================
# NEW → GET USERS WHO REACTED (LinkedIn-style popup)
# ================================================================
@router.get("/shoutout/{shoutout_id}")
def get_reaction_users(
    shoutout_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    # Ensure shoutout exists
    shoutout = (
        db.query(models.Shoutout)
        .filter(models.Shoutout.id == shoutout_id)
        .first()
    )
    if not shoutout:
        raise HTTPException(status_code=404, detail="Shoutout not found")

    # Fetch all reactions for the shoutout
    reactions = (
        db.query(models.Reaction)
        .filter(models.Reaction.shoutout_id == shoutout_id)
        .all()
    )

    result = {
        "like": [],
        "clap": [],
        "star": [],
    }

    # Group by reaction type
    for r in reactions:
        user = r.user
        result[r.type].append(
            {
                "id": user.id,
                "name": user.name,
                "department": user.department,
            }
        )

    return success("Reaction users fetched", data=result)
