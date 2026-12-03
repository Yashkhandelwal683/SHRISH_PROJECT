import { NavLink } from 'react-router-dom'
import { BarChart3, Database, Layers3, ShieldCheck, TrendingUp, X } from 'lucide-react'

const navigation = [
  {
    section: 'Dataset',
    items: [
      { to: '/', label: 'Overview', icon: TrendingUp },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/model-lab', label: 'Model lab', icon: Layers3 },
    ],
  },
  {
    section: 'Provenance',
    items: [{ to: '/data-quality', label: 'Data quality', icon: ShieldCheck }],
  },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Database size={19} />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900">MediPlan</p>
              <p className="text-[11px] text-slate-500">Dataset Forecasting</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 lg:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {navigation.map((group) => (
            <div key={group.section} className="mb-6">
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {group.section}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`
                    }
                  >
                    <item.icon size={18} strokeWidth={1.9} />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <p className="text-xs font-semibold text-slate-700">Single data source</p>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Every view uses computed results from salesdaily.csv.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
