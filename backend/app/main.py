from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import HTTPException
from fastapi.responses import FileResponse

from .database import Base, engine
from .migrations import run_migrations
from .routes_cgi import router as cgi_router
from .routes_excel import router as excel_router
from .routes_records import router as records_router
from .routes_dashboard import router as dashboard_router
from .routes_audit import router as audit_router
from .routes_integration import router as integration_router
from .routes_lists import router as lists_router
from .routes_import import router as import_router
from .seed import seed_data
from .database import SessionLocal


PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIR = PROJECT_ROOT / "frontend"

APP_NAME = "物业资产与维运管理系统"

app = FastAPI(title=APP_NAME, version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://pm.cloud.vbell.com.tw",
        "http://pm.cloud.vbell.com.tw",
        "http://127.0.0.1:4200",
        "http://localhost:4200",
        "http://127.0.0.1:8010",
        "http://localhost:8010",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(cgi_router)
app.include_router(excel_router)
app.include_router(records_router)
app.include_router(dashboard_router)
app.include_router(audit_router)
app.include_router(integration_router)
app.include_router(lists_router)
app.include_router(import_router)

CACHE_HEADERS = {"Cache-Control": "no-store, max-age=0"}


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    run_migrations(engine)
    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()


@app.get("/")
def frontend():
    index = FRONTEND_DIR / "index.html"
    if index.exists():
        return FileResponse(index, headers=CACHE_HEADERS)
    return {"name": APP_NAME, "version": "1.0.0"}


@app.get("/assets/{asset_path:path}")
def frontend_asset(asset_path: str):
    asset = (FRONTEND_DIR / asset_path).resolve()
    frontend_root = FRONTEND_DIR.resolve()
    if not asset.is_file() or frontend_root not in asset.parents:
        raise HTTPException(status_code=404, detail="asset not found")
    return FileResponse(asset, headers=CACHE_HEADERS)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/{path:path}")
def frontend_fallback(path: str):
    if path.startswith(("api/", "assets/")) or path.endswith(".cgi"):
        raise HTTPException(status_code=404, detail="Not Found")
    index = FRONTEND_DIR / "index.html"
    if index.exists():
        return FileResponse(index, headers=CACHE_HEADERS)
    raise HTTPException(status_code=404, detail="Not Found")
