"""Chronological validation and forecasts for one real sales series."""

from __future__ import annotations

import numpy as np
import pandas as pd

from app.realdata.features import future_dates
from app.realdata.models import MODEL_SLUGS, build_models, xgboost_status
from app.utils.errors import DataError

TEST_DAYS = 30
FORECAST_HORIZONS = (7, 30)


def _metrics(actual: list[float], predicted: list[float]) -> dict:
    if not actual or len(actual) != len(predicted):
        raise ValueError("Actual and predicted values must have the same non-zero length")
    actual_array = np.asarray(actual, dtype=float)
    predicted_array = np.asarray(predicted, dtype=float)
    errors = actual_array - predicted_array
    nonzero = actual_array != 0
    return {
        "MAE": round(float(np.mean(np.abs(errors))), 2),
        "RMSE": round(float(np.sqrt(np.mean(errors**2))), 2),
        "MAPE": (
            round(float(np.mean(np.abs(errors[nonzero] / actual_array[nonzero])) * 100), 2)
            if nonzero.any()
            else None
        ),
    }


def _fit_models(train: pd.Series) -> tuple[dict, dict]:
    fitted, failures = {}, {}
    for model in build_models():
        try:
            fitted[model.name] = model.fit(train)
        except Exception as error:
            failures[model.name] = f"{type(error).__name__}: {error}"
    return fitted, failures


def _predict_all(
    fitted: dict, history: list[float], date: pd.Timestamp, trend: int
) -> tuple[dict[str, float], dict[str, str]]:
    predictions, failures = {}, {}
    for name, model in fitted.items():
        try:
            value = float(model.predict(history, date, trend))
            if not np.isfinite(value):
                raise ValueError("model returned a non-finite value")
            predictions[name] = max(0.0, value)
        except Exception as error:
            failures[name] = f"{type(error).__name__}: {error}"
    return predictions, failures


def forecast_category(series: pd.Series, category: str) -> dict:
    series = series.astype(float)
    train = series.iloc[:-TEST_DAYS]
    test = series.iloc[-TEST_DAYS:]
    if len(train) < 60 or len(test) < 7:
        raise DataError("At least 67 daily observations are needed for validation and forecasting")

    fitted, training_failures = _fit_models(train)
    if not fitted:
        raise DataError("No forecasting model could be trained on this series")

    history = [float(value) for value in train.to_numpy()]
    validation_rows = []
    prediction_failures = {name: {"count": 0, "last": ""} for name in fitted}

    for offset, (date, actual) in enumerate(test.items()):
        trend = len(train) + offset
        predictions, failures = _predict_all(fitted, history, date, trend)
        for name, reason in failures.items():
            prediction_failures[name]["count"] += 1
            prediction_failures[name]["last"] = reason
        if not predictions:
            raise DataError(f"All forecasting models failed on {date.date().isoformat()}")

        row = {"date": date.date().isoformat(), "actual": round(float(actual), 2)}
        for name in fitted:
            value = predictions.get(name)
            if value is not None:
                row[MODEL_SLUGS[name]] = round(value, 2)
        validation_rows.append(row)
        history.append(float(np.mean(list(predictions.values()))))

    displayed_actuals = [row["actual"] for row in validation_rows]
    metrics = {}
    for name in fitted:
        slug = MODEL_SLUGS[name]
        displayed_predictions = [row.get(slug) for row in validation_rows]
        if any(value is None for value in displayed_predictions):
            continue
        metrics[name] = _metrics(displayed_actuals, displayed_predictions)
    if not metrics:
        raise DataError("No model produced a complete set of validation predictions")

    best_model = min(metrics, key=lambda name: (metrics[name]["RMSE"], metrics[name]["MAE"]))
    best_slug = MODEL_SLUGS[best_model]
    complete_slugs = {MODEL_SLUGS[name] for name in metrics}
    for row in validation_rows:
        for slug in list(row):
            if slug in MODEL_SLUGS.values() and slug not in complete_slugs:
                del row[slug]
        row["predicted"] = row[best_slug]

    final_model = next((model for model in build_models() if model.name == best_model), None)
    if final_model is None:
        raise DataError(f"Selected model {best_model} is not available for the final fit")
    try:
        final_model = final_model.fit(series)
    except Exception as error:
        raise DataError(f"Selected model {best_model} could not be fitted on the full series") from error

    final_history = [float(value) for value in series.to_numpy()]
    last_date = pd.Timestamp(series.index[-1])
    forecast_rows = []
    for offset, date in enumerate(future_dates(last_date, max(FORECAST_HORIZONS))):
        trend = len(series) + offset
        predictions, failures = _predict_all({final_model.name: final_model}, final_history, date, trend)
        if final_model.name in failures:
            raise DataError(
                f"Selected model {final_model.name} failed on {date.date().isoformat()}: "
                f"{failures[final_model.name]}"
            )
        value = predictions[final_model.name]
        forecast_rows.append(
            {
                "date": date.date().isoformat(),
                "day_name": date.day_name(),
                "predicted": round(value, 2),
            }
        )
        final_history.append(value)

    forecast_7 = forecast_rows[:7]
    forecast_30 = forecast_rows[:30]
    total_7 = sum(row["predicted"] for row in forecast_7)
    total_30 = sum(row["predicted"] for row in forecast_30)
    previous_7 = float(series.iloc[-7:].sum())
    previous_30 = float(series.iloc[-30:].sum())
    peak = max(forecast_7, key=lambda row: row["predicted"])

    unavailable = dict(training_failures)
    for name, failure in prediction_failures.items():
        if failure["count"]:
            unavailable[name] = (
                f"Prediction failed on {failure['count']} of {len(test)} holdout days: {failure['last']}"
            )

    comparison = [
        {
            "model": name,
            "slug": MODEL_SLUGS[name],
            "MAE": values["MAE"],
            "RMSE": values["RMSE"],
            "MAPE": values["MAPE"],
            "selected": name == best_model,
        }
        for name, values in sorted(metrics.items(), key=lambda item: (item[1]["RMSE"], item[1]["MAE"]))
    ]

    _, _, xgb_note = xgboost_status()
    notes = [
        xgb_note,
        "Predictions below zero are clipped to zero because the dataset records non-negative quantities.",
        "MAPE excludes days with zero actual sales.",
        "Validation uses the last 30 days, held out chronologically; no random shuffling or future actuals are used.",
    ]

    return {
        "category": category,
        "best_model": best_model,
        "best_model_slug": best_slug,
        "selection_reason": (
            f"{best_model} had the lowest holdout RMSE ({metrics[best_model]['RMSE']:.2f}) "
            f"across {len(metrics)} models with complete validation predictions."
        ),
        "metrics": metrics,
        "model_comparison": comparison,
        "unavailable_models": unavailable,
        "notes": notes,
        "validation": {
            "train_days": int(len(train)),
            "test_days": int(len(test)),
            "test_start": test.index[0].date().isoformat(),
            "test_end": test.index[-1].date().isoformat(),
            "method": "chronological split with recursive one-day-ahead model predictions",
        },
        "validation_rows": validation_rows,
        "forecast_7": forecast_7,
        "forecast_30": forecast_30,
        "history": [
            {"date": date.date().isoformat(), "actual": round(float(value), 2)}
            for date, value in series.iloc[-90:].items()
        ],
        "summary": {
            "total_7": round(total_7, 1),
            "total_30": round(total_30, 1),
            "average_daily_7": round(total_7 / 7, 2),
            "average_daily_30": round(total_30 / 30, 2),
            "peak_7_date": peak["date"],
            "peak_7_units": peak["predicted"],
            "previous_7_units": round(previous_7, 1),
            "previous_30_units": round(previous_30, 1),
            "change_7_pct": round((total_7 - previous_7) / previous_7 * 100, 1) if previous_7 else None,
            "change_30_pct": round((total_30 - previous_30) / previous_30 * 100, 1) if previous_30 else None,
        },
    }
