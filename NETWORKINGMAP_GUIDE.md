# NETWORKINGMAP_GUIDE.md — Pharmacy Demand Forecasting Project

> Yeh guide actual project implementation aur `salesdaily.csv` dataset ko inspect karke banayi gayi hai. Isme koi imaginary feature add nahi kiya gaya hai.

---

## 1. Project Overview

### Project kya hai?
Yeh ek **dataset-driven pharmacy demand forecasting dashboard** hai, jiska naam project files mein **MediPlan** dikhai deta hai. Is project mein historical daily sales data (`salesdaily.csv`) ko load karke analysis, model training, evaluation aur future demand forecasting ki jati hai.

### Project kis problem ko solve karta hai?
Pharmacy/sales planning mein ek common problem hoti hai: **aage kitni demand aa sakti hai?** Agar demand ka estimate ho, toh planning better hoti hai. Yeh project historical sales pattern dekhkar 7-day aur 30-day demand forecast generate karta hai.

### Is project ko banane ka purpose kya hai?
- CSV dataset se real sales history ko samajhna.
- Category-wise sales trends aur seasonality analyze karna.
- Multiple ML/time-series models ko train karke compare karna.
- Best model se future demand forecast generate karna.
- Sab results ek dashboard mein visually dikhana.

### Real-world mein iska use kya hai?
Real-world mein is type ka system demand planning decision support ke liye use ho sakta hai. Lekin is project ki **actual limitation** yeh hai ki dataset mein sirf daily category-level sales quantities hain. Isme medicine names, stock, price, supplier, expiry, batch ya order data nahi hai. Isliye yeh system inventory reorder, expiry management ya purchase ordering actually perform nahi karta.

---

## 2. Project Architecture

### Frontend kya karta hai?
Frontend **React + Vite + Tailwind CSS** par bana hai. Yeh:
- User ko pages/dashboards dikhata hai (Overview, Analytics, Model Lab, Data Quality).
- Backend APIs ko `axios` se call karta hai.
- Charts (`Recharts`) aur tables mein data render karta hai.
- User ke category/horizon selection ke basis par forecast request bhejta hai.

### Backend kya karta hai?
Backend **FastAPI (Python)** par bana hai. Yeh:
- `salesdaily.csv` ko load aur clean karta hai.
- Descriptive analysis compute karta hai.
- Features banata hai.
- Models train/evaluate karta hai.
- Forecast generate karta hai.
- REST API endpoints ke through frontend ko JSON response deta hai.
- Production/build mode mein `dist/` se frontend bhi serve kar sakta hai.

### Machine Learning ka role kya hai?
ML/time-series ka role historical sales series se pattern seekhna aur future demand predict karna hai. Project mein actual candidate models hain:
- `Moving Average (7-day)`
- `ARIMA (1,1,1)`
- `Random Forest`
- `XGBoost` (agar available ho), warna fallback `Gradient Boosting`

### Dataset ka role kya hai?
`salesdaily.csv` project ka **single data source** hai. Saare dashboard numbers, charts, metrics, validation rows aur forecasts isi file se compute hote hain. Tests bhi verify karte hain ki fake/generated data sources absent hain.

### Saare components ek dusre se kaise connect hain?

```text
User Browser (React UI)
        │
        │ HTTP request (/api/real/...)
        ▼
Vite Dev Server (5173) ──proxy──► FastAPI Backend (8000)
                                        │
                                        ▼
                               real_data routes
                                        │
                                        ▼
                                  RealData Service (cache)
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
               dataset.py          analysis.py         forecast.py
            load/clean CSV        summaries/charts      train/evaluate/predict
                                        │                   │
                                        │                   ├── features.py
                                        │                   └── models.py
                                        ▼
                                  salesdaily.csv
```

---

## 3. Complete Folder Structure

### Actual project tree (important files/folders)

```text
shris_project/
├── .gitignore
├── README.md
├── eslint.config.js
├── package.json
├── package-lock.json
├── postcss.config.js
├── requirements.txt
├── salesdaily.csv
├── tailwind.config.js
├── vite.config.js
├── backend/
│   ├── run.py
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── routes/
│   │   │       ├── __init__.py
│   │   │       └── real_data.py
│   │   ├── realdata/
│   │   │   ├── __init__.py
│   │   │   ├── analysis.py
│   │   │   ├── dataset.py
│   │   │   ├── features.py
│   │   │   ├── forecast.py
│   │   │   ├── models.py
│   │   │   └── service.py
│   │   └── utils/
│   │       ├── __init__.py
│   │       └── errors.py
│   └── tests/
│       └── test_realdata.py
├── frontend/
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── api/
│       │   └── client.js
│       ├── components/
│       │   ├── AppLayout.jsx
│       │   ├── Badge.jsx
│       │   ├── Card.jsx
│       │   ├── ChartCard.jsx
│       │   ├── DataTable.jsx
│       │   ├── EmptyState.jsx
│       │   ├── ErrorState.jsx
│       │   ├── LoadingState.jsx
│       │   ├── Modal.jsx
│       │   ├── PageHeader.jsx
│       │   ├── Pagination.jsx
│       │   ├── Sidebar.jsx
│       │   ├── StatCard.jsx
│       │   ├── Topbar.jsx
│       │   └── charts/
│       │       └── chartTheme.js
│       ├── hooks/
│       │   └── useApi.js
│       ├── pages/
│       │   ├── Analytics.jsx
│       │   ├── DataQuality.jsx
│       │   ├── Forecasting.jsx
│       │   └── RealDashboard.jsx
│       └── utils/
│           └── format.js
├── scripts/
│   └── dev.mjs
├── dist/                  # built frontend output (generated build)
├── node_modules/          # npm dependencies
└── .venv/                 # Python virtual environment
```

> Note: `backend/app/api/routes/` mein kuch `__pycache__` files old route names dikhati hain, lekin actual source files mein sirf `real_data.py` present hai. Tests bhi verify karte hain ki removed routes registered nahi hain.

### Important files ka kaam

| File/Folder | Kaam | Execution mein role |
|---|---|---|
| `salesdaily.csv` | Raw dataset | Sab analysis/ML ka source |
| `backend/run.py` | Backend runner | Uvicorn se FastAPI app `127.0.0.1:8000` par start karta hai |
| `backend/app/main.py` | FastAPI app entry | CORS, error handlers, `/health`, router include, frontend static serve |
| `backend/app/api/routes/real_data.py` | API routes | `/api/real/*` endpoints define karta hai |
| `backend/app/realdata/dataset.py` | Data loading/cleaning | CSV read, validation, cleaning, quality metadata |
| `backend/app/realdata/analysis.py` | Descriptive analytics | Summary, monthly/yearly/category/seasonality series |
| `backend/app/realdata/features.py` | Feature engineering | Lag, rolling, date features, future date generation |
| `backend/app/realdata/models.py` | Model definitions | MA, ARIMA, Random Forest, XGBoost/GradientBoosting |
| `backend/app/realdata/forecast.py` | Forecast pipeline | Holdout split, evaluation, best model selection, 7/30-day forecast |
| `backend/app/realdata/service.py` | Service/cache layer | Dataset mtime-aware caching aur API-facing functions |
| `backend/app/utils/errors.py` | Custom errors | `AppError`, `NotFoundError`, `DataError` |
| `backend/tests/test_realdata.py` | Tests | Dataset, ML evaluation, API surface guarantees verify karta hai |
| `frontend/src/main.jsx` | Frontend entry | React app mount karta hai |
| `frontend/src/App.jsx` | Routing | Pages/routes define karta hai |
| `frontend/src/api/client.js` | API client | Axios base config aur endpoint paths |
| `frontend/src/hooks/useApi.js` | Data fetching hook | Loading/error/data/refetch manage karta hai |
| `frontend/src/pages/RealDashboard.jsx` | Overview page | Main dashboard, charts, model comparison, forecast tables |
| `frontend/src/pages/Analytics.jsx` | Analytics page | Dataset analytics charts/tables |
| `frontend/src/pages/Forecasting.jsx` | Model Lab page | Category+horizon select karke forecast generate/display |
| `frontend/src/pages/DataQuality.jsx` | Data Quality page | Source schema, checks, missing/unavailable fields |
| `frontend/src/components/*` | Reusable UI | Layout, cards, charts wrappers, tables, states etc. |
| `scripts/dev.mjs` | Dev orchestrator | Python backend + Vite frontend dono ek command se start karta hai |
| `vite.config.js` | Vite config | Frontend root, proxy `/api`, `/docs`, `/health` etc. |
| `package.json` | Frontend scripts/deps | dev/build/lint/test commands aur dependencies |
| `requirements.txt` | Python deps | FastAPI, pandas, numpy, sklearn, statsmodels, xgboost, pydantic |

---

## 4. Dataset Explanation

### `salesdaily.csv` kahan rakha hai?
Dataset project root mein rakha hai: `salesdaily.csv` (`PROJECT_ROOT/salesdaily.csv`). Backend `dataset.py` mein `PROJECT_ROOT = Path(__file__).resolve().parents[3]` se isko locate karta hai.

### Dataset ka actual structure kya hai?
Actual inspection ke according:

- **Rows:** 2106
- **Columns:** 13
- **Date range (raw `datum` strings):** `1/2/2014` se `10/8/2019`
- **Parsed date range:** `2014-01-02` se `2019-10-08`
- **Missing values:** sab columns mein 0
- **Duplicate rows:** 0
- **Duplicate `datum` values:** 0

### Har actual column ka matlab

| Column | Type (pandas read) | Matlab | ML/Analysis mein role |
|---|---|---|---|
| `datum` | string/object | Observation date (raw format `M/D/YYYY`) | Date parsing ka source; time index banta hai |
| `M01AB` | float64 | Sales quantity category code | Sales category series / feature input |
| `M01AE` | float64 | Sales quantity category code | Sales category series / feature input |
| `N02BA` | float64 | Sales quantity category code | Sales category series / feature input |
| `N02BE` | float64 | Sales quantity category code | Sales category series / feature input |
| `N05B` | float64 | Sales quantity category code | Sales category series / feature input |
| `N05C` | float64 | Sales quantity category code | Sales category series / feature input |
| `R03` | float64 | Sales quantity category code | Sales category series / feature input |
| `R06` | float64 | Sales quantity category code | Sales category series / feature input |
| `Year` | int64 | Year metadata | Quality consistency check (`Year == date.year`) |
| `Month` | int64 | Month metadata | Quality consistency check (`Month == date.month`) |
| `Hour` | int64 | Source metadata/code | Quality report mein present; model features mein use nahi |
| `Weekday Name` | string/object | Day name metadata | Quality consistency check (`Weekday Name == date.day_name`) |

**Important:** Dataset mein medicine names, SKU, price, stock, supplier, expiry, batch, order jaise fields nahi hain. UI aur Data Quality page yeh explicitly batati hai.

### Dataset mein actual data sample

First row:

| datum | M01AB | M01AE | N02BA | N02BE | N05B | N05C | R03 | R06 | Year | Month | Hour | Weekday Name |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1/2/2014 | 0.0 | 3.67 | 3.4 | 32.4 | 7.0 | 0.0 | 0.0 | 2.0 | 2014 | 1 | 248 | Thursday |

Last row:

| datum | M01AB | M01AE | N02BA | N02BE | N05B | N05C | R03 | R06 | Year | Month | Hour | Weekday Name |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 10/8/2019 | 0.33 | 1.73 | 0.5 | 44.3 | 20.0 | 2.0 | 2.0 | 0.0 | 2019 | 10 | 190 | Tuesday |

### Data cleaning kaise ho rahi hai?
`backend/app/realdata/dataset.py` mein `load_sales_daily()` cleaning karta hai:

1. **File read & basic validation**: CSV exist karti hai? empty to nahi? `datum` column hai?
2. **Category detection**: `datum, Year, Month, Hour, Weekday Name` ko metadata maan kar baaki columns ko sales categories treat karta hai.
3. **Date parsing**: pehle `format="%m/%d/%Y"` se parse, jo fail ho unko fallback `pd.to_datetime(..., errors='coerce')`.
4. **Numeric coercion**: category columns ko `pd.to_numeric(..., errors='coerce')`.
5. **Invalid removal**: invalid dates, invalid numbers, negative rows remove.
6. **Duplicates handling**: duplicate rows drop; agar duplicate dates milen to same date par categories sum.
7. **Missing calendar days**: full date range bana kar missing days ko `0.0` se fill (reindex). `missing_calendar_days` count quality mein record hota hai.
8. **Sorting**: date ke hisaab se sort.
9. **Consistency checks**: `Year/Month/Weekday Name` ko parsed date se compare karke quality report mein store.

### Missing values kaise handle ho rahi hain?
- Raw missing values ka count `quality["missing_values"]` mein record hota hai.
- Category/date conversion ke baad `NaN` rows remove kiye jate hain.
- Missing calendar days (agar hon) ko categories ke liye `0.0` fill kiya jata hai, aur count `missing_calendar_days` mein record hota hai.
- Current dataset inspection mein raw missing values 0 hain.

### Date ko kaise process kiya ja raha hai?
- `datum` ko parse karke `date` column banaya jata hai.
- `date` ko `DatetimeIndex` ke roop mein series index banaya jata hai.
- Future forecast dates `future_dates()` se last observed date + 1 day se generate hoti hain.

### Dataset Machine Learning mein kaise use ho raha hai?
- Har category column ek time series ban sakta hai.
- `ALL` ka matlab hai sab category columns ka daily sum.
- Selected series ko chronological holdout se train/test mein split karke models evaluate kiye jate hain.
- Best model ko full series par refit karke 7/30-day recursive forecast banaya jata hai.

---

## 5. Complete Data Flow

### CSV se data kaise load hota hai?
1. Frontend page load par `useApi` hook API call karta hai.
2. Backend route (`/api/real/dashboard`, `/api/real/analysis`, etc.) service function call karta hai.
3. `service.py` dataset path aur `mtime` check karta hai, cached result ho to wahi deta hai.
4. Cache miss par `load_sales_daily()` CSV read + clean karta hai.

### Data preprocessing kaise hoti hai?
`dataset.py` raw CSV ko clean dataframe aur quality metadata mein convert karta hai. Ye step invalid/negative/duplicate data ko handle karta hai aur daily continuous series ensure karta hai.

### Features kaise bante hain?
`features.py` ka `build_features()` tree models ke liye past-only features banata hai:
- Lag features: `lag_1, lag_7, lag_14, lag_28`
- Rolling means: `rolling_7, rolling_14, rolling_28` (shifted, past-only)
- Date features: `day_of_week, month, week_of_year, day_of_year_sin/cos, is_weekend, trend`

### Model ko data kaise diya jata hai?
- **MA/ARIMA**: raw train series/history use karte hain.
- **Tree models**: `build_features()` se bana feature matrix `X` aur target `y`.
- Validation mein ek-ek day aage recursive prediction hoti hai.

### Training kaise hoti hai?
`forecast.py`:
- Series ko `train = series[:-30]`, `test = series[-30:]` mein split karta hai.
- Har model ko train par fit karta hai.
- Jo model train nahi ho pata, wo `training_failures` mein record hota hai.

### Predictions kaise generate hoti hain?
- Holdout period ke har day ke liye models one-day-ahead prediction dete hain.
- Recursive loop mein history update hoti hai; implementation mein validation history mein us day ke available predictions ka mean append hota hai.
- Final forecast ke liye best model full series par refit hota hai, phir next 30 days recursive predict hote hain.
- Negative predictions ko `0` par clip kiya jata hai.

### Backend se Frontend tak data kaise pahunchta hai?
Backend JSON return karta hai. Frontend `axios` interceptor response ko `response.data` return karta hai. Error case mein `error.response.data.error/detail/message` ko JS `Error` bana kar reject karta hai.

### Dashboard par data kaise display hota hai?
Pages `useApi`/`api.post` se data leti hain, phir:
- `StatCard` numbers dikhata hai.
- `ChartCard` + `Recharts` charts render karte hain.
- `DataTable` tabular rows render karta hai.
- `LoadingState`/`ErrorState` UI states handle karte hain.

### Complete flow diagram

```mermaid
flowchart LR
    A[salesdaily.csv] --> B[dataset.py\nLoad + Validate + Clean]
    B --> C[analysis.py\nSummaries/Seasonality]
    B --> D[forecast.py\nTrain/Test Split]
    D --> E[features.py\nLag/Rolling/Date Features]
    E --> F[models.py\nMA/ARIMA/RF/XGB or GB]
    F --> G[Evaluation\nMAE/RMSE/MAPE]
    G --> H[Best Model Refit]
    H --> I[7/30 Day Forecast]
    C --> J[FastAPI /api/real/*]
    I --> J
    J --> K[React Frontend\nAxios + useApi]
    K --> L[Dashboard / Charts / Tables]
```

---

## 6. Machine Learning Models

Project mein actual candidate models `backend/app/realdata/models.py` mein define hain. Forecast evaluation aur selection `forecast.py` karta hai.

### Common training/evaluation setup
- **Series:** selected category ya `ALL` (all categories ka sum).
- **Holdout:** last 30 days test, baaki train.
- **Minimum data:** `len(train) < 60 or len(test) < 7` ho to error.
- **Prediction style:** recursive one-day-ahead on holdout; final forecast bhi recursive.
- **Negative clip:** predictions `< 0` ko `0` banaya jata hai.
- **Best model selection:** lowest `RMSE`, tie par lowest `MAE`.

### 6.1 Moving Average (7-day)

- **Model kya hai?** Simple baseline model jo last 7 values ka average leta hai.
- **Kaise kaam karta hai?** `np.mean(history[-7:])`. Agar history empty ho to `0.0`.
- **Project mein use kahan?** `models.py` class `MovingAverageModel`; `build_models()` mein always included.
- **Training kaise?** Iska `fit()` basically no-op hai (`return self`), kyunki yeh historical window average use karta hai.
- **Input:** recent history list.
- **Output:** next day predicted units (float).
- **Prediction generation:** holdout/future loop mein har step par last 7 values ka mean.

### 6.2 ARIMA (1,1,1)

- **Model kya hai?** Time-series statistical model (AutoRegressive Integrated Moving Average).
- **Kaise kaam karta hai?** `statsmodels` ka `ARIMA(values, order=(1,1,1), trend='n')` fit hota hai; `forecast(1)` se next value milti hai. Prediction ke baad result ko `append` kiya jata hai for recursive forecasting.
- **Project mein use kahan?** `ArimaModel` in `models.py`.
- **Training kaise?** Train series values ko list bana kar ARIMA fit; warnings suppress kiye gaye hain.
- **Input:** historical sales series.
- **Output:** next day forecast value.
- **Prediction generation:** `result.forecast(1)[0]`, then `result.append([value])`.

### 6.3 Random Forest

- **Model kya hai?** Tree-based ensemble ML model (`sklearn.ensemble.RandomForestRegressor`).
- **Kaise kaam karta hai?** Multiple decision trees average karke prediction dete hain; non-linear patterns capture kar sakta hai.
- **Project mein use kahan?** `TreeModel` wrapper + `RandomForestRegressor` in `build_models()`.
- **Training kaise?** `build_features(train)` se features bante hain; `fit(X=FEATURE_COLUMNS, y=y)`.
- **Actual config:** `n_estimators=70, min_samples_leaf=2, random_state=42, n_jobs=-1`.
- **Input:** engineered features (`FEATURE_COLUMNS`).
- **Output:** predicted next-day units.
- **Prediction generation:** `feature_row(history, target_date, trend)` se single-row DataFrame banta hai, phir `estimator.predict`.

### 6.4 XGBoost / Gradient Boosting (fallback)

- **Model kya hai?** Gradient boosting tree model. Project pehle XGBoost try karta hai; agar load na ho to scikit-learn `GradientBoostingRegressor` use karta hai.
- **Kaise kaam karta hai?** Trees sequentially bante hain, previous errors ko improve karte hue.
- **Project mein use kahan?** `TreeModel` wrapper. `xgboost_status()` availability check karta hai.
- **Training kaise?** Same tree-feature pipeline: `build_features()` + `fit`.
- **XGBoost config (if available):** `n_estimators=100, max_depth=4, learning_rate=0.06, subsample=0.9, colsample_bytree=0.9, objective='reg:squarederror', random_state=42, n_jobs=1`.
- **Fallback config:** `GradientBoostingRegressor(n_estimators=80, max_depth=4, learning_rate=0.06, random_state=42)`.
- **Input:** engineered features.
- **Output:** next-day predicted units.
- **Prediction generation:** same recursive `feature_row` + predict.

### Unavailable models ka handling
- Training failure: `training_failures` mein record.
- Holdout prediction failure: `unavailable_models` mein count aur last reason.
- Incomplete validation predictions wale model ranking mein include nahi hote. Tests isko verify karte hain.

---

## 7. Feature Engineering

Actual feature engineering `backend/app/realdata/features.py` mein hai. Sirf tree-based models (Random Forest, XGBoost/GradientBoosting) in features ko use karte hain. MA aur ARIMA is feature matrix ko use nahi karte.

### Actual features

| Feature | Kaise banta hai | Forecasting mein role |
|---|---|---|
| `lag_1` | `y.shift(1)` | Previous day sales signal |
| `lag_7` | `y.shift(7)` | Same weekday last week pattern |
| `lag_14` | `y.shift(14)` | 2-week old pattern |
| `lag_28` | `y.shift(28)` | 4-week old pattern |
| `rolling_7` | `y.shift(1).rolling(7).mean()` | Recent 7-day average trend |
| `rolling_14` | `y.shift(1).rolling(14).mean()` | 2-week smoothed trend |
| `rolling_28` | `y.shift(1).rolling(28).mean()` | 4-week smoothed trend |
| `day_of_week` | `index.day_of_week` | Weekly seasonality |
| `month` | `index.month` | Monthly seasonality |
| `week_of_year` | ISO week number | Year-week seasonality |
| `day_of_year_sin` | `sin(2π*day/365.25)` | Cyclical yearly pattern |
| `day_of_year_cos` | `cos(2π*day/365.25)` | Cyclical yearly pattern |
| `is_weekend` | `day_of_week >= 5` | Weekend effect |
| `trend` | `np.arange(len(frame))` | Long-term time progression |

### Lag features kya hain?
Lag features previous days ki sales values ko current prediction ke input banate hain. Example: `lag_7` ka matlab 7 din pehle ki sales.

### Rolling averages kya hain?
Rolling averages recent window ka mean hote hain. Project `shift(1)` ke baad rolling mean leta hai, jisse current/future actual leak na ho.

### Date-based features kya hain?
Calendar se nikale features: day of week, month, week of year, sin/cos day-of-year, weekend flag. Yeh seasonality capture karne mein help karte hain.

### Kya implement nahi hai?
Dataset mein Hour column hai, par Data Quality page clearly batati hai: *"Hour is present in the source but is not used as a model feature..."* Isliye Hour ko model feature mat samajhna. Price, stock, expiry, promotion, weather jaise external features bhi implement nahi hain.

---

## 8. Training and Testing

### Train/Test split kaise hota hai?
`forecast.py` mein:
```py
TEST_DAYS = 30
train = series.iloc[:-TEST_DAYS]
test = series.iloc[-TEST_DAYS:]
```
Yani last 30 observations test/holdout hain, usse pehle ka data train.

### Time-series split kyun use kiya gaya?
Time-series mein random split karne se future information training mein leak ho sakti hai. Chronological split real forecasting scenario jaisa hota hai: past se train, future-like unseen recent period par test.

### Model training ka actual process
1. Selected series (`ALL` ya specific category) lo.
2. Train/test split karo.
3. `build_models()` se candidate models banao.
4. Har model ko train par fit karo; failures record karo.
5. Holdout ke har day par recursive one-day-ahead prediction lo.
6. Metrics compute karo.
7. Best model (lowest RMSE, then MAE) select karo.
8. Best model ko **full series** par refit karo.
9. Next 7/30 days forecast generate karo.

### Testing kaise ho rahi hai?
Testing do tarah se hai:
- **Model validation:** last 30 days holdout par MAE/RMSE/MAPE.
- **Automated tests:** `backend/tests/test_realdata.py` dataset integrity, metric correctness, forecast start date, API surface, fake data sources absence verify karta hai.

### Data leakage se kaise bachaya gaya hai?
- Chronological split, no random shuffling.
- Rolling features `shift(1)` ke baad banaye jate hain.
- Tree model features past lags/rolling/date-derived hain.
- Final forecast last observation ke baad se start hota hai, wall-clock date se nahi.
- Service cache dataset `mtime` par depend karta hai, source change hone par rebuild ho sakta hai.

---

## 9. Model Evaluation

Actual implemented metrics: **MAE, RMSE, MAPE**. Yeh teeno `forecast.py` ke `_metrics()` mein compute hote hain.

### MAE (Mean Absolute Error)
- **Matlab:** Actual aur predicted ke beech absolute difference ka average.
- **Formula:** `mean(|actual - predicted|)`
- **Simple example:** Actual `[10, 12]`, Predicted `[8, 13]` → errors `[2,1]` → MAE = `(2+1)/2 = 1.5`.
- **Code mein:** `MAE = round(float(np.mean(np.abs(errors))), 2)`.

### RMSE (Root Mean Squared Error)
- **Matlab:** Squared errors ka mean, phir square root. Bade errors ko zyada penalize karta hai.
- **Formula:** `sqrt(mean((actual-predicted)^2))`
- **Simple example:** errors `[2,1]` → squares `[4,1]` → mean `2.5` → RMSE = `1.58`.
- **Code mein:** `RMSE = round(float(np.sqrt(np.mean(errors**2))), 2)`.
- **Project use:** Best model selection primarily lowest RMSE par hota hai.

### MAPE (Mean Absolute Percentage Error)
- **Matlab:** Actual ke relative percentage error ka average.
- **Formula:** `mean(|error/actual|)*100` (sirf non-zero actuals par).
- **Simple example:** Actual `[10, 0, 20]`, Predicted `[9, 1, 18]` → zero actual ignore, percentages `10%` aur `10%` → MAPE = `10%`.
- **Code mein:** zero actuals exclude hote hain: `nonzero = actual_array != 0`; agar koi non-zero actual na ho to `None`.
- **UI mein:** MAPE `None` ho to `—` dikhaya jata hai.

---

## 10. Forecasting Process

### 7-day forecasting ka actual process
1. User category select karta hai (default `ALL`).
2. Frontend `/api/real/forecast` ko `{"category":"...", "horizon_days":7}` POST karta hai (Model Lab) ya dashboard logic use karta hai.
3. Backend `get_forecast(category)` se cached/computed full result leta hai.
4. `forecast_category()` best model ko full series par fit karke 30-day recursive predictions banata hai.
5. Response mein `forecast_7 = forecast_rows[:7]` aur `selected_forecast` horizon ke hisaab se diya jata hai.

### 30-day forecasting ka actual process
Same pipeline; `forecast_30 = forecast_rows[:30]`. UI mein 30-day chart/table isi data ko use karti hai.

### Category selection kaise kaam karti hai?
- `dataset.py` metadata columns hata kar remaining columns ko categories maanta hai.
- `ALL` special category hai: `frame[categories].sum(axis=1)`.
- Unknown category par `DataError` aata hai.

### Future dates kaise generate hoti hain?
`features.py`:
```py
[pd.Timestamp(last_date) + timedelta(days=offset) for offset in range(1, horizon + 1)]
```
`last_date` series ka last observed date hota hai, **current wall-clock date nahi**.

### Prediction values kaise calculate hoti hain?
- Best model full series par fit hota hai.
- Har future day ke liye model predict karta hai.
- Predicted value `max(0.0, value)` se clip hoti hai.
- Prediction ko history mein append kiya jata hai taaki next recursive step usko use kar sake.

### Forecasting mein actual implemented logic kya hai?
- Chronological holdout validation.
- Model comparison by RMSE/MAE.
- Best model refit on full data.
- Recursive multi-step forecast.
- Non-negative clipping.
- MAPE excludes zero actuals.

---

## 11. Backend Explanation

### Backend technology
- **FastAPI** — API framework
- **Uvicorn** — ASGI server
- **Pandas/Numpy** — data processing
- **Scikit-learn** — RandomForest, GradientBoosting, metrics utilities via numpy
- **Statsmodels** — ARIMA
- **XGBoost** — optional booster (fallback available)
- **Pydantic** — request validation

### Actual API endpoints

| Method | Path | Kaam | Source |
|---|---|---|---|
| GET | `/health` | Service status + dataset metadata | `main.py` |
| GET | `/api/real/dashboard` | Dataset + analysis + ALL forecast | `real_data.py` -> `service.get_dashboard_data` |
| GET | `/api/real/dataset` | Dataset metadata | `service.get_dataset_info` |
| GET | `/api/real/analysis` | Full analysis payload | `service.get_analysis` |
| GET | `/api/real/forecasts` | ALL + har category ka forecast | `service.get_all_forecasts` |
| POST | `/api/real/forecast` | Specific category+horizon forecast | `service.get_forecast` + horizon select |

### Request/Response flow examples

#### `POST /api/real/forecast`
Request:
```json
{
  "category": "N05C",
  "horizon_days": 7
}
```

Validation:
- `horizon_days` sirf `7` ya `30` allowed; warna `DataError("horizon_days must be 7 or 30")`.
- Category unknown ho to `DataError`.

Response (shape):
```json
{
  "category": "N05C",
  "best_model": "...",
  "metrics": {"Model": {"MAE": ..., "RMSE": ..., "MAPE": ...}},
  "model_comparison": [...],
  "validation_rows": [...],
  "forecast_7": [...],
  "forecast_30": [...],
  "horizon_days": 7,
  "selected_forecast": [ ...7 rows... ]
}
```

#### `GET /api/real/dashboard`
Response mein `dataset`, `analysis`, aur `forecasts: { ALL: ... }` hota hai. Frontend Overview page isi ko primarily use karta hai.

### Frontend endpoint ko kaise call karta hai?
`frontend/src/api/client.js` mein axios instance `baseURL = import.meta.env.VITE_API_URL || '/api'` use karta hai. Vite dev proxy `/api` ko `http://127.0.0.1:8000` par forward karta hai. Isliye browser same origin `5173` par request karta hai.

### Backend data ko kaise process karta hai?
Route -> Service -> Dataset/Analysis/Forecast modules. Service layer `@lru_cache` use karti hai with `(source_path, modified_at, category)` style keys, jisse repeated requests fast hoti hain aur file change hone par cache invalidate ho sakta hai.

---

## 12. Frontend Explanation

### Frontend technology
- **React 18**
- **Vite**
- **React Router DOM**
- **Tailwind CSS**
- **Recharts**
- **Axios**
- **Lucide React icons**

### Actual pages/routes (`App.jsx`)

| Route | Page component | Purpose |
|---|---|---|
| `/` | `RealDashboard.jsx` | Overview dashboard |
| `/analytics` | `Analytics.jsx` | Dataset analytics |
| `/model-lab` | `Forecasting.jsx` | Model comparison + forecast generation |
| `/data-quality` | `DataQuality.jsx` | Data source/cleaning/unavailable fields |
| `*` | Navigate to `/` | Fallback |

### Dashboard components
- **Layout:** `AppLayout`, `Sidebar`, `Topbar`, `PageHeader`
- **UI primitives:** `Card`, `ChartCard`, `StatCard`, `DataTable`, `Badge`
- **States:** `LoadingState`, `InlineLoading`, `ErrorState`, `EmptyState`
- **Other present components:** `Modal`, `Pagination` (project mein files hain; main pages ke current flow mein primary use visible nahi hai)
- **Chart theme:** `chartTheme.js`

### Charts/Tables/Filters/Dropdowns
- **Charts:** Recharts `AreaChart`, `LineChart`, `BarChart`, `ResponsiveContainer`, `Tooltip`, etc.
- **Tables:** custom `DataTable` component.
- **Filters/Dropdowns:** category `<select>` and horizon `<select>` in Overview/Model Lab.

### API integration
- `client.js`: axios instance, response interceptor, endpoint map.
- `useApi.js`: initial fetch + loading/error/refetch pattern.
- `RealDashboard.jsx`: dashboard GET + category change par POST forecast.
- `Forecasting.jsx`: dataset GET + category/horizon change par POST forecast.
- `Analytics.jsx` & `DataQuality.jsx`: GET endpoints via `useApi`.

---

## 13. Complete Networking Map / Flow Diagram

### 13.1 Complete Project Flow (actual implementation)

```mermaid
flowchart TD
    A[salesdaily.csv] --> B[Data Loading\ndataset.load_sales_daily]
    B --> C[Data Cleaning & Validation\nparse dates, numeric coercion,\ninvalid/negative/duplicate handling,\nmissing calendar days fill]
    C --> D[Feature Engineering\nfeatures.build_features / feature_row]
    C --> E[Descriptive Analysis\nanalysis.build_analysis]
    D --> F[Chronological Train/Test Split\nlast 30 days holdout]
    F --> G[Model Training\nMA, ARIMA, RF, XGB/GB]
    G --> H[Holdout Evaluation\nMAE, RMSE, MAPE]
    H --> I[Best Model Selection\nlowest RMSE then MAE]
    I --> J[Refit Best Model on Full Series]
    J --> K[7-day & 30-day Recursive Forecast]
    E --> L[Backend APIs\nFastAPI /api/real/*]
    K --> L
    L --> M[Frontend React App\nAxios + useApi]
    M --> N[Dashboard / Analytics / Model Lab / Data Quality]
```

### 13.2 Frontend-Backend Connection Diagram

```mermaid
sequenceDiagram
    participant U as User Browser
    participant R as React Page
    participant A as Axios Client
    participant V as Vite Proxy :5173
    participant F as FastAPI :8000
    participant S as realdata.service

    U->>R: Page open / category select
    R->>A: api.get/post(/real/...)
    A->>V: HTTP /api/real/...
    V->>F: Proxy to backend
    F->>S: get_analysis/get_forecast/...
    S-->>F: JSON payload
    F-->>V: JSON response
    V-->>A: Response
    A-->>R: response.data
    R-->>U: Charts, tables, stats render
```

### 13.3 ML Training Flow Diagram

```mermaid
flowchart LR
    A[Selected Series\nCategory or ALL] --> B[Train = all except last 30]
    A --> C[Test = last 30]
    B --> D[Fit Candidate Models]
    D --> D1[Moving Average]
    D --> D2[ARIMA 1,1,1]
    D --> D3[Random Forest]
    D --> D4[XGBoost or Gradient Boosting]
    D1 --> E[Recursive 1-day-ahead on holdout]
    D2 --> E
    D3 --> E
    D4 --> E
    C --> F[Compare Actual vs Predicted]
    E --> F
    F --> G[MAE/RMSE/MAPE]
    G --> H[Best Model by RMSE, then MAE]
```

### 13.4 Prediction Flow Diagram

```mermaid
flowchart LR
    A[Best Model] --> B[Refit on Full Series]
    B --> C[history = full actual values]
    C --> D[Generate future dates\nlast_date + 1...N]
    D --> E[Predict next day]
    E --> F[Clip negative to 0]
    F --> G[Append to forecast rows]
    G --> H[Append prediction to history]
    H --> I{More days?}
    I -- Yes --> E
    I -- No --> J[Return forecast_7 & forecast_30]
```

---

## 14. Har Dashboard Chart ka Explanation

### Overview page (`/`)

| Chart | Kya show karta hai | Data kahan se aata hai | Purpose | User kya samajh sakta hai |
|---|---|---|---|---|
| Historical sales trend | Monthly total units (all categories) | `analysis.monthly_totals` from `/api/real/dashboard` | Long-term trend dekhna | Sales upar/neeche kaise gaye |
| Actual vs predicted | Holdout actual vs selected model prediction | `forecast.validation_rows` | Model fit quality dekhna | Model recent actuals ke kitna close tha |
| History and 30-day forecast | Last 30 actual + next 30 forecast | `forecast.history.slice(-30)` + `forecast.forecast_30` | Transition from history to future | Aage demand ka direction/level |
| Category comparison | Har category ka total units | `analysis.category_totals` | Category contribution compare karna | Kaunsi category zyada/kapm sell hui |
| Weekday seasonality | Weekday-wise average daily units | `analysis.weekday_seasonality` | Weekly pattern dekhna | Kaunse din demand zyada hoti hai |
| Model performance | Model comparison RMSE bars | `forecast.model_comparison` | Model ranking | Kaunsa model holdout par better tha |

### Analytics page (`/analytics`)

| Chart | Kya show karta hai | Data source | Purpose | User insight |
|---|---|---|---|---|
| Monthly totals | Month-wise total units | `monthly_totals` | Trend/seasonality | Kis month/period mein sales high/low |
| Yearly totals | Year-wise total units | `yearly_totals` | Yearly comparison | Saal-dar-saal volume change |
| Recent daily history | Last 90 days total units | `recent_history` | Recent behavior | Recent volatility/trend |
| Category totals | Category-wise total units | `category_totals` | Category volume comparison | Top/bottom categories |
| Weekday averages | Avg units by weekday | `weekday_seasonality` | Weekly pattern | Weekday effect |
| Month averages | Avg units by month label | `month_seasonality` | Monthly seasonality | Seasonal months |

### Model Lab page (`/model-lab`)

| Chart | Kya show karta hai | Data source | Purpose | User insight |
|---|---|---|---|---|
| Actual vs predicted | Holdout actual vs selected model | `result.validation_rows` | Validation quality | Prediction error visually |
| History and N-day forecast | Last 30 actual + selected horizon forecast | `result.history` + `result.selected_forecast` | Short/medium forecast view | Selected horizon demand estimate |

### Data Quality page
Is page mein primarily tables/cards hain (charts nahi). Yeh source checks, missing values, consistency aur unavailable fields dikhata hai.

---

## 15. Project Run Karne ka Process

### Dependencies

**Python (`requirements.txt`):**
```text
fastapi>=0.115.0
uvicorn[standard]>=0.32.0
pandas>=2.2.0
numpy>=1.26.0
scikit-learn>=1.5.0
statsmodels>=0.14.0
xgboost>=2.0.0
pydantic>=2.9.0
```

**Node (`package.json`):** React, React DOM, React Router, Axios, Recharts, Lucide, Vite, Tailwind, ESLint etc.

### Setup steps (README ke according)
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm install
```

### Backend start command
Direct backend:
```bash
.venv/bin/python backend/run.py
# ya
python backend/run.py
```
`backend/run.py` uvicorn se `app.main:app` ko `127.0.0.1:8000` par reload mode mein chalata hai.

### Frontend start command
```bash
npm run dev:vite
```
Vite frontend `5173` par start hota hai.

### Ek saath run (recommended in README)
```bash
npm run dev
```
`scripts/dev.mjs` dono start karta hai:
- `.venv/bin/python backend/run.py`
- `npm run dev:vite`

Open: `http://127.0.0.1:5173`

### Production-style build
```bash
npm run build && python backend/run.py
```
Is mode mein FastAPI `dist/index.html` aur assets serve kar sakta hai; app `http://127.0.0.1:8000` par.

### Required environment variables
- **Required:** koi explicit env var required nahi dikh raha.
- **Optional:** `VITE_API_URL` (`frontend/src/api/client.js` mein default `/api`).

### Verification commands
```bash
.venv/bin/python -m compileall -q backend
.venv/bin/python -m unittest discover -s backend/tests -v
npm run lint
npm run build
```

---

## 16. Example ke Saath Project Samjhao

### Actual dataset row example
`salesdaily.csv` ki first row (actual):

```text
datum=1/2/2014
M01AB=0.0, M01AE=3.67, N02BA=3.4, N02BE=32.4, N05B=7.0, N05C=0.0, R03=0.0, R06=2.0
Year=2014, Month=1, Hour=248, Weekday Name=Thursday
```

### Yeh row pipeline mein kaise use hoti hai?

1. **Data loading (`dataset.py`)**  
   - `datum` parse hota hai as `2014-01-02`.
   - Category columns numeric confirm hote hain.
   - Metadata consistency check: Year 2014, Month 1, Weekday Thursday date se match karta hai ya nahi.

2. **Series creation**  
   - Agar user `N02BE` select kare, to is day ka value `32.4` us series ka ek point banega.
   - Agar user `ALL` select kare, to is day ka total = `0.0 + 3.67 + 3.4 + 32.4 + 7.0 + 0.0 + 0.0 + 2.0 = 48.47` units.

3. **Analysis**  
   - Daily/monthly/yearly totals, weekday seasonality, category totals mein yeh value contribute karti hai.
   - Example: Thursday average mein yeh day include hoga.

4. **Feature engineering (tree models)**  
   - Jab future days predict honge, yeh row past history ka part ban sakti hai.  
   - Kisi later date ke liye `lag_1`, `lag_7`, `rolling_7` etc. mein yeh value indirectly use ho sakti hai (agar window mein aaye).

5. **Training/Validation**  
   - Agar yeh row training period mein hai, model isko learn karne ke liye use karega.  
   - Agar holdout mein hoti, to `actual` ke roop mein prediction se compare hoti.

6. **Forecast output**  
   - Forecast rows directly is date ko predict nahi karti (kyunki yeh historical hai), lekin iska pattern future forecast ko influence karta hai.  
   - Final forecast hamesha dataset ke last observed date (`2019-10-08`) ke baad se start hota hai.

---

## 17. Limitations

### Dataset ki limitations
- Sirf **category-level daily sales quantity** available hai.
- Medicine names/SKUs, prices, stock, supplier, lead time, batch, expiry, orders nahi hain.
- `Hour` column present hai but hour-of-day timestamp jaisa reliable feature use nahi hota; model feature mein bhi excluded hai.
- Data historical hai (`2014-01-02` to `2019-10-08`), live/current market data nahi.

### Model ki limitations
- Forecasts historical patterns par based hain; sudden external changes (festival, lockdown, supply issue, new medicine launch) model nahi dekh pata.
- ARIMA simple `(1,1,1)` configuration use karta hai; har series ke liye auto-tuning nahi hai.
- XGBoost environment mein unavailable ho sakta hai; fallback Gradient Boosting use hota hai.
- Recursive multi-step forecasting mein error accumulate ho sakta hai.

### Forecasting ki limitations
- Output **decision support** hai, guarantee nahi.
- Negative predictions clip kiye jate hain, par real-world demand drivers missing ho sakte hain.
- Validation fixed last 30 days par hai; other windows/strategies implement nahi hain.
- `ALL` forecast category sum hai; individual category behavior ka combined effect ho sakta hai.

### Project kya predict kar sakta hai aur kya nahi
**Predict kar sakta hai:**
- Dataset categories (`M01AB, M01AE, N02BA, N02BE, N05B, N05C, R03, R06`) ya `ALL` ke liye 7/30-day quantity forecast.

**Predict nahi kar sakta (actual data/implementation nahi):**
- Specific medicine name/SKU demand.
- Revenue/profit/price impact.
- Stock-out date, reorder quantity, supplier order plan.
- Expiry/batch/FEFO decisions.
- Real-time/current-date live forecasting beyond dataset history.

---

## 18. Presentation / Viva Preparation

### Project ko teacher ke saamne kaise explain karna hai
1. **Problem statement:** Pharmacy demand historical data se future demand estimate karna.
2. **Dataset:** `salesdaily.csv`, 2106 daily rows, 8 ATC category columns + metadata.
3. **Architecture:** React frontend + FastAPI backend + ML pipeline.
4. **ML:** MA, ARIMA, Random Forest, XGBoost/GradientBoosting; chronological holdout; MAE/RMSE/MAPE.
5. **Output:** 7/30-day forecast, charts, tables, model comparison.
6. **Honest limitations:** no stock/price/expiry/supplier data.

### Short explanation (30-45 sec)
"Mera project MediPlan ek pharmacy demand forecasting dashboard hai. Isme `salesdaily.csv` se daily sales data load hota hai, backend FastAPI usko clean aur analyze karta hai, phir Moving Average, ARIMA, Random Forest aur XGBoost/Gradient Boosting models ko train karke compare karta hai. Best model RMSE ke basis par select hota hai aur 7 ya 30 din ka forecast generate karta hai. Frontend React dashboard par charts aur tables mein results dikhata hai."

### Complete explanation (2-3 min)
"Project ka single data source `salesdaily.csv` hai jisme 2106 daily observations aur 8 sales category columns hain. Backend mein `dataset.py` data load/clean karta hai, `analysis.py` summaries aur seasonality banata hai, `features.py` lag/rolling/date features create karta hai, `models.py` candidate models define karta hai, aur `forecast.py` chronological 30-day holdout par models evaluate karta hai. Metrics MAE, RMSE, MAPE hain; best model lowest RMSE par choose hota hai. Best model ko full series par refit karke recursive 7/30-day forecast banaya jata hai. FastAPI endpoints `/api/real/*` ke through React frontend ko data milta hai. Frontend mein Overview, Analytics, Model Lab aur Data Quality pages hain. Project sirf quantity forecasting karta hai; stock, price, expiry, supplier jaise features dataset mein available nahi hain, isliye implement bhi nahi hain."

### ML models ka explanation (viva style)
- **Moving Average:** last 7 days ka average, simple baseline.
- **ARIMA(1,1,1):** time-series statistical model, statsmodels se fit, one-step forecast.
- **Random Forest:** multiple decision trees ka ensemble, engineered features use karta hai.
- **XGBoost/Gradient Boosting:** boosting trees; XGBoost available na ho to Gradient Boosting fallback.
- **Selection:** holdout RMSE lowest, tie mein MAE.

### Important viva questions aur simple Hindi answers

1. **Q: Is project ka data source kya hai?**  
   **A:** Single source `salesdaily.csv` hai. Saare charts, metrics aur forecasts isi se compute hote hain.

2. **Q: Dataset mein kitni rows aur columns hain?**  
   **A:** 2106 rows aur 13 columns. 8 category columns, `datum`, aur metadata columns `Year, Month, Hour, Weekday Name`.

3. **Q: `ALL` category ka kya matlab hai?**  
   **A:** Sab sales category columns ka daily sum.

4. **Q: Train-test split kaise kiya?**  
   **A:** Time-series chronological split: last 30 days test, baaki train. Random shuffle nahi.

5. **Q: Data leakage kaise avoid ki?**  
   **A:** Chronological holdout, rolling features `shift(1)` ke saath, future actuals training mein use nahi.

6. **Q: Kaunse metrics use hue?**  
   **A:** MAE, RMSE, MAPE. MAPE zero actual days ko exclude karta hai.

7. **Q: Best model kaise select hota hai?**  
   **A:** Lowest holdout RMSE, tie hone par lowest MAE.

8. **Q: Forecast future dates kaise banti hain?**  
   **A:** Dataset ke last observed date ke baad `+1 day` se next 7/30 dates generate hoti hain.

9. **Q: Kya project inventory/expiry predict karta hai?**  
   **A:** Nahi. Dataset mein stock, expiry, supplier, price fields nahi hain, isliye ye features implemented nahi hain.

10. **Q: Agar XGBoost install na ho to kya hoga?**  
   **A:** Code fallback mein scikit-learn Gradient Boosting use karta hai aur note mein batata hai.

11. **Q: Frontend backend se kaise connect hota hai?**  
   **A:** Axios `/api` base URL use karta hai; Vite dev server `/api`, `/docs`, `/health` ko backend `127.0.0.1:8000` par proxy karta hai.

12. **Q: Is project ki biggest limitation kya hai?**  
   **A:** Dataset sirf historical category-level quantity deta hai; real-world business features jaise stock, price, expiry unavailable hain.

---

## Quick File Reference

- Backend entry: `backend/run.py`, `backend/app/main.py`
- API: `backend/app/api/routes/real_data.py`
- Data/ML: `backend/app/realdata/dataset.py`, `analysis.py`, `features.py`, `models.py`, `forecast.py`, `service.py`
- Frontend: `frontend/src/App.jsx`, `frontend/src/pages/*`, `frontend/src/api/client.js`
- Tests: `backend/tests/test_realdata.py`
- Dataset: `salesdaily.csv`

*Yeh documentation actual codebase ke current state par based hai.*
