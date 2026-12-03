"""Past-only features for tree-based forecasting models."""

from __future__ import annotations

from datetime import datetime, timedelta

import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    "lag_1",
    "lag_7",
    "lag_14",
    "lag_28",
    "rolling_7",
    "rolling_14",
    "rolling_28",
    "day_of_week",
    "month",
    "week_of_year",
    "day_of_year_sin",
    "day_of_year_cos",
    "is_weekend",
    "trend",
]


def build_features(series: pd.Series) -> pd.DataFrame:
    frame = pd.DataFrame({"y": series.astype(float).to_numpy()}, index=pd.DatetimeIndex(series.index))
    frame["lag_1"] = frame["y"].shift(1)
    frame["lag_7"] = frame["y"].shift(7)
    frame["lag_14"] = frame["y"].shift(14)
    frame["lag_28"] = frame["y"].shift(28)
    frame["rolling_7"] = frame["y"].shift(1).rolling(7, min_periods=7).mean()
    frame["rolling_14"] = frame["y"].shift(1).rolling(14, min_periods=14).mean()
    frame["rolling_28"] = frame["y"].shift(1).rolling(28, min_periods=28).mean()
    frame["day_of_week"] = frame.index.day_of_week
    frame["month"] = frame.index.month
    frame["week_of_year"] = frame.index.isocalendar().week.astype(int)
    day_of_year = frame.index.day_of_year.to_numpy(dtype=float)
    frame["day_of_year_sin"] = np.sin(2 * np.pi * day_of_year / 365.25)
    frame["day_of_year_cos"] = np.cos(2 * np.pi * day_of_year / 365.25)
    frame["is_weekend"] = (frame["day_of_week"] >= 5).astype(int)
    frame["trend"] = np.arange(len(frame), dtype=float)
    return frame.dropna(subset=FEATURE_COLUMNS + ["y"])


def feature_row(history: list[float], target_date: datetime | pd.Timestamp, trend: int) -> dict:
    values = [float(value) for value in history]
    target = pd.Timestamp(target_date)
    day_of_year = float(target.day_of_year)

    def lag(days: int) -> float:
        return values[-days] if len(values) >= days else (values[-1] if values else 0.0)

    def rolling(window: int) -> float:
        window_values = values[-window:]
        return float(np.mean(window_values)) if window_values else 0.0

    return {
        "lag_1": lag(1),
        "lag_7": lag(7),
        "lag_14": lag(14),
        "lag_28": lag(28),
        "rolling_7": rolling(7),
        "rolling_14": rolling(14),
        "rolling_28": rolling(28),
        "day_of_week": target.day_of_week,
        "month": target.month,
        "week_of_year": int(target.isocalendar().week),
        "day_of_year_sin": float(np.sin(2 * np.pi * day_of_year / 365.25)),
        "day_of_year_cos": float(np.cos(2 * np.pi * day_of_year / 365.25)),
        "is_weekend": 1 if target.day_of_week >= 5 else 0,
        "trend": float(trend),
    }


def future_dates(last_date: pd.Timestamp, horizon: int) -> list[pd.Timestamp]:
    return [pd.Timestamp(last_date) + timedelta(days=offset) for offset in range(1, horizon + 1)]
