import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd

BACKEND_ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_ROOT.parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app
from app.realdata.analysis import build_analysis
from app.realdata.dataset import DATASET_PATH, METADATA_COLUMNS, get_categories, get_series, load_sales_daily
from app.realdata.forecast import forecast_category


class DatasetTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.frame, cls.quality = load_sales_daily()

    def test_categories_come_only_from_dataset_columns(self):
        raw = pd.read_csv(DATASET_PATH)
        expected = [column for column in raw.columns if column not in METADATA_COLUMNS]
        self.assertEqual(sorted(self.quality["category_columns"]), sorted(expected))
        self.assertEqual(sorted(get_categories(self.frame)), sorted(expected))

    def test_cleaned_rows_are_real_daily_observations(self):
        categories = get_categories(self.frame)
        self.assertGreater(len(self.frame), 0)
        self.assertEqual(self.frame["date"].isna().sum(), 0)
        self.assertTrue(self.frame["date"].is_unique)
        self.assertFalse(self.frame[categories].isna().any().any())
        self.assertFalse((self.frame[categories] < 0).any().any())

    def test_analysis_totals_match_source_values(self):
        analysis = build_analysis(self.frame, self.quality)
        categories = get_categories(self.frame)
        expected = round(float(self.frame[categories].sum(axis=1).sum()), 1)
        self.assertEqual(analysis["summary"]["total_units"], expected)
        self.assertEqual(
            sorted(item["category"] for item in analysis["category_totals"]),
            sorted(categories),
        )

    def test_seasonality_only_uses_periods_present_in_dataset(self):
        analysis = build_analysis(self.frame, self.quality)
        weekdays = sorted({day_name for day_name in self.frame["date"].dt.day_name()})
        months = sorted({int(month) for month in self.frame["date"].dt.month})
        self.assertEqual(
            sorted(item["day"] for item in analysis["weekday_seasonality"]),
            sorted(weekdays),
        )
        self.assertEqual(
            [item["month"] for item in analysis["month_seasonality"]],
            months,
        )


class ForecastTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.frame, _ = load_sales_daily()
        cls.result = forecast_category(get_series(cls.frame, "N05C"), "N05C")

    def test_evaluation_rows_contain_real_model_predictions(self):
        rows = self.result["validation_rows"]
        slug = self.result["best_model_slug"]
        self.assertEqual(len(rows), self.result["validation"]["test_days"])
        self.assertTrue(all(slug in row for row in rows))
        self.assertTrue(all(row["predicted"] == row[slug] for row in rows))
        self.assertTrue(all(row["actual"] >= 0 and row["predicted"] >= 0 for row in rows))

    def test_reported_metrics_match_validation_rows(self):
        rows = self.result["validation_rows"]
        actual = np.asarray([row["actual"] for row in rows], dtype=float)
        predicted = np.asarray([row["predicted"] for row in rows], dtype=float)
        errors = actual - predicted
        nonzero = actual != 0
        expected = {
            "MAE": round(float(np.mean(np.abs(errors))), 2),
            "RMSE": round(float(np.sqrt(np.mean(errors**2))), 2),
            "MAPE": round(float(np.mean(np.abs(errors[nonzero] / actual[nonzero])) * 100), 2),
        }
        metrics = self.result["metrics"][self.result["best_model"]]
        for key, value in expected.items():
            self.assertAlmostEqual(metrics[key], value, places=2)

    def test_unavailable_models_are_not_ranked(self):
        compared = {item["model"] for item in self.result["model_comparison"]}
        self.assertFalse(compared & set(self.result["unavailable_models"]))

    def test_forecast_starts_after_last_observation(self):
        last_observation = self.frame["date"].max()
        first_forecast = pd.Timestamp(self.result["forecast_7"][0]["date"])
        self.assertEqual(first_forecast, last_observation + pd.Timedelta(days=1))


class ApiSurfaceTests(unittest.TestCase):
    def test_only_dataset_backed_routes_are_registered(self):
        paths = set(app.openapi()["paths"])
        for path in (
            "/api/real/dashboard",
            "/api/real/dataset",
            "/api/real/analysis",
            "/api/real/forecasts",
            "/api/real/forecast",
            "/health",
        ):
            self.assertIn(path, paths)
        for path in (
            "/api/dashboard",
            "/api/medicines",
            "/api/inventory",
            "/api/expiry/alerts",
            "/api/settings",
            "/api/upload/validate",
        ):
            self.assertNotIn(path, paths)

    def test_fake_data_sources_are_absent(self):
        for relative_path in (
            "backend/app/data",
            "backend/app/services",
            "backend/app/forecasting",
            "backend/app/inventory",
            "backend/app/models",
            "backend/app/schemas",
            "backend/scripts",
        ):
            self.assertFalse((PROJECT_ROOT / relative_path).exists(), relative_path)


if __name__ == "__main__":
    unittest.main()
