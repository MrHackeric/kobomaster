"""
KoboMaster — Application entry point (MVC)
  Models     → backend/models/
  Controllers→ backend/controllers/
  Views      → backend/routers/  (FastAPI routes, thin HTTP layer)
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from routers import audit, fieldsync, desk, kobo

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("KoboMaster starting up.")
    import db
    db.init_db()
    yield
    logger.info("KoboMaster shutting down.")


app = FastAPI(
    title="KoboMaster API",
    description="Unified backend for KoboAudit, FieldSync, and KoboDesk — MVC architecture",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(kobo.router,      prefix="/api/kobo",      tags=["KoboToolbox"])
app.include_router(audit.router,     prefix="/api/audit",     tags=["KoboAudit"])
app.include_router(fieldsync.router, prefix="/api/fieldsync", tags=["FieldSync"])
app.include_router(desk.router,      prefix="/api/desk",      tags=["KoboDesk"])


@app.get("/")
def root():
    return {"service":"KoboMaster","version":"2.0.0","docs":"/docs",
            "architecture":"MVC — Models/Controllers/Views (routers)"}

@app.get("/api/health")
def health():
    import os
    from datetime import datetime
    return {"status":"healthy","mode":"live" if os.getenv("KOBO_TOKEN") else "demo",
            "timestamp":datetime.utcnow().isoformat()+"Z"}
