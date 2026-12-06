import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Camera, Loader2, RefreshCw, TriangleAlert } from 'lucide-react'
import { callAiAction } from '#/features/ai/client'
import { getEffectiveVisionModel, useAiConfig } from '#/features/ai/config'
import { compressReceiptImage } from '#/features/ai/image'
import { sanitizeScanStrukResult } from '#/features/ai/parse'
import type { ScanStrukOutput } from '#/features/ai/schemas'
import type {
  SanitizedScanStrukResult,
  UsulanBahanItem,
} from '#/features/ai/types'
import { AiBadge } from './ai-badge'
import { AiGate } from './ai-gate'
import { UsulanBahan } from './usulan-bahan'

type ScanState =
  | { kind: 'idle' }
  | { kind: 'loading'; label: string }
  | { kind: 'error'; message: string }
  | { kind: 'review'; result: SanitizedScanStrukResult }

export function ScanStrukPanel({
  onApplyItems,
}: {
  onApplyItems: (items: UsulanBahanItem[]) => void
}) {
  const { config } = useAiConfig()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<ScanState>({ kind: 'idle' })
  const [appliedInfo, setAppliedInfo] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setAppliedInfo(null)
    setState({ kind: 'loading', label: 'Memperkecil foto struk…' })

    try {
      const compressed = await compressReceiptImage(file)
      setState({ kind: 'loading', label: 'Membaca struk…' })

      const visionModel = getEffectiveVisionModel(config)
      const rawOutput = await callAiAction<ScanStrukOutput>({
        action: 'scan-struk',
        model: visionModel,
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
      })

      const sanitized = sanitizeScanStrukResult(rawOutput)
      if (sanitized.items.length === 0) {
        const reason =
          sanitized.catatan ??
          sanitized.rejectedNotes.at(0) ??
          'Tidak ada item bahan yang terbaca jelas dari foto ini.'
        setState({
          kind: 'error',
          message: `${reason} Coba foto ulang yang lebih terang atau isi manual di bawah.`,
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
            : 'Gagal membaca struk. Coba lagi atau isi manual.',
      })
    }
  }

  function handleConfirm() {
    if (state.kind !== 'review') return
    const selected = state.result.items.filter((item) => item.selected)
    if (selected.length === 0) return
    onApplyItems(selected)
    setState({ kind: 'idle' })
    setAppliedInfo(
      `${selected.length} bahan dari struk ditambahkan ke daftar. Cek kembali jumlah yang dipakai di resep ya.`,
    )
  }

  return (
    <div className="mt-4">
      <AiGate
        variant="inline"
        title="Scan foto struk belanja"
        description="Ambil atau pilih foto struk agar bahan dan harganya terisi lebih cepat."
        ctaLabel="Aktifkan AI"
      >
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--chip-line)] bg-[var(--sand)]/35 p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <AiBadge helperText="AI membaca strukmu, kamu yang memutuskan" />
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Foto diproses sekali saja dan tidak disimpan di mana pun.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={state.kind === 'loading'}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--chip-line)] bg-card px-4 text-sm font-bold text-[var(--sea-ink)] shadow-xs transition hover:bg-accent disabled:opacity-60"
            >
              {state.kind === 'loading' ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Camera aria-hidden="true" className="size-4" />
              )}
              <span>
                {state.kind === 'loading' ? state.label : 'Scan struk'}
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(event) => void handleFileChange(event)}
              hidden
            />
          </div>

          {state.kind === 'loading' && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-card px-3 py-2 text-xs font-semibold text-foreground"
            >
              <Loader2
                aria-hidden="true"
                className="size-4 shrink-0 animate-spin text-[var(--lagoon-deep)]"
              />
              <span>{state.label}</span>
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
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-rose-50"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" />
                <span>Coba lagi</span>
              </button>
            </div>
          )}

          {appliedInfo && state.kind === 'idle' && (
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900"
            >
              {appliedInfo}
            </p>
          )}

          {state.kind === 'review' && (
            <UsulanBahan
              mode="scan-struk"
              items={state.result.items}
              onItemsChange={(nextItems) =>
                setState({
                  kind: 'review',
                  result: { ...state.result, items: nextItems },
                })
              }
              rejectedNotes={state.result.rejectedNotes}
              catatan={state.result.catatan}
              confirmLabel="Tambahkan ke bahan"
              onConfirm={handleConfirm}
              onCancel={() => setState({ kind: 'idle' })}
            />
          )}
        </div>
      </AiGate>
    </div>
  )
}
