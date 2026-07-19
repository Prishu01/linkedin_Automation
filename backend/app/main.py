from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.home import router as home_router
from app.api.auth import router as auth_router
from app.api.posts import router as posts_router
from app.api.generate import router as generate_router
from app.api.analytics import router as analytics_router
from app.api.admin import router as admin_router
from app.core.config import settings
from app.scheduler.scheduler import start_scheduler, shutdown_scheduler
from app.database.init_db import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    try:
        init_db()
    except Exception as e:
        from app.core.logger import logger
        logger.error(f"Failed to auto-initialize database tables: {e}")
    start_scheduler()
    yield

    # Shutdown
    shutdown_scheduler()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan
)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    settings.frontend_url,
]

# Support custom Vercel domains if FRONTEND_URL is set in env
if settings.frontend_url not in origins:
    origins.append(settings.frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve downloaded banners locally via route to automatically inherit CORS middleware
import os
from fastapi.responses import FileResponse
from fastapi import HTTPException

static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
os.makedirs(static_dir, exist_ok=True)

@app.get("/static/{filename}")
async def serve_static_file(filename: str):
    file_path = os.path.join(static_dir, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_path)




app.include_router(home_router)
app.include_router(auth_router)
app.include_router(posts_router)
app.include_router(generate_router)
app.include_router(analytics_router)
app.include_router(admin_router)


@app.get("/config")
def config():
    return {
        "app_name": settings.app_name,
        "debug": settings.debug
    }