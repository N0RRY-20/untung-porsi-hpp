import { Link } from '@tanstack/react-router'

export function BandingkanBar({ selectedIds }: { selectedIds: string[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <p className="text-sm font-semibold text-foreground">
        {selectedIds.length === 2
          ? '2 resep dipilih'
          : selectedIds.length === 1
            ? 'Pilih satu resep lagi untuk dibandingkan'
            : 'Pilih hingga 2 resep'}
      </p>
      {selectedIds.length === 2 ? (
        <Link
          to="/resep/bandingkan"
          search={{ a: selectedIds[0], b: selectedIds[1] }}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Bandingkan (2)
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="min-h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground opacity-50"
        >
          Bandingkan (2)
        </button>
      )}
    </div>
  )
}
