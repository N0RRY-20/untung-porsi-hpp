import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { callAiAction } from '#/features/ai/client'
import { useAiConfig } from '#/features/ai/config'
import { sanitizeSulapResepResult } from '#/features/ai/parse'
import type { SulapResepOutput } from '#/features/ai/schemas'
import type {
  SanitizedSulapResepResult,
  UsulanBahanItem,
  UsulanBiayaLainItem,
} from '#/features/ai/types'
import { AiBadge } from './ai-badge'
import { AiGate } from './ai-gate'
import { UsulanBahan } from './usulan-bahan'

export type SulapDraftPayload = {
  nama: string
  jumlahPorsi: string
  bahan: UsulanBahanItem[]
  biayaLain: UsulanBiayaLainItem[]
}

type SulapState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'review'; result: SanitizedSulapResepResult }

export function SulapResepPanel({
  defaultOpen = false,
  hasExistingFormInput,
  onApplyDraft,
}: {
  defaultOpen?: boolean
  hasExistingFormInput: boolean
  onApplyDraft: (draft: SulapDraftPayload) => void
}) {
  const { config } = useAiConfig()
  const [open, setOpen] = useState(defaultOpen)
  const [recipeName, setRecipeName] = useState('')
  const [servings, setServings] = useState('10')
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOverwrite, setConfirmOverwrite] = useState(false)
  const [state, setState] = useState<SulapState>({ kind: 'idle' })

  useEffect(() => {
    if (defaultOpen) {
      setOpen(true)
    }
  }, [defaultOpen])

  async function generateDraft() {
    const trimmedName = recipeName.trim()
    const parsedServings = Number(servings)

    if (!trimmedName) {
      setFormError('Isi nama resep dulu (mis. Croissant Mentega).')
      return
    }
    if (!Number.isInteger(parsedServings) || parsedServings <= 0) {
      setFormError('Jumlah porsi harus berupa bilangan bulat lebih dari 0.')
      return
    }

    setFormError(null)
    setConfirmOverwrite(false)
    setState({ kind: 'loading' })

    try {
      const rawOutput = await callAiAction<SulapResepOutput>({
        action: 'sulap-resep',
        model: config.textModel,
        namaResep: trimmedName,
        jumlahPorsi: parsedServings,
      })
      const sanitized = sanitizeSulapResepResult(rawOutput)
      if (sanitized.bahan.length === 0) {
        setState({
          kind: 'error',
          message:
            'AI belum menghasilkan daftar bahan dengan satuan yang sesuai. Coba lagi atau isi manual.',
        })
        return
      }
      setState({ kind: 'review', result: sanitized })
    } catch (error) {
      setState({
        kind: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Gagal menyusun draft resep. Coba lagi atau isi manual.',
      })
    }
  }

  function handleConfirmApply() {
    if (state.kind !== 'review') return
    if (hasExistingFormInput && !confirmOverwrite) {
      setConfirmOverwrite(true)
      return
    }

    const selectedBahan = state.result.bahan.filter((item) => item.selected)
    const selectedBiaya = state.result.biayaLain.filter((cost) => cost.selected)
    if (selectedBahan.length === 0) return

    onApplyDraft({
      nama: state.result.nama || recipeName.trim(),
      jumlahPorsi: state.result.jumlahPorsi || servings,
      bahan: selectedBahan,
      biayaLain: selectedBiaya,
    })
    setState({ kind: 'idle' })
    setConfirmOverwrite(false)
    setOpen(false)
  }

  return (
    <section className="rounded-3xl border border-border/80 bg-card/90 p-4 shadow-sm sm:p-5">
      <AiGate
        variant="inline"
        title="Bikinin draft resep pakai AI"
        description="Ketik nama menu dan jumlah porsi — AI siapkan perkiraan bahan & biaya operasional untuk kamu periksa."
        ctaLabel="Aktifkan AI"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <AiBadge helperText="AI mengusulkan draft resep awal, kamu yang memeriksa dan mengisi harga asli" />
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Cocok untuk mulai cepat tanpa mengetik bahan satu per satu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--chip-line)] bg-[var(--sand)] px-4 text-sm font-bold text-[var(--sea-ink)] shadow-xs transition hover:opacity-90"
            >
              <Sparkles aria-hidden="true" className="size-4" />
              <span>{open ? 'Tutup Bikinin resep' : '✨ Bikinin resep'}</span>
            </button>
          </div>

          {open && (
            <div className="flex flex-col gap-3 border-t border-border/70 pt-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-end">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-semibold text-foreground">
                    Mau bikin resep apa?
                  </span>
                  <input
                    type="text"
                    value={recipeName}
                    onChange={(event) => setRecipeName(event.target.value)}
                    placeholder="Contoh: Croissant mentega"
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>

                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-semibold text-foreground">
                    Jumlah porsi
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={servings}
                    onChange={(event) => setServings(event.target.value)}
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => void generateDraft()}
                  disabled={state.kind === 'loading'}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-60"
                >
                  {state.kind === 'loading' ? (
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <Sparkles aria-hidden="true" className="size-4" />
                  )}
                  <span>
                    {state.kind === 'loading' ? 'Menyusun…' : 'Buat draft'}
                  </span>
                </button>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-destructive"
                >
                  {formError}
                </p>
              )}

              {state.kind === 'loading' && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-xs font-semibold text-foreground"
                >
                  <Loader2
                    aria-hidden="true"
                    className="size-4 shrink-0 animate-spin text-[var(--lagoon-deep)]"
                  />
                  <span>Menyusun draft resep…</span>
                </div>
              )}

              {state.kind === 'error' && (
                <div
                  role="alert"
                  className="flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2">
                    <TriangleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <span>{state.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void generateDraft()}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-rose-50"
                  >
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    <span>Coba lagi</span>
                  </button>
                </div>
              )}

              {state.kind === 'review' && (
                <div className="flex flex-col gap-2">
                  {confirmOverwrite && (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-950"
                    >
                      Kalkulator saat ini sudah ada isiannya. Tekan{' '}
                      <strong>&ldquo;Ya, ganti isi kalkulator&rdquo;</strong> di
                      bawah jika yakin ingin menimpa form dengan draft ini.
                    </div>
                  )}
                  <UsulanBahan
                    mode="sulap-resep"
                    items={state.result.bahan}
                    onItemsChange={(nextBahan) =>
                      setState({
                        kind: 'review',
                        result: { ...state.result, bahan: nextBahan },
                      })
                    }
                    otherCosts={state.result.biayaLain}
                    onOtherCostsChange={(nextCosts) =>
                      setState({
                        kind: 'review',
                        result: { ...state.result, biayaLain: nextCosts },
                      })
                    }
                    rejectedNotes={state.result.rejectedNotes}
                    missingCoreCosts={state.result.missingCoreCosts}
                    catatan={state.result.catatan}
                    confirmLabel={
                      confirmOverwrite
                        ? 'Ya, ganti isi kalkulator'
                        : 'Masukkan ke kalkulator'
                    }
                    onConfirm={handleConfirmApply}
                    onCancel={() => {
                      setState({ kind: 'idle' })
                      setConfirmOverwrite(false)
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </AiGate>
    </section>
  )
}
