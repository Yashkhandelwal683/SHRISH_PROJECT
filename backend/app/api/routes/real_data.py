"""API access to the real salesdaily.csv forecasting pipeline."""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.realdata.service import (
    get_all_forecasts,
    get_analysis,
    get_dashboard_data,
    get_dataset_info,
    get_forecast,
)
from app.utils.errors import DataError

router = APIRouter(prefix="/real", tags=["Real sales data"])


class ForecastRequest(BaseModel):
    category: str = Field(default="ALL", description="ATC code from the dataset or 'ALL'")
    horizon_days: int = Field(default=7, description="Forecast horizon: 7 or 30 days")


@router.get("/dashboard")
def real_dashboard(refresh: bool = False):
    return get_dashboard_data(refresh=refresh)


@router.get("/dataset")
def real_dataset():
    return get_dataset_info()


@router.get("/analysis")
def real_analysis():
    return get_analysis()


@router.get("/forecasts")
def real_forecasts():
    return get_all_forecasts()


@router.post("/forecast")
def real_forecast(request: ForecastRequest):
    if request.horizon_days not in (7, 30):
        raise DataError("horizon_days must be 7 or 30")
    result = get_forecast(request.category)
    return {
        **result,
        "horizon_days": request.horizon_days,
        "selected_forecast": (
            result["forecast_7"] if request.horizon_days == 7 else result["forecast_30"]
        ),
    }
