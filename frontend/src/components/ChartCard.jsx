import { Card, CardHeader } from './Card'

export default function ChartCard({ title, subtitle, action, children, className = '' }) {
  return (
    <Card className={className}>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div className="h-72 px-2 pb-4 pt-5">{children}</div>
    </Card>
  )
}
