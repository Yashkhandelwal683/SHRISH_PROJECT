# MediPlan — Dataset-Driven Demand Forecasting

MediPlan is a local machine-learning dashboard built only from `salesdaily.csv`. Every displayed number, chart, metric and forecast is computed from that file or from a model trained on it. There are no generated, sampled, or invented records anywhere in the application.

## What the dataset contains

`salesdaily.csv` supplies one row per observed calendar day with:

- `datum` — the observation date
- the ATC sales-quantity columns present in the file (currently `M01AB`, `M01AE`, `N02BA`, `N02BE`, `N05B`, `N05C`, `R03`, `R06`)
- `Year`, `Month`, `Hour`, `Weekday Name` — source metadata carried through quality checks

The dataset has no medicine names, SKUs, prices, stock levels, suppliers, lead times, batches, expiry dates or orders. Those features are not implemented anywhere in the UI or API; the Data quality page explains the missing fields explicitly.

## Features

- Overview: totals, averages, recent actuals, monthly trend, category comparison, weekday seasonality and data-quality summary
- Analytics: monthly, yearly and recent daily series; category totals, shares and zero-sales days; weekday and month averages
- Model lab: per-category model training, chronological holdout evaluation, MAE/RMSE/MAPE, model comparison, 7- and 30-day recursive forecasts
- Data quality: source schema, cleaning checks, column-level missing values, derived-column consistency and unavailable fields

## Tech stack

- Backend: FastAPI, pandas, NumPy, scikit-learn, statsmodels, XGBoost
- Frontend: React 18, Vite, React Router, Tailwind CSS, Recharts, Axios, Lucide icons

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm install
```

## Run on one port

```bash
npm run dev
```

Open <http://127.0.0.1:5173>. The command starts FastAPI internally on `127.0.0.1:8000` and Vite on `5173`; Vite proxies `/api`, `/docs`, `/redoc`, `/openapi.json` and `/health`, so the browser only uses port `5173`. Frontend edits hot-reload and backend edits reload automatically. Press `Ctrl+C` to stop both.

- App: <http://127.0.0.1:5173>
- API docs: <http://127.0.0.1:5173/docs>
- Health check: <http://127.0.0.1:5173/health>

Optional production-style mode:

```bash
npm run build && python backend/run.py
```

This serves the built UI, API and docs together at <http://127.0.0.1:8000>.

## Environment Variables

- **Frontend (optional):** copy `.env.example` to `.env` and set `VITE_API_URL` if the API is hosted on a different origin (for example `https://your-backend.example.com/api`). When unset, the frontend falls back to `/api`, which works with the Vite dev proxy and with the FastAPI static serving in production mode. Example:

```env
VITE_API_URL=/api
```

- **Backend:** no environment variables are required. The dataset path is resolved relative to the project root (`salesdaily.csv`).

Never commit real `.env` files or any credentials to the repository.

## API endpoints

All endpoints are backed by `salesdaily.csv`:

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/real/dashboard` | Dataset metadata, analysis and the `ALL` forecast |
| GET | `/api/real/dataset` | Source path, date range, columns and category codes |
| GET | `/api/real/analysis` | Summary, daily/monthly/yearly series, category totals and seasonality |
| GET | `/api/real/forecasts` | Forecast payloads for `ALL` and every dataset category |
| POST | `/api/real/forecast` | Forecast for a dataset category with a 7- or 30-day horizon |
| GET | `/health` | Service status plus live dataset metadata |

Request body for `POST /api/real/forecast`:

```json
{ "category": "N05C", "horizon_days": 7 }
```

Use `"ALL"` to forecast the sum of the dataset's category columns.

## Forecasting method

- The final 30 observations are held out chronologically; training never sees them.
- Candidate models are the 7-day moving average, ARIMA(1,1,1), Random Forest and XGBoost (or scikit-learn Gradient Boosting if XGBoost is unavailable).
- Tree models use only past lags, past rolling means and date-derived features.
- One-day-ahead recursive predictions on the holdout produce MAE, RMSE and MAPE. MAPE excludes zero actuals.
- The model with the lowest holdout RMSE, then MAE, is refit on the full series and generates the 7- and 30-day forecasts.
- If a model cannot train or cannot produce a complete set of holdout predictions, it is reported under `unavailable_models` and excluded from ranking. No constant, average or last-value substitute is inserted.
- Predictions below zero are clipped to zero because the source records non-negative quantities.

Forecast dates begin after the last observation in the file, not after the current wall-clock date.

## Project structure

```text
backend/
  app/api/routes/real_data.py   Dataset-backed API endpoints
  app/realdata/
    dataset.py                  Source loading, validation and cleaning
    analysis.py                 Descriptive statistics and chart series
    features.py                 Past-only time-series features
    models.py                   Forecasting models
    forecast.py                 Holdout evaluation and forecasts
    service.py                  Dataset-mtime-aware caching
  tests/test_realdata.py        Dataset, ML and API guarantees
frontend/
  src/api/client.js             API endpoint map
  src/components/               Shared layout, cards, tables and charts
  src/pages/                    Overview, analytics, model lab and data quality
scripts/dev.mjs                 Starts backend and Vite together
```

## Verification

```bash
.venv/bin/python -m compileall -q backend
.venv/bin/python -m unittest discover -s backend/tests -v
npm run lint
npm run build
```

The tests verify that categories come only from CSV columns, analysis totals equal source sums, evaluation rows contain actual model predictions, reported metrics match those rows, forecasts start after the final observation, and no removed routes or generated data sources exist.

## Screenshots

_Add project screenshots here, for example the Overview dashboard, Analytics charts, Model Lab results and Data Quality report._

## Limitations

- Only historical category-level sales quantities are available. Medicine-level, price, stock, supplier, expiry and order features are intentionally absent.
- Forecasts are decision support for the recorded historical period; they are not live predictions for the current date because the dataset is historical.
- The upload flow is not implemented: accepting arbitrary files would not make the missing domain fields available.
