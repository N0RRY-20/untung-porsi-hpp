import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { AppHeader } from '#/components/layout/app-header'
import { MarginStatus } from '#/components/resep/margin-status'
import { formatMargin, formatRupiah } from '#/features/kalkulator/format'
import { getResep } from '#/features/resep/storage'
import { compareResepDetails } from '#/features/resep/summary'
import type { ResepComparison, ResepListItem } from '#/features/resep/types'

export const Route = createFileRoute('/resep/bandingkan')({
  validateSearch: (search: Record<string, unknown>) => ({
    a: typeof search.a === 'string' ? search.a : '',
    b: typeof search.b === 'string' ? search.b : '',
  }),
  component: ResepComparisonPage,
})

function ResepComparisonPage() {
  const { a, b } = Route.useSearch()
  const [comparison, setComparison] = useState<ResepComparison | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    setComparison(null)
    setError(null)
    try {
      setComparison(compareResepDetails(getResep(a), getResep(b)))
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Gagal memuat perbandingan resep.',
      )
    }
  }, [a, b, reloadKey])

  return (
    <div className="min-h-screen text-foreground">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
        <header>
          <Link
            to="/resep"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-muted-foreground no-underline hover:text-foreground"
          >
            ← Kembali ke resep
          </Link>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Bandingkan resep
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Lihat HPP, untung per porsi, dan margin berdampingan.
          </p>
        </header>

        {error ? (
          <section className="rounded-3xl border border-destructive/30 bg-card p-6 text-center">
            <p className="text-sm font-semibold text-destructive" role="alert">
              {error}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              className="mt-4 min-h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground"
            >
              Coba lagi
            </button>
          </section>
        ) : comparison === null ? (
          <ComparisonSkeleton />
        ) : !comparison.a || !comparison.b ? (
          <section className="rounded-3xl border border-border bg-card p-6 text-center">
            <h2 className="text-lg font-bold text-foreground">
              Resep tidak ditemukan
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Salah satu resep mungkin sudah dihapus atau tautannya tidak valid.
            </p>
            <Link
              to="/resep"
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline"
            >
              Kembali ke resep
            </Link>
          </section>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
            <ComparisonPanel
              recipe={comparison.a}
              other={comparison.b}
              side="a"
            />
            <ComparisonPanel
              recipe={comparison.b}
              other={comparison.a}
              side="b"
            />
          </div>
        )}
      </main>
    </div>
  )
}

function ComparisonSkeleton() {
  return (
    <section
      className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2"
      aria-label="Memuat perbandingan resep"
    >
      {[0, 1].map((index) => (
        <div
          key={index}
          className="min-h-80 animate-pulse rounded-3xl border border-border bg-card p-5"
          role="status"
        >
          <span className="sr-only">Memuat perbandingan…</span>
          <div className="h-6 w-1/2 rounded bg-muted" />
          <div className="mt-6 h-48 rounded-2xl bg-muted/70" />
          <div className="mt-5 h-11 rounded-xl bg-muted/70" />
        </div>
      ))}
    </section>
  )
}

function ComparisonPanel({
  recipe,
  other,
  side,
}: {
  recipe: ResepListItem
  other: ResepListItem
  side: 'a' | 'b'
}) {
  const profitLabel = compareLabel(recipe.profit, other.profit)
  const marginLabel = compareLabel(recipe.margin, other.margin)

  return (
    <article className="min-w-0 rounded-3xl border border-border/80 bg-card p-4 shadow-sm sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--palm)]">
        Resep {side.toUpperCase()}
      </p>
      <h2 className="mt-2 break-words text-2xl font-extrabold tracking-tight text-foreground">
        {recipe.nama}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {recipe.jumlahPorsi} porsi
      </p>

      <dl className="mt-5 flex flex-col divide-y divide-border/70 rounded-2xl bg-muted/30 px-4">
        <MetricRow
          label="HPP per porsi"
          value={recipe.hpp === null ? '—' : formatRupiah(recipe.hpp)}
        />
        <MetricRow
          label="Harga jual"
          value={
            recipe.hargaJual === null ? '—' : formatRupiah(recipe.hargaJual)
          }
        />
        <MetricRow
          label="Untung per porsi"
          value={recipe.profit === null ? '—' : formatRupiah(recipe.profit)}
          comparison={profitLabel}
        />
        <MetricRow
          label="Margin"
          value={recipe.margin === null ? '—' : formatMargin(recipe.margin)}
          comparison={marginLabel}
        />
        <MetricRow
          label="Saran harga"
          value={
            recipe.recommendedPrice === null
              ? '—'
              : formatRupiah(recipe.recommendedPrice)
          }
        />
      </dl>

      <div className="mt-4">
        <MarginStatus profit={recipe.profit} margin={recipe.margin} />
      </div>
      <Link
        to="/kalkulator"
        search={{ resep: recipe.id }}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-border px-4 text-sm font-bold text-foreground no-underline hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Buka di kalkulator
      </Link>
    </article>
  )
}

function compareLabel(
  value: number | null,
  other: number | null,
): string | undefined {
  if (value === null || other === null) return undefined
  if (value > other) return 'Lebih tinggi'
  if (value < other) return 'Lebih rendah'
  return 'Sama tinggi'
}

function MetricRow({
  label,
  value,
  comparison,
}: {
  label: string
  value: string
  comparison?: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-left text-sm font-extrabold text-foreground sm:text-right">
        {value}
        {comparison && (
          <span className="ml-2 block text-xs font-bold text-[var(--palm)] sm:inline">
            {comparison}
          </span>
        )}
      </dd>
    </div>
  )
}
