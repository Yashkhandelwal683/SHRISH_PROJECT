import { Database, ExternalLink, Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'

const titles = {
  '/': ['Overview', 'Sales, forecasts and evaluation from salesdaily.csv'],
  '/analytics': ['Analytics', 'Category, seasonal and trend analysis of the dataset'],
  '/model-lab': ['Model lab', 'Train and compare models on each dataset category'],
  '/data-quality': ['Data quality', 'Source checks and the fields available in the dataset'],
}

export default function Topbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const [title, subtitle] = titles[pathname] || ['MediPlan', 'Dataset-driven forecasting']

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <div>
          <h1 className="text-base font-semibold text-navy-900 sm:text-lg">{title}</h1>
          <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:inline-flex">
          <Database size={13} />
          salesdaily.csv
        </span>
        <a
          href="/docs"
          target="_blank"
          rel="noreferrer"
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:inline-flex"
        >
          API docs
          <ExternalLink size={14} />
        </a>
      </div>
    </header>
  )
}
