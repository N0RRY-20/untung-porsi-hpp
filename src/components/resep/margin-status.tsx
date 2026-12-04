export function MarginStatus({
  profit,
  margin,
}: {
  profit: number | null
  margin: number | null
}) {
  if (profit === null || margin === null) {
    return (
      <span className="inline-flex min-h-8 items-center rounded-full border border-border bg-muted/50 px-3 text-xs font-bold text-muted-foreground">
        Harga jual belum diisi
      </span>
    )
  }

  let label: string
  let className: string
  if (profit < 0) {
    label = 'Rugi'
    className = 'border-rose-200 bg-rose-50 text-rose-800'
  } else if (margin >= 30) {
    label = 'Margin sehat'
    className = 'border-emerald-200 bg-emerald-50 text-emerald-800'
  } else if (margin >= 10) {
    label = 'Margin tipis'
    className = 'border-amber-200 bg-amber-50 text-amber-900'
  } else {
    label = 'Untung tipis'
    className = 'border-rose-200 bg-rose-50 text-rose-800'
  }

  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-bold ${className}`}
    >
      {label}
    </span>
  )
}
