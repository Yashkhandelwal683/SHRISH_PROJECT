"""Load and clean the real daily pharmacy sales dataset."""

from __future__ import annotations

from pathlib import Path

import pandas as pd

from app.utils.errors import DataError

PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATASET_PATH = PROJECT_ROOT / "salesdaily.csv"
DATE_COLUMN = "datum"
METADATA_COLUMNS = [DATE_COLUMN, "Year", "Month", "Hour", "Weekday Name"]
DATE_FORMAT = "%m/%d/%Y"

ALL_CATEGORIES = "ALL"


def dataset_path(path: str | Path | None = None) -> Path:
    return Path(path) if path else DATASET_PATH


def load_sales_daily(path: str | Path | None = None) -> tuple[pd.DataFrame, dict]:
    source = dataset_path(path)
    if not source.is_file():
        raise DataError(
            "salesdaily.csv was not found in the project root",
            detail=f"Expected file: {source}",
        )

    try:
        raw = pd.read_csv(source)
    except Exception as error:
        raise DataError("Unable to read salesdaily.csv", detail=str(error)) from error

    if raw.empty:
        raise DataError("salesdaily.csv contains no rows")

    columns = [str(column) for column in raw.columns]
    if DATE_COLUMN not in columns:
        raise DataError(
            "salesdaily.csv is missing the required 'datum' column",
            detail=f"Columns found: {', '.join(columns)}",
        )

    categories = [column for column in columns if column not in METADATA_COLUMNS]
    if not categories:
        raise DataError(
            "No sales category columns were found in salesdaily.csv",
            detail=f"Columns found: {', '.join(columns)}",
        )

    missing_values = {column: int(raw[column].isna().sum()) for column in columns}
    duplicate_rows = int(raw.duplicated().sum())

    clean = raw.copy()
    clean["date"] = pd.to_datetime(clean[DATE_COLUMN], format=DATE_FORMAT, errors="coerce")
    unparsed_dates = clean["date"].isna()
    if unparsed_dates.any():
        clean.loc[unparsed_dates, "date"] = pd.to_datetime(
            clean.loc[unparsed_dates, DATE_COLUMN], errors="coerce"
        )

    invalid_dates = int(clean["date"].isna().sum())
    for category in categories:
        clean[category] = pd.to_numeric(clean[category], errors="coerce")

    invalid_numbers = int(clean[categories].isna().any(axis=1).sum())
    negative_rows = int((clean[categories] < 0).any(axis=1).sum())

    clean = clean.dropna(subset=["date"] + categories)
    clean = clean[~(clean[categories] < 0).any(axis=1)]
    clean = clean.drop_duplicates()
    duplicate_dates = int(clean.duplicated(subset=["date"]).sum())
    if duplicate_dates:
        clean = clean.groupby("date", as_index=False)[categories].sum()

    clean = clean.sort_values("date").reset_index(drop=True)
    full_range = pd.date_range(clean["date"].min(), clean["date"].max(), freq="D")
    missing_days = int(len(full_range) - clean["date"].nunique())
    if missing_days:
        clean = (
            clean.set_index("date")[categories]
            .reindex(full_range, fill_value=0.0)
            .rename_axis("date")
            .reset_index()
        )

    if clean.empty:
        raise DataError("No valid sales rows remain after cleaning salesdaily.csv")

    for column in ("Year", "Month", "Hour"):
        if column in clean.columns:
            clean[column] = pd.to_numeric(clean[column], errors="coerce")

    consistent_year = consistent_month = consistent_weekday = None
    if "Year" in clean.columns:
        consistent_year = bool((clean["Year"] == clean["date"].dt.year).all())
    if "Month" in clean.columns:
        consistent_month = bool((clean["Month"] == clean["date"].dt.month).all())
    if "Weekday Name" in clean.columns:
        consistent_weekday = bool(
            (clean["Weekday Name"].astype(str) == clean["date"].dt.day_name()).all()
        )

    quality = {
        "source_file": source.name,
        "source_path": str(source),
        "columns": columns,
        "category_columns": categories,
        "rows_in_file": int(len(raw)),
        "rows_after_cleaning": int(len(clean)),
        "rows_removed": int(len(raw) - len(clean)),
        "missing_values": missing_values,
        "duplicate_rows": duplicate_rows,
        "duplicate_dates": duplicate_dates,
        "invalid_dates": invalid_dates,
        "invalid_numbers": invalid_numbers,
        "negative_rows": negative_rows,
        "missing_calendar_days": missing_days,
        "date_format": DATE_FORMAT,
        "date_min": clean["date"].min().date().isoformat(),
        "date_max": clean["date"].max().date().isoformat(),
        "days": int(len(clean)),
        "granularity": "one row per calendar day",
        "derived_columns_consistent": {
            "Year": consistent_year,
            "Month": consistent_month,
            "Weekday Name": consistent_weekday,
        },
        "cleaning_actions": [
            "Dates parsed as month/day/year and checked against Year, Month and Weekday Name.",
            "Numeric category values coerced; invalid, negative and duplicate rows removed.",
            "Repeated dates summed; missing calendar days (if any) filled with zero and recorded.",
        ],
    }
    return clean, quality


def get_categories(frame: pd.DataFrame) -> list[str]:
    return [
        column
        for column in frame.columns
        if column not in METADATA_COLUMNS and column != "date"
    ]


def get_series(frame: pd.DataFrame, category: str) -> pd.Series:
    categories = get_categories(frame)
    if category == ALL_CATEGORIES:
        values = frame[categories].astype(float).sum(axis=1)
    elif category in categories:
        values = frame[category].astype(float)
    else:
        raise DataError(
            f"Unknown sales category: {category}",
            detail="Use 'ALL' or one of: " + ", ".join(categories),
        )
    return values.set_axis(pd.DatetimeIndex(frame["date"]), axis=0).astype(float)
