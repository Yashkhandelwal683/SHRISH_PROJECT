import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Database,
  Layers,
  TrendingUp,
} from 'lucide-react'
import api, { endpoints } from '../api/client'
import Badge from '../components/Badge'
import { Card, CardBody, CardHeader } from '../components/Card'
import ChartCard from '../components/ChartCard'
import DataTable from '../components/DataTable'
import ErrorState from '../components/ErrorState'
import { InlineLoading, LoadingState } from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { axisStyle, gridStroke, palette, tooltipStyle } from '../components/charts/chartTheme'
import { useApi } from '../hooks/useApi'
import { formatNumber, formatPercent, formatShortDate } from '../utils/format'

const modelColors = [palette.brand, palette.sky, palette.violet, palette.amber, palette.red]

export default function RealDashboard() {
  const { data, loading, error, refetch } = useApi(() => api.get(endpoints.realDashboard), [])
  const [category, setCategory] = useState('ALL')
  const [forecast, setForecast] = useState(null)
  const [forecastLoading, setForecastLoading] = useState(false)
  const [forecastError, setForecastError] = useState(null)

  useEffect(() => {
    if (!data) return undefined
    if (category === 'ALL') {
      setForecast(data.forecasts.ALL)
      setForecastError(null)
      setForecastLoading(false)
      return undefined
    }
    let active = true
    setForecastLoading(true)
    setForecastError(null)
    api
      .post(endpoints.realForecast, { category, horizon_days: 30 })
      .then((result) => {
        if (active) setForecast(result)
      })
      .catch((requestError) => {
        if (active) setForecastError(requestError.message)
      })
      .finally(() => {
        if (active) setForecastLoading(false)
      })
    return () => {
      active = false
    }
  }, [data, category])

  if (loading && !data) return <LoadingState rows={7} label="Reading salesdaily.csv and training forecasting models…" />
  if (error && !data) return <ErrorState message={error} onRetry={refetch} />
  if (!data) return null

  const { dataset, analysis } = data
  const quality = analysis.data_quality
  const summary = analysis.summary
  const selectedName = category === 'ALL' ? 'All categories (total)' : category
  const missingValues = Object.values(quality.missing_values).reduce((total, value) => total + value, 0)
  const consistent = Object.values(quality.derived_columns_consistent).every(Boolean)
  const combinedHistory = forecast
    ? [
        ...forecast.history.slice(-30).map((row) => ({ date: row.date, actual: row.actual, forecast: null })),
        ...forecast.forecast_30.map((row) => ({ date: row.date, actual: null, forecast: row.predicted })),
      ]
    : []
  const categoryChart = analysis.category_totals.map((item) => ({
    category: item.category,
    units: item.total_units,
    selected: item.category === category,
  }))
  const seasonality = analysis.weekday_seasonality.map((item) => ({
    day: item.day.slice(0, 3),
    average_units: item.average_units,
  }))

  return (
    <div>
      <PageHeader
        title="Pharmacy Demand Forecasting"
        subtitle={`Real daily sales from ${dataset.source_file} · ${formatNumber(dataset.days)} days · ${dataset.date_min} to ${dataset.date_max}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="green">Real dataset</Badge>
            <Badge tone="brand">{dataset.categories.length} sales categories</Badge>
          </div>
        }
      />

      <Card className="mb-5">
        <CardBody className="border-b border-slate-100 py-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[2fr_1fr] md:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Sales category</span>
              <select className="input-field" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="ALL">All categories (total demand)</option>
                  {dataset.categories.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}

              </select>
            </label>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2.5">
              <div>
                <p className="text-[11px] text-slate-500">Selected series</p>
                <p className="truncate text-xs font-semibold text-navy-900">{selectedName}</p>
              </div>
              {forecastLoading && <InlineLoading label="Training…" />}
            </div>
          </div>
          {forecastError && <p className="mt-3 text-xs text-red-600">{forecastError}</p>}
        </CardBody>
      </Card>

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total historical sales"
          value={formatNumber(summary.total_units, 1)}
          icon={Database}
          tone="brand"
          hint={`${formatNumber(summary.history_days)} days · all categories`}
        />
        <StatCard
          label="Average daily units"
          value={formatNumber(summary.average_daily_units, 2)}
          icon={Activity}
          tone="blue"
          hint="Across the full history"
        />
        <StatCard
          label="Last 7 actual sales"
          value={formatNumber(summary.last_7_units, 1)}
          icon={BarChart3}
          tone="slate"
          hint={`${formatPercent(summary.change_7_pct)} vs previous 7 days`}
        />
        <StatCard
          label="7-day forecast (selected)"
          value={forecast ? formatNumber(forecast.summary.total_7, 1) : '—'}
          icon={TrendingUp}
          tone="green"
          hint={forecast ? `Avg ${formatNumber(forecast.summary.average_daily_7, 2)} units/day` : 'Waiting for forecast'}
        />
        <StatCard
          label="30-day forecast (selected)"
          value={forecast ? formatNumber(forecast.summary.total_30, 1) : '—'}
          icon={CalendarDays}
          tone="amber"
          hint={forecast ? `Avg ${formatNumber(forecast.summary.average_daily_30, 2)} units/day` : 'Waiting for forecast'}
        />
        <StatCard
          label="Selected model"
          value={forecast ? forecast.best_model : '—'}
          icon={Layers}
          tone="brand"
          hint="Lowest validation RMSE"
        />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Historical sales trend" subtitle="Total units sold per month across all categories">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analysis.monthly_totals} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="historyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={palette.navy} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={palette.navy} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="month" tick={axisStyle} tickLine={false} axisLine={false} minTickGap={36} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="units" name="Units sold" stroke={palette.navy} strokeWidth={2} fill="url(#historyFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title={`Actual vs predicted · ${selectedName}`}
          subtitle={forecast ? `${forecast.validation.test_days} most recent days held out chronologically` : 'Holdout details pending'}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecast?.validation_rows || []} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="date" tick={axisStyle} tickFormatter={formatShortDate} tickLine={false} axisLine={false} minTickGap={26} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="actual" name="Actual" stroke={palette.navy} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="predicted" name={forecast?.best_model || 'Predicted'} stroke={palette.brand} strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="History and 30-day forecast" subtitle="Last 30 actual days followed by predicted demand">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedHistory} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="date" tick={axisStyle} tickFormatter={formatShortDate} tickLine={false} axisLine={false} minTickGap={26} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="actual" name="Actual" stroke={palette.navy} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="forecast" name="Forecast" stroke={palette.brand} strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Category comparison" subtitle="Total units sold per ATC category in the full history">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryChart} layout="vertical" margin={{ top: 8, right: 24, left: 6, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} horizontal={false} />
              <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="category" width={58} tick={{ ...axisStyle, fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="units" name="Units sold" radius={[0, 5, 5, 0]} maxBarSize={18}>
                {categoryChart.map((item) => (
                  <Cell key={item.category} fill={item.selected ? palette.brand : palette.navy} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weekday seasonality" subtitle="Average daily units by day of week (all categories)">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={seasonality} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="day" tick={axisStyle} tickLine={false} axisLine={false} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="average_units" name="Avg units" fill={palette.sky} radius={[5, 5, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Model performance" subtitle="Holdout RMSE — lower is better">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={forecast?.model_comparison || []} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="model" tick={{ ...axisStyle, fontSize: 9 }} tickLine={false} axisLine={false} interval={0} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="RMSE" name="RMSE" radius={[5, 5, 0, 0]} maxBarSize={48}>
                {(forecast?.model_comparison || []).map((item, index) => (
                  <Cell key={item.model} fill={item.selected ? palette.brand : modelColors[index % modelColors.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Model comparison" subtitle="Chronological split · MAE / RMSE / MAPE" />
          <DataTable
            dense
            rowKey={(row) => row.model}
            columns={[
              {
                key: 'model',
                label: 'Model',
                render: (row) => (
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    {row.model} {row.selected && <Badge tone="brand">best</Badge>}
                  </span>
                ),
              },
              { key: 'mae', label: 'MAE', render: (row) => formatNumber(row.MAE, 2) },
              { key: 'rmse', label: 'RMSE', render: (row) => formatNumber(row.RMSE, 2) },
              { key: 'mape', label: 'MAPE', render: (row) => (row.MAPE === null ? '—' : `${formatNumber(row.MAPE, 1)}%`) },
            ]}
            rows={forecast?.model_comparison || []}
          />
          {forecast && (
            <CardBody className="border-t border-slate-100">
              <p className="text-[11px] leading-relaxed text-slate-500">{forecast.selection_reason}</p>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Trained on {formatNumber(forecast.validation.train_days)} days, validated on {formatNumber(forecast.validation.test_days)} days from {forecast.validation.test_start}.
              </p>
            </CardBody>
          )}
        </Card>

        <Card>
          <CardHeader title="Data quality" subtitle="Checks performed on salesdaily.csv" />
          <CardBody className="space-y-3 text-xs text-slate-600">
            <QualityRow label="Rows in file" value={formatNumber(quality.rows_in_file)} />
            <QualityRow label="Date range" value={`${quality.date_min} → ${quality.date_max}`} />
            <QualityRow label="Granularity" value={quality.granularity} />
            <QualityRow label="Missing values" value={formatNumber(missingValues)} />
            <QualityRow label="Duplicate dates" value={formatNumber(quality.duplicate_dates)} />
            <QualityRow label="Missing calendar days" value={formatNumber(quality.missing_calendar_days)} />
            <QualityRow label="Rows removed in cleaning" value={formatNumber(quality.rows_removed)} />
            <QualityRow
              label="Date fields consistent"
              value={consistent ? 'Yes' : 'No'}
              tone={consistent ? 'green' : 'red'}
            />
            <p className="border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400">
              Values are computed from the source file. Only the category codes present in the dataset are displayed.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Forecast context" subtitle="How these predictions were produced" />
          <CardBody className="space-y-3 text-xs leading-relaxed text-slate-600">
            <p>The selected forecast uses <span className="font-semibold text-slate-900">{forecast?.best_model || '—'}</span>, chosen by the lowest RMSE on unseen recent days.</p>
            {forecast && <p>Validation is chronological: the last {forecast.validation.test_days} days are held out, so no future data leaks into training.</p>}
            <p>MAPE ignores zero-sales days because percentage error is undefined there.</p>
            {(forecast?.notes || []).map((note) => (
              <p key={note} className="flex gap-2 text-[11px] text-slate-500">
                <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-brand-600" />
                {note}
              </p>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Next 7 days · date-wise forecast" subtitle={`Predicted units for ${selectedName}`} />
          <DataTable
            dense
            rowKey={(row) => row.date}
            columns={[
              { key: 'date', label: 'Date', render: (row) => <span className="font-medium text-slate-800">{row.date}</span> },
              { key: 'day', label: 'Day', render: (row) => row.day_name },
              { key: 'predicted', label: 'Predicted units', render: (row) => formatNumber(row.predicted, 2) },
            ]}
            rows={forecast?.forecast_7 || []}
          />
        </Card>

        <Card>
          <CardHeader title="Next 30 days · date-wise forecast" subtitle="Recursive daily predictions from the selected model" />
          <DataTable
            dense
            rowKey={(row) => row.date}
            columns={[
              { key: 'date', label: 'Date', render: (row) => <span className="font-medium text-slate-800">{row.date}</span> },
              { key: 'day', label: 'Day', render: (row) => row.day_name },
              { key: 'predicted', label: 'Predicted units', render: (row) => formatNumber(row.predicted, 2) },
            ]}
            rows={forecast?.forecast_30 || []}
          />
        </Card>
      </div>

      <p className="mt-5 text-[11px] text-slate-400">
        Source: {dataset.source_path} · Units are sales quantities from the dataset · Forecasts are decision support only.
      </p>
    </div>
  )
}

function QualityRow({ label, value, tone = 'slate' }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right font-medium ${tone === 'green' ? 'text-emerald-600' : tone === 'red' ? 'text-red-600' : 'text-slate-800'}`}>
        {value}
      </span>
    </div>
  )
}
