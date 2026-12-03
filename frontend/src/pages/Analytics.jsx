import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, BarChart3, CalendarDays, Database, TrendingUp } from 'lucide-react'
import api, { endpoints } from '../api/client'
import { Card, CardHeader } from '../components/Card'
import ChartCard from '../components/ChartCard'
import DataTable from '../components/DataTable'
import ErrorState from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { axisStyle, gridStroke, palette, tooltipStyle } from '../components/charts/chartTheme'
import { useApi } from '../hooks/useApi'
import { formatNumber, formatShortDate } from '../utils/format'

export default function Analytics() {
  const { data, loading, error, refetch } = useApi(() => api.get(endpoints.realAnalysis), [])

  if (loading && !data) return <LoadingState rows={6} label="Computing statistics from salesdaily.csv…" />
  if (error && !data) return <ErrorState message={error} onRetry={refetch} />
  if (!data) return null

  const { summary, monthly_totals, yearly_totals, category_totals, weekday_seasonality, month_seasonality, recent_history } = data

  return (
    <div>
      <PageHeader
        title="Dataset analytics"
        subtitle={`${summary.history_days} observed days · ${summary.date_min} to ${summary.date_max} · ${summary.category_count} category columns`}
        actions={<span className="text-xs text-slate-500">Source: {data.data_quality.source_file}</span>}
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total observed units" value={formatNumber(summary.total_units, 1)} icon={Database} tone="brand" hint="Sum of all daily category values" />
        <StatCard label="Average daily units" value={formatNumber(summary.average_daily_units, 2)} icon={Activity} tone="blue" hint="Across the full history" />
        <StatCard label="Peak day" value={formatNumber(summary.peak_units, 1)} icon={TrendingUp} tone="amber" hint={`Observed on ${summary.peak_date}`} />
        <StatCard label="Last 30 actual units" value={formatNumber(summary.last_30_units, 1)} icon={CalendarDays} tone="slate" hint={`Previous 30: ${formatNumber(summary.previous_30_units, 1)}`} />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Monthly totals" subtitle="Sum of all category units by calendar month">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly_totals} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={palette.brand} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={palette.brand} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="month" tick={axisStyle} tickLine={false} axisLine={false} minTickGap={36} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="units" name="Units" stroke={palette.brand} strokeWidth={2} fill="url(#analyticsFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Yearly totals" subtitle="Actual recorded totals per year in the file">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={yearly_totals} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="year" tick={axisStyle} tickLine={false} axisLine={false} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="units" name="Units" fill={palette.navy} radius={[5, 5, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Recent daily history" subtitle="Last 90 daily totals from the dataset">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={recent_history} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="date" tick={axisStyle} tickFormatter={formatShortDate} tickLine={false} axisLine={false} minTickGap={26} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="units" name="Units" stroke={palette.sky} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Category totals" subtitle="Total units recorded for each dataset column">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={category_totals} layout="vertical" margin={{ top: 8, right: 24, left: 6, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} horizontal={false} />
              <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="category" width={58} tick={{ ...axisStyle, fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="total_units" name="Units" radius={[0, 5, 5, 0]} maxBarSize={18}>
                {category_totals.map((item) => (
                  <Cell key={item.category} fill={palette.brand} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weekday averages" subtitle="Mean daily units for weekdays present in the file">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekday_seasonality} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="day" tick={{ ...axisStyle, fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="average_units" name="Avg units" fill={palette.violet} radius={[5, 5, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Month averages" subtitle="Mean daily units for months present in the file">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={month_seasonality} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="average_units" name="Avg units" fill={palette.amber} radius={[5, 5, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Card>
        <CardHeader title="Category breakdown" subtitle="Totals, shares and zero-sales days computed from the source columns" />
        <DataTable
          dense
          rowKey={(row) => row.category}
          columns={[
            { key: 'category', label: 'Category code', render: (row) => <span className="font-medium text-slate-800">{row.category}</span> },
            { key: 'total', label: 'Total units', render: (row) => formatNumber(row.total_units, 1) },
            { key: 'average', label: 'Avg / day', render: (row) => formatNumber(row.average_daily, 2) },
            { key: 'share', label: 'Share', render: (row) => (row.share_pct === null ? '—' : `${formatNumber(row.share_pct, 1)}%`) },
            { key: 'zero', label: 'Zero days', render: (row) => formatNumber(row.zero_days) },
          ]}
          rows={category_totals}
        />
      </Card>

      <p className="mt-5 flex items-center gap-2 text-[11px] text-slate-400">
        <BarChart3 size={13} />
        All values on this page are computed from {data.data_quality.source_path}.
      </p>
    </div>
  )
}
