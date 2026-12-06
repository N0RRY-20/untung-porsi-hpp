import { useMemo, useState } from 'react'
import {
  Loader2,
  MessageSquareText,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react'
import { callAiAction } from '#/features/ai/client'
import { useAiConfig } from '#/features/ai/config'
import { sanitizeKonsultanResult } from '#/features/ai/parse'
import type { KonsultanOutput } from '#/features/ai/schemas'
import type {
  KonsultanBreakdownInput,
  SanitizedKonsultanResult,
} from '#/features/ai/types'
import type {
  CalculatorForm,
  CalculatorResult,
} from '#/features/kalkulator/types'
import { getStatusMargin } from '#/features/share/ringkasan'
import { AiBadge } from './ai-badge'
import { AiGate } from './ai-gate'

function buildBreakdownInput(
  form: CalculatorForm,
  result: CalculatorResult,
): KonsultanBreakdownInput | null {
  if (result.hpp === null) return null

  const servings = Number(form.servings)
  if (!Number.isInteger(servings) || servings <= 0) return null

  const bahanTerurutDesc = result.ingredients
    .filter(
      (item): item is typeof item & { cost: number } => item.cost !== null,
    )
    .map((item) => ({
      nama: item.name || 'Bahan tanpa nama',
      biayaTotal: item.cost,
      biayaPerPorsi: item.cost / servings,
    }))
    .sort((a, b) => b.biayaTotal - a.biayaTotal)

  const biayaLain = result.otherCosts
    .filter(
      (item): item is typeof item & { amountPerServing: number } =>
        item.amountPerServing !== null,
    )
    .map((item) => ({
      nama: item.name || 'Biaya lain',
      nominalPerPorsi: item.amountPerServing,
    }))

  const statusLabel =
    result.profit !== null && result.margin !== null
      ? getStatusMargin(result.profit, result.margin).label
      : null

  return {
    namaResep: form.recipeName.trim() || 'Resep tanpa nama',
    jumlahPorsi: servings,
    hpp: result.hpp,
    totalBahan: result.totalIngredients,
    totalBiayaLainPerPorsi: result.totalOtherPerServing,
    hargaJual: result.salePrice,
    untung: result.profit,
    margin: result.margin,
    targetMargin: result.targetMargin,
    saranHarga: result.recommendedPrice,
    statusLabel,
    bahanTerurutDesc,
    biayaLain,
  }
}

export function KonsultanUntungPanel({
  form,
  result,
}: {
  form: CalculatorForm
  result: CalculatorResult
}) {
  const { config } = useAiConfig()
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>(
    'idle',
  )
  const [analysis, setAnalysis] = useState<SanitizedKonsultanResult | null>(
    null,
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [analyzedSignature, setAnalyzedSignature] = useState<string | null>(
    null,
  )

  const breakdown = useMemo(
    () => buildBreakdownInput(form, result),
    [form, result],
  )
  const currentSignature = useMemo(
    () => (breakdown ? JSON.stringify(breakdown) : null),
    [breakdown],
  )

  if (!breakdown) {
    return null
  }

  const isLowMargin =
    result.profit !== null &&
    result.margin !== null &&
    (result.profit < 0 || result.margin < 30)

  const isStale =
    status === 'done' &&
    analyzedSignature !== null &&
    currentSignature !== null &&
    analyzedSignature !== currentSignature

  async function askConsultant() {
    if (!breakdown) return
    const snapshotSig = JSON.stringify(breakdown)
    setStatus('loading')
    setErrorMessage(null)

    try {
      const rawOutput = await callAiAction<KonsultanOutput>({
        action: 'konsultan',
        model: config.textModel,
        breakdown,
      })
      const sanitized = sanitizeKonsultanResult(rawOutput)
      setAnalysis(sanitized)
      setAnalyzedSignature(snapshotSig)
      setStatus('done')
    } catch (error) {
      setStatus('error')
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Gagal meminta analisis konsultan AI. Coba lagi.',
      )
    }
  }

  return (
    <div className="border-t border-border/80 px-5 py-5 sm:px-6">
      <AiGate
        variant="inline"
        title="Tanya konsultan AI"
        description="Cari tahu apa yang membuat untung tipis dan langkah perbaikannya."
        ctaLabel="Aktifkan AI"
      >
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-3.5 ${
            isLowMargin
              ? 'border-amber-300 bg-amber-50/60'
              : 'border-[var(--chip-line)] bg-[var(--sand)]/35'
          }`}
        >
          <div className="flex flex-col gap-2">
            <AiBadge helperText="AI membaca hitungan lokal di atas tanpa mengarang angka" />
            <button
              type="button"
              onClick={() => void askConsultant()}
              disabled={status === 'loading'}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-xs transition disabled:opacity-60 ${
                isLowMargin
                  ? 'bg-[var(--lagoon-deep)] text-white hover:opacity-95'
                  : 'border border-[var(--chip-line)] bg-card text-[var(--sea-ink)] hover:bg-accent'
              }`}
            >
              {status === 'loading' ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <MessageSquareText aria-hidden="true" className="size-4" />
              )}
              <span>
                {status === 'loading'
                  ? 'Menganalisis hitungan…'
                  : status === 'done'
                    ? 'Analisis ulang hitungan'
                    : '💬 Tanya konsultan AI'}
              </span>
            </button>
          </div>

          {status === 'error' && errorMessage && (
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
            >
              <div className="flex items-start gap-2">
                <TriangleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => void askConsultant()}
                className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-rose-50"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" />
                <span>Coba lagi</span>
              </button>
            </div>
          )}

          {status === 'done' && analysis && (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 text-sm leading-6 text-foreground">
              {isStale && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950">
                  Angka hitungan sudah berubah — tekan{' '}
                  <strong>Analisis ulang hitungan</strong> agar saran sesuai
                  angka terbaru.
                </p>
              )}
              <p className="text-xs leading-6 text-foreground sm:text-sm">
                {analysis.diagnosis}
              </p>
              {analysis.saran.length > 0 && (
                <div className="border-t border-border/70 pt-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--palm)]">
                    Langkah yang bisa dicoba
                  </p>
                  <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-xs leading-5 text-muted-foreground sm:text-sm">
                    {analysis.saran.map((item) => (
                      <li key={item} className="text-foreground">
                        {item}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </AiGate>
    </div>
  )
}
