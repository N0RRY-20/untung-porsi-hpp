import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'

import type { MarginTone } from '#/features/share/ringkasan'
import {
  createRingkasanLines,
  getStatusMargin,
} from '#/features/share/ringkasan'

type KartuRingkasanProps = {
  recipeName: string
  servings: string
  hpp: number | null
  salePrice: number | null
  profit: number | null
  margin: number | null
  targetMargin: number | null
  recommendedPrice: number | null
}

const statusClasses: Record<MarginTone, string> = {
  healthy: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  thin: 'border-amber-200 bg-amber-50 text-amber-900',
  risk: 'border-rose-200 bg-rose-50 text-rose-800',
}

export function KartuRingkasan({
  recipeName,
  servings,
  hpp,
  salePrice,
  profit,
  margin,
  targetMargin,
  recommendedPrice,
}: KartuRingkasanProps) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const resetCopiedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fallbackTextarea = useRef<HTMLTextAreaElement>(null)

  useEffect(
    () => () => {
      if (resetCopiedTimeout.current !== null) {
        clearTimeout(resetCopiedTimeout.current)
      }
    },
    [],
  )

  useEffect(() => {
    if (copyFailed) {
      fallbackTextarea.current?.focus()
      fallbackTextarea.current?.select()
    }
  }, [copyFailed])

  if (
    hpp === null ||
    salePrice === null ||
    profit === null ||
    margin === null ||
    recipeName.trim() === ''
  ) {
    return (
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-muted-foreground">
          Lengkapi nama resep dan harga jual untuk membuat kartu ringkasan.
        </p>
        <button
          type="button"
          disabled
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground opacity-50"
        >
          <Copy aria-hidden="true" className="size-4" />
          Salin ringkasan
        </button>
      </div>
    )
  }

  const summary = createRingkasanLines({
    recipeName,
    servings,
    hpp,
    salePrice,
    profit,
    margin,
    targetMargin,
    recommendedPrice,
  })
  const status = getStatusMargin(profit, margin)

  async function copySummary() {
    if (resetCopiedTimeout.current !== null) {
      clearTimeout(resetCopiedTimeout.current)
      resetCopiedTimeout.current = null
    }
    setCopied(false)
    setCopyFailed(false)

    try {
      const browserNavigator = Reflect.get(globalThis, 'navigator') as
        | { clipboard?: { writeText?: (text: string) => Promise<void> } }
        | undefined
      const clipboard = browserNavigator?.clipboard

      if (!clipboard || typeof clipboard.writeText !== 'function') {
        throw new Error('Clipboard API tidak tersedia.')
      }

      await clipboard.writeText(summary.text)
      setCopied(true)
      resetCopiedTimeout.current = setTimeout(() => {
        setCopied(false)
        resetCopiedTimeout.current = null
      }, 2000)
    } catch {
      setCopyFailed(true)
    }
  }

  return (
    <article className="w-full min-w-0 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Ringkasan resep
          </p>
          <h3 className="mt-1 break-words text-lg font-extrabold tracking-tight text-foreground">
            {summary.titleLine}
          </h3>
        </div>
        <span
          className={`inline-flex w-fit max-w-full items-center rounded-full border px-3 py-1 text-xs font-bold ${statusClasses[status.tone]}`}
        >
          {status.label}
        </span>
      </div>

      <div className="mt-5 min-w-0 border-t border-border pt-4">
        <p className="break-words text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
          {summary.hppLine}
        </p>
      </div>

      <div className="mt-4 flex min-w-0 flex-col gap-2 border-t border-border pt-4 text-sm">
        <p className="break-words font-semibold text-foreground">
          {summary.salePriceLine}
        </p>
        <p className="break-words font-semibold text-foreground">
          {summary.profitLine}
        </p>
        {summary.suggestionLine !== null && (
          <p className="break-words text-muted-foreground">
            {summary.suggestionLine}
          </p>
        )}
      </div>

      <div className="mt-5 flex min-w-0 flex-col gap-3 border-t border-border pt-4">
        <p className="text-sm font-extrabold tracking-tight text-foreground">
          {summary.footerLine}
        </p>
        <button
          type="button"
          onClick={copySummary}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {copied ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Copy aria-hidden="true" className="size-4" />
          )}
          {copyFailed
            ? 'Gagal menyalin'
            : copied
              ? 'Tersalin'
              : 'Salin ringkasan'}
        </button>
        {copyFailed && (
          <div className="min-w-0" aria-live="assertive">
            <p className="text-xs leading-5 text-destructive">
              Gagal menyalin. Pilih teks di bawah lalu salin secara manual.
            </p>
            <textarea
              ref={fallbackTextarea}
              readOnly
              aria-label="Ringkasan untuk disalin manual"
              value={summary.text}
              onFocus={(event) => event.currentTarget.select()}
              className="mt-2 min-h-28 w-full min-w-0 resize-y rounded-xl border border-input bg-background p-3 text-xs leading-5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        )}
      </div>
    </article>
  )
}
