import { Inbox } from 'lucide-react'
import { Card } from './Card'

export default function EmptyState({ title = 'Nothing to show', description }) {
  return (
    <Card className="p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Inbox size={20} />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-navy-900">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
    </Card>
  )
}
