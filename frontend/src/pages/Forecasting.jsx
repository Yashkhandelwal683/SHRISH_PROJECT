import { useEffect, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, CalendarDays, Layers, Play, TrendingUp } from 'lucide-react'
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

const horizons = [7, 30]

export default function Forecasting() {
  const { data: dataset, loading: datasetLoading, error: datasetError, refetch } = useApi(
    () => api.get(endpoints.realDataset),
    [],
  )
  const [category, setCategory] = useState('ALL')
  const [horizon, setHorizon] = useState(7)
  const [result, setResult] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState(null)

  useEffect(() => {
    if (!dataset) return undefined
    let active = true
    setGenerating(true)
    setGenerationError(null)
    api
      .post(endpoints.realForecast, { category, horizon_days: horizon })
      .then((value) => {
        if (active) setResult(value)
      })
      .catch((requestError) => {
        if (active) {
          setResult(null)
          setGenerationError(requestError.message)
        }
      })
      .finally(() => {
        if (active) setGenerating(false)
      })
    return () => {
      active = false
    }
  }, [dataset, category, horizon])

  if (datasetLoading && !dataset) return <LoadingState rows={5} label="Reading dataset metadata…" />
  if (datasetError && !dataset) return <ErrorState message={datasetError} onRetry={refetch} />
  if (!dataset) return null

  const forecastRows = result ? result.selected_forecast : []
  const validationRows = result ? result.validation_rows : []
  const combinedHistory = result
    ? [
        ...result.history.slice(-30).map((row) => ({ date: row.date, actual: row.actual, forecast: null })),
        ...forecastRows.map((row) => ({ date: row.date, actual: null, forecast: row.predicted })),
      ]
    : []
  const totalKey = horizon === 7 ? 'total_7' : 'total_30'
  const averageKey = horizon === 7 ? 'average_daily_7' : 'average_daily_30'
  const changeKey = horizon === 7 ? 'change_7_pct' : 'change_30_pct'
  const unavailable = result ? Object.entries(result.unavailable_models) : []

  return (
    <div>
      <PageHeader
        title="Model lab"
        subtitle={`${dataset.source_file} · ${dataset.categories.length} categories · ${dataset.date_min} to ${dataset.date_max}`}
        actions={<Badge tone="brand">{dataset.categories.length} real series</Badge>}
      />

      <Card className="mb-5">
        <CardBody className="border-b border-slate-100 py-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Category in dataset</span>
              <select className="input-field" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="ALL">ALL (sum of dataset categories)</option>
                {dataset.categories.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Horizon</span>
              <select className="input-field" value={horizon} onChange={(event) => setHorizon(Number(event.target.value))}>
                {horizons.map((days) => (
                  <option key={days} value={days}>
                    {days} days
                  </option>
                ))}
              </select>
            </label>
            <div className="flex h-[42px] items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-4 text-xs text-slate-600">
              {generating ? <InlineLoading label="Training…" /> : <Play size={15} className="text-brand-600" />}
              {!generating && 'Auto-generated on selection'}
            </div>
          </div>
          {generationError && <p className="mt-3 text-xs text-red-600">{generationError}</p>}
        </CardBody>
      </Card>

      {generating && !result ? (
        <LoadingState rows={5} label="Fitting models on the real series…" />
      ) : (
        result && (
          <>
            <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label={`${horizon}-day forecast · ${category}`}
                value={formatNumber(result.summary[totalKey], 1)}
                icon={TrendingUp}
                tone="brand"
                hint={`Average ${formatNumber(result.summary[averageKey], 2)} units/day`}
              />
              <StatCard
                label="Selected model"
                value={result.best_model}
                icon={Layers}
                tone="blue"
                hint="Lowest holdout RMSE"
              />
              <StatCard
                label="Validation RMSE"
                value={formatNumber(result.metrics[result.best_model].RMSE, 2)}
                icon={Activity}
                tone="amber"
                hint={`${result.validation.test_days} held-out days`}
              />
              <StatCard
                label="Change vs previous period"
                value={formatPercent(result.summary[changeKey])}
                icon={CalendarDays}
                tone="slate"
                hint="Forecast total vs actual prior period"
              />
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
              <ChartCard title="Actual vs predicted" subtitle="Chronological holdout, one-day-ahead recursive predictions">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={validationRows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="date" tick={axisStyle} tickFormatter={formatShortDate} tickLine={false} axisLine={false} minTickGap={26} />
                    <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="actual" name="Actual" stroke={palette.navy} strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="predicted" name={result.best_model} stroke={palette.brand} strokeWidth={2} strokeDasharray="5 4" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title={`History and ${horizon}-day forecast`} subtitle="Actual history followed by model predictions">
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
            </div>

            <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
              <Card>
                <CardHeader title="Model comparison" subtitle="Metrics from real holdout predictions" />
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
                  rows={result.model_comparison}
                />
                <CardBody className="border-t border-slate-100">
                  <p className="text-[11px] leading-relaxed text-slate-500">{result.selection_reason}</p>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Trained on {formatNumber(result.validation.train_days)} days · validated on {formatNumber(result.validation.test_days)} days from {result.validation.test_start}.
                  </p>
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Validation protocol" subtitle="How the reported numbers were produced" />
                <CardBody className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <p>{result.validation.method}.</p>
                  <p>Model ranking uses RMSE, then MAE, on the real held-out observations.</p>
                  <p>MAPE ignores zero-sales days because percentage error is undefined there.</p>
                  {result.notes.map((note) => (
                    <p key={note} className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                      {note}
                    </p>
                  ))}
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Unavailable models" subtitle="Models excluded for this series" />
                <CardBody className="space-y-3 text-xs text-slate-600">
                  {unavailable.length === 0 ? (
                    <p>All candidate models produced complete validation predictions.</p>
                  ) : (
                    unavailable.map(([name, reason]) => (
                      <div key={name} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                        <p className="font-medium text-slate-800">{name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{reason}</p>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            </div>

            <Card>
              <CardHeader title={`Next ${horizon} days · ${category}`} subtitle="Predicted units from the selected model" />
              <DataTable
                dense
                rowKey={(row) => row.date}
                columns={[
                  { key: 'date', label: 'Date', render: (row) => row.date },
                  { key: 'day', label: 'Day', render: (row) => row.day_name },
                  { key: 'predicted', label: 'Predicted units', render: (row) => formatNumber(row.predicted, 2) },
                ]}
                rows={forecastRows}
              />
            </Card>
          </>
        )
      )}
    </div>
  )
}
