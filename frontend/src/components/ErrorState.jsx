import { AlertTriangle } from 'lucide-react'
import { Card } from './Card'

export default function ErrorState({ message = 'Unable to load data', onRetry }) {
  return (
    <Card className="p-8 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle size={20} />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-navy-900">{message}</h3>
      <p className="mt-1 text-xs text-slate-500">Check the connection or try again.</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="secondary-button mt-4">
          Try again
        </button>
      )}
    </Card>
  )
}
