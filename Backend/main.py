# Backend/main.py
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import models
from .database import engine
from .routers import auth, shoutouts, comments, reactions, reports, admin

# --------------------------------------
# CREATE DATABASE TABLES
# --------------------------------------
models.Base.metadata.create_all(bind=engine)

# --------------------------------------
# INIT APP
# --------------------------------------
app = FastAPI(
    title="BragBoard API",
    version="1.0.0",
)

# --------------------------------------
# CORS
# --------------------------------------
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------
# GLOBAL EXCEPTION HANDLER
# --------------------------------------
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal Server Error",
            "error": str(exc),
        },
    )

# --------------------------------------
# ROUTERS
# --------------------------------------
app.include_router(auth.router)
app.include_router(shoutouts.router)
app.include_router(comments.router)
app.include_router(reactions.router)
app.include_router(reports.router)
app.include_router(admin.router)

# --------------------------------------
# ROOT
# --------------------------------------
@app.get("/")
def read_root():
    return {
        "message": "BragBoard Backend is running ✅",
        "routes": {
            "Reports": [
                "POST /reports/{id}",
                "GET /admin/reports",
                "DELETE /admin/reports/{id}",
            ],
        },
    }
