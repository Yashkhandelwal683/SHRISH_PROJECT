"""FastAPI application entry point."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import real_data
from app.realdata.service import get_dataset_info
from app.utils.errors import AppError, NotFoundError

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "dist"
INDEX_FILE = FRONTEND_DIST / "index.html"

app = FastAPI(
    title="MediPlan API",
    description=(
        "Demand forecasting from the salesdaily.csv dataset. All statistics, charts, "
        "validation metrics and predictions are computed from that file. Inventory, "
        "supplier, price, expiry and purchase-order features are not implemented because "
        "the dataset contains no such fields."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(AppError)
async def app_error_handler(_: Request, error: AppError):
    return JSONResponse(
        status_code=error.status_code,
        content={"error": error.message, "detail": error.detail},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, error: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": "Invalid request", "detail": str(error.errors())},
    )


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "dataset": get_dataset_info()}


app.include_router(real_data.router, prefix="/api")


def serve_frontend(full_path: str):
    if full_path == "api" or full_path.startswith("api/"):
        raise NotFoundError("Endpoint not found")

    dist_root = FRONTEND_DIST.resolve()
    candidate = (FRONTEND_DIST / full_path).resolve()
    if full_path and candidate.is_file() and candidate.is_relative_to(dist_root):
        return FileResponse(candidate)

    if INDEX_FILE.is_file():
        return FileResponse(INDEX_FILE)
    raise NotFoundError("Frontend build not found. Run npm run build first.")


if INDEX_FILE.is_file():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
    app.add_api_route(
        "/{full_path:path}",
        serve_frontend,
        methods=["GET"],
        include_in_schema=False,
    )
