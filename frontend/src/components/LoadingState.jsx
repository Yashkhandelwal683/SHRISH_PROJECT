import { Card } from './Card'

export function LoadingState({ rows = 4, label = 'Loading data…' }) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-2 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
        {label}
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    </Card>
  )
}

export function InlineLoading({ label = 'Working…' }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
      {label}
    </span>
  )
}
