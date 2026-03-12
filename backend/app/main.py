from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.models import Completion, Config, InviteCode, Player, Score  # noqa: F401
from app.routers import admin, auth, progress, scores


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    # Auto-seed on first startup if configured
    if settings.auto_seed:
        from app.database import async_session
        from app.seed import seed_initial_data

        async with async_session() as db:
            await seed_initial_data(db)
    yield


# Disable OpenAPI docs in production
docs_kwargs: dict = {}
if not settings.debug:
    docs_kwargs = {"docs_url": None, "redoc_url": None, "openapi_url": None}

app = FastAPI(
    title="Star Wars Cantina Arcade",
    version="0.1.0",
    lifespan=lifespan,
    **docs_kwargs,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(scores.router, prefix="/api/scores", tags=["scores"])
app.include_router(progress.router, prefix="/api/progress", tags=["progress"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok"}
