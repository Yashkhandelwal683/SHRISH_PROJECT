"""Cached service layer for the real salesdaily.csv dashboard."""

from __future__ import annotations

from functools import lru_cache

from app.realdata.analysis import build_analysis
from app.realdata.dataset import ALL_CATEGORIES, dataset_path, get_categories, get_series, load_sales_daily
from app.realdata.forecast import forecast_category
from app.utils.errors import DataError


@lru_cache(maxsize=4)
def _build_analysis(source: str, modified_at: float) -> dict:
    frame, quality = load_sales_daily(source)
    return {
        "dataset": {
            "source_file": quality["source_file"],
            "source_path": quality["source_path"],
            "date_min": quality["date_min"],
            "date_max": quality["date_max"],
            "days": quality["days"],
            "granularity": quality["granularity"],
            "categories": quality["category_columns"],
            "columns": quality["columns"],
            "units": "sales quantity in dataset units (no currency information)",
        },
        "analysis": build_analysis(frame, quality),
    }


@lru_cache(maxsize=64)
def _build_forecast(source: str, modified_at: float, category: str) -> dict:
    frame, quality = load_sales_daily(source)
    known = [ALL_CATEGORIES] + quality["category_columns"]
    if category not in known:
        raise DataError(
            f"Unknown sales category: {category}",
            detail="Use 'ALL' or one of: " + ", ".join(known),
        )
    return forecast_category(get_series(frame, category), category)


def _source_state() -> tuple[str, float]:
    source = dataset_path()
    if not source.is_file():
        raise DataError(
            "salesdaily.csv was not found in the project root",
            detail=f"Expected file: {source}",
        )
    return str(source), source.stat().st_mtime


def get_dataset_info() -> dict:
    return _build_analysis(*_source_state())["dataset"]


def get_analysis() -> dict:
    return _build_analysis(*_source_state())["analysis"]


def get_forecast(category: str) -> dict:
    return _build_forecast(*_source_state(), category)


def get_dashboard_data(refresh: bool = False) -> dict:
    if refresh:
        _build_analysis.cache_clear()
        _build_forecast.cache_clear()
    source, modified_at = _source_state()
    data = _build_analysis(source, modified_at)
    return {
        **data,
        "forecasts": {ALL_CATEGORIES: get_forecast(ALL_CATEGORIES)},
    }


def get_all_forecasts() -> dict:
    source, modified_at = _source_state()
    categories = [ALL_CATEGORIES] + _build_analysis(source, modified_at)["dataset"]["categories"]
    return {category: get_forecast(category) for category in categories}


def get_real_data(refresh: bool = False) -> dict:
    return get_dashboard_data(refresh=refresh)
