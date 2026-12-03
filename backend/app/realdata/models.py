"""Forecasting models trained on the real daily sales series."""

from __future__ import annotations

import warnings
from functools import lru_cache
from typing import Sequence

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor

from app.realdata.features import FEATURE_COLUMNS, build_features, feature_row

MOVING_AVERAGE_NAME = "Moving Average (7-day)"
ARIMA_NAME = "ARIMA (1,1,1)"
RANDOM_FOREST_NAME = "Random Forest"
XGBOOST_NAME = "XGBoost"
GRADIENT_BOOSTING_NAME = "Gradient Boosting"

MODEL_SLUGS = {
    MOVING_AVERAGE_NAME: "moving_average",
    ARIMA_NAME: "arima",
    RANDOM_FOREST_NAME: "random_forest",
    XGBOOST_NAME: "xgboost",
    GRADIENT_BOOSTING_NAME: "gradient_boosting",
}


@lru_cache(maxsize=1)
def xgboost_status() -> tuple[bool, str, str]:
    try:
        import xgboost
    except Exception as error:
        return False, GRADIENT_BOOSTING_NAME, (
            f"XGBoost could not be loaded ({type(error).__name__}); "
            "scikit-learn Gradient Boosting was used instead."
        )
    return True, XGBOOST_NAME, f"XGBoost {xgboost.__version__} is available."


class MovingAverageModel:
    name = MOVING_AVERAGE_NAME

    def fit(self, train: pd.Series) -> "MovingAverageModel":
        return self

    def predict(self, history: Sequence[float], target_date: pd.Timestamp, trend: int) -> float:
        return float(np.mean(list(history)[-7:])) if len(history) else 0.0


class ArimaModel:
    name = ARIMA_NAME

    def fit(self, train: pd.Series) -> "ArimaModel":
        from statsmodels.tsa.arima.model import ARIMA

        values = [float(value) for value in train.to_numpy()]
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            self.result = ARIMA(values, order=(1, 1, 1), trend="n").fit()
        return self

    def predict(self, history: Sequence[float], target_date: pd.Timestamp, trend: int) -> float:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            value = float(self.result.forecast(1)[0])
            self.result = self.result.append([value])
        return value


class TreeModel:
    def __init__(self, estimator, name: str) -> None:
        self.estimator = estimator
        self.name = name

    def fit(self, train: pd.Series) -> "TreeModel":
        features = build_features(train)
        self.estimator.fit(features[FEATURE_COLUMNS], features["y"].to_numpy(dtype=float))
        return self

    def predict(self, history: Sequence[float], target_date: pd.Timestamp, trend: int) -> float:
        row = feature_row(list(history), target_date, trend)
        values = pd.DataFrame([[row[column] for column in FEATURE_COLUMNS]], columns=FEATURE_COLUMNS)
        return float(self.estimator.predict(values)[0])


def build_models() -> list:
    models = [MovingAverageModel(), ArimaModel()]
    try:
        models.append(
            TreeModel(
                RandomForestRegressor(
                    n_estimators=70,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=-1,
                ),
                RANDOM_FOREST_NAME,
            )
        )
    except Exception:
        pass

    available, name, _ = xgboost_status()
    if available:
        from xgboost import XGBRegressor

        estimator = XGBRegressor(
            n_estimators=100,
            max_depth=4,
            learning_rate=0.06,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="reg:squarederror",
            random_state=42,
            n_jobs=1,
            verbosity=0,
        )
    else:
        estimator = GradientBoostingRegressor(
            n_estimators=80,
            max_depth=4,
            learning_rate=0.06,
            random_state=42,
        )
    models.append(TreeModel(estimator, name))
    return models
