"""Descriptive analysis of the real daily sales history."""

from __future__ import annotations

import calendar

import pandas as pd

from app.realdata.dataset import ALL_CATEGORIES, get_categories, get_series


def _round(value: float, digits: int = 2) -> float:
    return round(float(value), digits)


def build_analysis(frame: pd.DataFrame, quality: dict) -> dict:
    categories = get_categories(frame)
    total_series = get_series(frame, ALL_CATEGORIES)
    last_date = frame["date"].iloc[-1]

    last_7 = float(total_series.iloc[-7:].sum())
    previous_7 = float(total_series.iloc[-14:-7].sum())
    last_30 = float(total_series.iloc[-30:].sum())
    previous_30 = float(total_series.iloc[-60:-30].sum())

    category_rows = []
    for category in categories:
        values = get_series(frame, category)
        category_rows.append(
            {
                "category": category,
                "total_units": _round(values.sum(), 1),
                "average_daily": _round(values.mean()),
                "share_pct": (
                    _round(values.sum() / total_series.sum() * 100, 1) if total_series.sum() else None
                ),
                "zero_days": int((values == 0).sum()),
            }
        )
    category_rows.sort(key=lambda row: row["total_units"], reverse=True)

    weekday_means = total_series.groupby(total_series.index.day_of_week).mean()
    month_means = total_series.groupby(total_series.index.month).mean()
    yearly_totals = total_series.groupby(total_series.index.year).sum()
    monthly_totals = total_series.groupby(total_series.index.to_period("M")).sum()

    return {
        "summary": {
            "total_units": _round(total_series.sum(), 1),
            "history_days": int(len(total_series)),
            "average_daily_units": _round(total_series.mean()),
            "date_min": quality["date_min"],
            "date_max": quality["date_max"],
            "last_observation_date": last_date.date().isoformat(),
            "category_count": len(categories),
            "categories": categories,
            "peak_date": total_series.idxmax().date().isoformat(),
            "peak_units": _round(total_series.max(), 1),
            "last_7_units": _round(last_7, 1),
            "previous_7_units": _round(previous_7, 1),
            "change_7_pct": _round((last_7 - previous_7) / previous_7 * 100, 1) if previous_7 else None,
            "last_30_units": _round(last_30, 1),
            "previous_30_units": _round(previous_30, 1),
            "change_30_pct": _round((last_30 - previous_30) / previous_30 * 100, 1) if previous_30 else None,
        },
        "daily_history": [
            {"date": stamp.date().isoformat(), "units": _round(value, 1), **{c: _round(frame[c].iloc[i], 2) for c in categories}}
            for i, (stamp, value) in enumerate(total_series.items())
        ],
        "recent_history": [
            {"date": stamp.date().isoformat(), "units": _round(value, 1)}
            for stamp, value in total_series.iloc[-90:].items()
        ],
        "monthly_totals": [
            {"month": str(period), "units": _round(value, 1)} for period, value in monthly_totals.items()
        ],
        "yearly_totals": [
            {"year": int(year), "units": _round(value, 1)} for year, value in yearly_totals.items()
        ],
        "category_totals": category_rows,
        "weekday_seasonality": [
            {
                "day": calendar.day_name[number],
                "average_units": _round(weekday_means.loc[number]),
            }
            for number in sorted(weekday_means.index)
        ],
        "month_seasonality": [
            {
                "month": int(month),
                "label": calendar.month_abbr[month],
                "average_units": _round(month_means.loc[month]),
            }
            for month in sorted(month_means.index)
        ],
        "data_quality": quality,
    }
