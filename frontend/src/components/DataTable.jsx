export default function DataTable({ columns, rows, rowKey, emptyText = 'No records found', onRowClick, dense = false }) {
  if (!rows.length) {
    return (
      <div className="px-5 py-12 text-center text-sm text-slate-500">{emptyText}</div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse">
        <thead className="bg-slate-50/80">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`table-header ${column.className || ''}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr
              key={rowKey ? rowKey(row) : row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition ${onRowClick ? 'cursor-pointer hover:bg-slate-50' : 'hover:bg-slate-50/60'}`}
            >
              {columns.map((column) => (
                <td key={column.key} className={`table-cell ${dense ? 'py-2.5' : ''} ${column.className || ''}`}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
