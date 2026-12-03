import { Database, FileCheck2, Layers3, ShieldCheck } from 'lucide-react'
import api, { endpoints } from '../api/client'
import Badge from '../components/Badge'
import { Card, CardBody, CardHeader } from '../components/Card'
import DataTable from '../components/DataTable'
import ErrorState from '../components/ErrorState'
import { LoadingState } from '../components/LoadingState'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import { useApi } from '../hooks/useApi'
import { formatNumber } from '../utils/format'

const unavailableFields = [
  ['Medicine names and SKUs', 'The file has category codes only, so per-medicine views are not built.'],
  ['Prices and currency', 'No price or monetary column exists; turnover and cost cannot be calculated.'],
  ['Stock and inventory positions', 'On-hand, incoming and committed stock are absent; reorder advice is not implemented.'],
  ['Suppliers and lead times', 'No supplier or lead-time column exists.'],
  ['Batch numbers and expiry dates', 'No batch or expiry information exists; expiry and FEFO views are not implemented.'],
  ['Purchase orders', 'The dataset records historical sales only, not orders or suppliers.'],
]

export default function DataQuality() {
  const datasetRequest = useApi(() => api.get(endpoints.realDataset), [])
  const analysisRequest = useApi(() => api.get(endpoints.realAnalysis), [])

  if ((datasetRequest.loading || analysisRequest.loading) && (!datasetRequest.data || !analysisRequest.data)) {
    return <LoadingState rows={6} label="Reading source metadata and quality checks…" />
  }
  if (datasetRequest.error || analysisRequest.error) {
    return <ErrorState message={datasetRequest.error || analysisRequest.error} onRetry={datasetRequest.refetch} />
  }
  if (!datasetRequest.data || !analysisRequest.data) return null

  const dataset = datasetRequest.data
  const quality = analysisRequest.data.data_quality
  const missingRows = Object.entries(quality.missing_values).map(([column, count]) => ({
    column,
    missing: count,
  }))
  const consistencyRows = Object.entries(quality.derived_columns_consistent).map(([column, matches]) => ({
    column,
    result: matches === null ? 'Not checked' : matches ? 'Matches datum' : 'Does not match datum',
  }))

  return (
    <div>
      <PageHeader
        title="Data quality"
        subtitle={`${quality.source_file} · ${quality.date_min} to ${quality.date_max} · ${dataset.units}`}
        actions={<Badge tone="green">Dataset verified</Badge>}
      />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Rows in file" value={formatNumber(quality.rows_in_file)} icon={FileCheck2} tone="brand" hint="Before cleaning" />
        <StatCard label="Rows after cleaning" value={formatNumber(quality.rows_after_cleaning)} icon={Database} tone="blue" hint="Daily observations used" />
        <StatCard label="Category columns" value={formatNumber(dataset.categories.length)} icon={Layers3} tone="amber" hint={dataset.categories.join(', ')} />
        <StatCard label="Days covered" value={formatNumber(quality.days)} icon={ShieldCheck} tone="green" hint={quality.granularity} />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Source and schema" subtitle="Columns present in the file" />
          <CardBody className="space-y-3 text-xs text-slate-600">
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <span className="text-slate-500">Source path</span>
              <span className="text-right font-medium text-slate-800">{quality.source_path}</span>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <span className="text-slate-500">Date format</span>
              <span className="font-medium text-slate-800">{quality.date_format}</span>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <span className="text-slate-500">Date range</span>
              <span className="font-medium text-slate-800">{quality.date_min} → {quality.date_max}</span>
            </div>
            <div>
              <p className="mb-1.5 text-slate-500">All columns</p>
              <div className="flex flex-wrap gap-1.5">
                {quality.columns.map((column) => (
                  <Badge key={column} tone="slate">{column}</Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-slate-500">Sales category columns</p>
              <div className="flex flex-wrap gap-1.5">
                {quality.category_columns.map((column) => (
                  <Badge key={column} tone="brand">{column}</Badge>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Cleaning checks" subtitle="Counts measured on the source file" />
          <DataTable
            dense
            rowKey={(row) => row.label}
            columns={[
              { key: 'label', label: 'Check' },
              { key: 'value', label: 'Count', render: (row) => formatNumber(row.value) },
            ]}
            rows={[
              { label: 'Duplicate rows', value: quality.duplicate_rows },
              { label: 'Duplicate dates', value: quality.duplicate_dates },
              { label: 'Invalid dates', value: quality.invalid_dates },
              { label: 'Rows with invalid numbers', value: quality.invalid_numbers },
              { label: 'Rows with negative values', value: quality.negative_rows },
              { label: 'Missing calendar days', value: quality.missing_calendar_days },
              { label: 'Rows removed in cleaning', value: quality.rows_removed },
            ]}
          />
        </Card>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Missing values by column" subtitle="Calculated directly from the raw file" />
          <DataTable
            dense
            rowKey={(row) => row.column}
            columns={[
              { key: 'column', label: 'Column' },
              { key: 'missing', label: 'Missing', render: (row) => formatNumber(row.missing) },
            ]}
            rows={missingRows}
          />
        </Card>

        <Card>
          <CardHeader title="Derived column consistency" subtitle="Comparison against parsed datum values" />
          <DataTable
            dense
            rowKey={(row) => row.column}
            columns={[
              { key: 'column', label: 'Column' },
              { key: 'result', label: 'Result', render: (row) => <Badge tone={row.result === 'Matches datum' ? 'green' : 'slate'}>{row.result}</Badge> },
            ]}
            rows={consistencyRows}
          />
          <CardBody className="border-t border-slate-100">
            <p className="text-[11px] leading-relaxed text-slate-500">
              Hour is present in the source but is not used as a model feature because its recorded values are codes, not hour-of-day timestamps.
            </p>
          </CardBody>
        </Card>
      </div>

      <Card className="mb-5">
        <CardHeader title="Cleaning rules applied" subtitle="Deterministic steps used before analysis and training" />
        <CardBody className="space-y-2 text-xs text-slate-600">
          {quality.cleaning_actions.map((action) => (
            <p key={action} className="border-b border-slate-100 pb-2 last:border-0 last:pb-0">{action}</p>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Not available in this dataset" subtitle="Features intentionally not implemented" />
        <DataTable
          dense
          rowKey={(row) => row.feature}
          columns={[
            { key: 'feature', label: 'Feature', render: (row) => <span className="font-medium text-slate-800">{row.feature}</span> },
            { key: 'reason', label: 'Reason' },
          ]}
          rows={unavailableFields.map(([feature, reason]) => ({ feature, reason }))}
        />
      </Card>
    </div>
  )
}
