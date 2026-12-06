import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  fetchServerSentEvents,
  sessionStoragePersistence,
  useChat,
} from '@tanstack/ai-react'
import {
  ArrowRight,
  Bot,
  Check,
  Loader2,
  PlusCircle,
  RefreshCw,
  Send,
  Square,
  TriangleAlert,
  Wrench,
  X,
} from 'lucide-react'
import { AiBadge } from '#/components/ai/ai-badge'
import { AiGate } from '#/components/ai/ai-gate'
import { AppHeader } from '#/components/layout/app-header'
import { aiByok, useAiConfig } from '#/features/ai/config'
import { translateAiError } from '#/features/ai/errors'
import { consumeRateLimit } from '#/features/ai/rate-limit'
import { createAsistenClientTools } from '#/features/ai/tools/client'
import { formatMargin, formatRupiah } from '#/features/kalkulator/format'
import { calculate } from '#/features/kalkulator/hitung'
import type { CalculatorForm } from '#/features/kalkulator/types'
import { getResep } from '#/features/resep/storage'
import { summarizeResep } from '#/features/resep/summary'
import type { ResepPayload } from '#/features/resep/types'
import { validateResepPayload } from '#/features/resep/validation'

export const Route = createFileRoute('/asisten')({
  head: () => ({
    meta: [
      { title: 'Asisten AI — UntungPorsi' },
      {
        name: 'description',
        content:
          'Tanya jawab tentang HPP, margin, dan perbandingan resep tersimpanmu.',
      },
    ],
  }),
  component: AsistenPage,
})

const QUICK_PROMPTS = [
  'Resep mana yang paling untung?',
  'Cek margin semua resep tersimpanku',
  'Bandingkan dua resep tersimpanku',
] as const

const TOOL_LABELS: Record<string, string> = {
  daftar_resep: 'Melihat daftar resep tersimpan',
  detail_resep: 'Membaca rincian resep',
  hitung_kalkulator: 'Menghitung HPP & margin secara lokal',
  bandingkan_resep: 'Membandingkan dua resep',
  ringkasan_share: 'Menyiapkan teks ringkasan resep',
  cari_resep: 'Mencari resep tersimpan',
  simpan_resep: 'Menyiapkan usulan simpan resep baru',
  ubah_resep: 'Menyiapkan usulan perubahan resep',
  muat_resep_ke_form: 'Menyiapkan buka resep di kalkulator',
}

function payloadToForm(payload: ResepPayload): CalculatorForm {
  return {
    recipeName: payload.nama,
    servings: String(payload.jumlahPorsi),
    ingredients: payload.bahan.map((item, index) => ({
      id: `preview-bahan-${index}`,
      name: item.nama,
      usedAmount: String(item.dipakai),
      usedUnit: item.satuanDipakai,
      purchasePrice: String(item.hargaBeli),
      purchaseAmount: String(item.jumlahBeli),
      purchaseUnit: item.satuanBeli,
    })),
    otherCosts: payload.biayaLain.map((item, index) => ({
      id: `preview-biaya-${index}`,
      name: item.nama,
      amountPerServing: String(item.nominalPerPorsi),
    })),
    salePrice: payload.hargaJual === null ? '' : String(payload.hargaJual),
    targetMargin: String(payload.targetMargin),
  }
}

function AsistenPage() {
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6 sm:py-8">
        <AiGate
          title="Aktifkan Asisten AI dulu ya"
          description="Asisten chat bisa membaca resep tersimpanmu, membandingkan margin, dan membantu simulasi harga. Masukkan kunci API Gemini milikmu untuk memulai."
          ctaLabel="Aktifkan AI di Pengaturan"
        >
          <AsistenChatPanel />
        </AiGate>
      </main>
    </div>
  )
}

function AsistenChatPanel() {
  const { config } = useAiConfig()
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [rateLimitError, setRateLimitError] = useState<string | null>(null)
  const [pendingOpenRecipeId, setPendingOpenRecipeId] = useState<string | null>(
    null,
  )
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const onOpenInCalculator = useCallback((id: string) => {
    setPendingOpenRecipeId(id)
  }, [])

  const connection = useMemo(() => fetchServerSentEvents('/api/ai/chat'), [])
  const persistence = useMemo(
    () =>
      sessionStoragePersistence({
        keyPrefix: 'untungporsi:asisten:',
      }),
    [],
  )
  const tools = useMemo(
    () => createAsistenClientTools({ onOpenInCalculator }),
    [onOpenInCalculator],
  )
  const forwardedProps = useMemo(
    () => ({ model: config.textModel }),
    [config.textModel],
  )

  const {
    messages,
    sendMessage,
    isLoading,
    error,
    stop,
    clear,
    reload,
    interrupts,
    resuming,
  } = useChat<typeof tools>({
    threadId: 'untungporsi-asisten-v1',
    connection,
    byok: aiByok,
    byokProvider: () => 'gemini',
    forwardedProps,
    persistence,
    tools,
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, interrupts.length, isLoading])

  useEffect(() => {
    if (!pendingOpenRecipeId || isLoading) return
    const targetId = pendingOpenRecipeId
    setPendingOpenRecipeId(null)
    void navigate({ to: '/kalkulator', search: { resep: targetId } })
  }, [pendingOpenRecipeId, isLoading, navigate])

  async function handleSendText(rawText: string) {
    const trimmed = rawText.trim()
    if (!trimmed || isLoading) return

    setRateLimitError(null)
    const rate = consumeRateLimit()
    if (!rate.allowed) {
      setRateLimitError(
        rate.message ??
          'Batas aman penggunaan AI per jam tercapai. Coba lagi sebentar lagi.',
      )
      return
    }

    setInput('')
    await sendMessage(trimmed)
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    void handleSendText(input)
  }

  function handleClearChat() {
    setRateLimitError(null)
    setPendingOpenRecipeId(null)
    clear()
  }

  const friendlyError = error
    ? translateAiError(undefined, 500, error.message)
    : null

  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="flex flex-col gap-3 rounded-3xl border border-border/80 bg-card/90 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0">
          <AiBadge helperText="Semua angka dihitung lokal; simpan/ubah data selalu butuh izinmu" />
          <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Asisten UntungPorsi
          </h1>
          <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
            Tanyakan kondisi resep tersimpan, simulasi harga jual, atau minta
            bantu rapikan resep.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          disabled={isLoading || (messages.length === 0 && !rateLimitError)}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-bold text-foreground transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PlusCircle aria-hidden="true" className="size-4" />
          <span>Chat baru</span>
        </button>
      </header>

      <section
        aria-label="Percakapan dengan asisten"
        className="flex flex-1 flex-col gap-3 rounded-3xl border border-border/80 bg-card/75 p-4 shadow-xs sm:p-5"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <span
              className="inline-flex size-12 items-center justify-center rounded-2xl bg-[var(--sand)] text-[var(--lagoon-deep)]"
              aria-hidden="true"
            >
              <Bot className="size-6" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-foreground">
              Mau cek resep yang mana hari ini?
            </h2>
            <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground sm:text-sm">
              Pilih pertanyaan cepat di bawah atau ketik langsung pertanyaanmu.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => void handleSendText(question)}
                  className="min-h-10 rounded-full border border-[var(--chip-line)] bg-card px-3.5 py-2 text-xs font-bold text-[var(--sea-ink)] shadow-xs transition hover:bg-[var(--sand)]/70"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((message) => {
              const isUser = message.role === 'user'
              const textParts = message.parts.filter(
                (part) => part.type === 'text' && part.content.trim() !== '',
              )
              const toolParts = message.parts.filter(
                (part) => part.type === 'tool-call',
              )

              if (textParts.length === 0 && toolParts.length === 0) {
                return null
              }

              return (
                <div
                  key={message.id}
                  className={`flex flex-col gap-1.5 ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="px-1 text-[11px] font-bold text-muted-foreground">
                    {isUser ? 'Kamu' : 'Asisten'}
                  </span>

                  {!isUser && toolParts.length > 0 && (
                    <div className="flex max-w-full flex-wrap gap-1.5">
                      {toolParts.map((part) => {
                        const label =
                          TOOL_LABELS[part.name] ?? `Memproses ${part.name}`
                        return (
                          <span
                            key={part.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"
                          >
                            <Wrench aria-hidden="true" className="size-3" />
                            <span>{label}</span>
                          </span>
                        )
                      })}
                    </div>
                  )}

                  {textParts.map((part, index) => {
                    if (part.type !== 'text') return null
                    return (
                      <div
                        key={`${message.id}-text-${index}`}
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 whitespace-pre-wrap break-words sm:max-w-[82%] ${
                          isUser
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border/80 bg-background text-foreground shadow-xs'
                        }`}
                      >
                        {part.content}
                      </div>
                    )
                  })}
                </div>
              )
            })}

            {isLoading && (
              <div
                role="status"
                className="inline-flex w-fit items-center gap-2 rounded-2xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold text-muted-foreground"
              >
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                <span>Asisten sedang menyiapkan jawaban…</span>
              </div>
            )}
          </div>
        )}

        {interrupts.length > 0 && (
          <div className="flex flex-col gap-3 pt-2">
            {interrupts.map((interrupt) => {
              if (interrupt.kind !== 'tool-approval') return null
              return (
                <ToolApprovalCard
                  key={interrupt.id}
                  toolName={interrupt.toolName}
                  originalArgs={interrupt.originalArgs}
                  disabled={resuming}
                  onApprove={() => interrupt.resolveInterrupt(true)}
                  onDeny={() => interrupt.resolveInterrupt(false)}
                />
              )
            })}
          </div>
        )}

        {pendingOpenRecipeId && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950">
            <span>Resep siap dibuka di kalkulator.</span>
            <Link
              to="/kalkulator"
              search={{ resep: pendingOpenRecipeId }}
              className="inline-flex items-center gap-1 font-bold text-emerald-900 underline"
            >
              <span>Buka sekarang</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        )}

        {(rateLimitError || friendlyError) && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <span>{rateLimitError ?? friendlyError}</span>
            </div>
            {!rateLimitError && error && (
              <button
                type="button"
                onClick={() => void reload()}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-rose-50"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" />
                <span>Coba lagi</span>
              </button>
            )}
          </div>
        )}

        <div ref={messagesEndRef} />
      </section>

      <form
        onSubmit={handleSubmit}
        className="sticky bottom-3 z-10 flex items-end gap-2 rounded-2xl border border-border bg-card/95 p-2.5 shadow-md backdrop-blur"
      >
        <label htmlFor="asisten-chat-input" className="sr-only">
          Tulis pertanyaan untuk asisten
        </label>
        <textarea
          id="asisten-chat-input"
          rows={1}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              void handleSendText(input)
            }
          }}
          disabled={isLoading || resuming}
          placeholder="Tanya resep, hitungan HPP, atau saran harga…"
          className="max-h-32 min-h-11 flex-1 resize-y rounded-xl bg-transparent px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/75"
        />

        {isLoading ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-sm font-bold text-foreground hover:bg-accent"
          >
            <Square aria-hidden="true" className="size-3.5" />
            <span>Stop</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim() || resuming}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send aria-hidden="true" className="size-4" />
            <span>Kirim</span>
          </button>
        )}
      </form>
    </div>
  )
}

function ToolApprovalCard({
  toolName,
  originalArgs,
  disabled,
  onApprove,
  onDeny,
}: {
  toolName: 'simpan_resep' | 'ubah_resep' | 'muat_resep_ke_form'
  originalArgs: unknown
  disabled: boolean
  onApprove: () => void
  onDeny: () => void
}) {
  if (toolName === 'simpan_resep') {
    const validation = validateResepPayload(originalArgs)
    const calc = validation.ok
      ? calculate(payloadToForm(validation.payload))
      : null

    return (
      <section className="rounded-2xl border-2 border-[var(--chip-line)] bg-[var(--foam)] p-4 shadow-sm">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--lagoon-deep)]">
          Konfirmasi simpan resep baru
        </p>

        {validation.ok ? (
          <div className="mt-2 space-y-2 text-xs text-foreground sm:text-sm">
            <p className="font-bold">
              {validation.payload.nama} ({validation.payload.jumlahPorsi} porsi)
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-4">
              <PreviewMetric
                label="HPP / porsi"
                value={
                  calc?.hpp !== null && calc?.hpp !== undefined
                    ? formatRupiah(calc.hpp)
                    : '—'
                }
              />
              <PreviewMetric
                label="Harga jual"
                value={
                  validation.payload.hargaJual !== null
                    ? formatRupiah(validation.payload.hargaJual)
                    : 'Belum diisi'
                }
              />
              <PreviewMetric
                label="Untung / porsi"
                value={
                  calc?.profit !== null && calc?.profit !== undefined
                    ? formatRupiah(calc.profit)
                    : '—'
                }
              />
              <PreviewMetric
                label="Margin"
                value={
                  calc?.margin !== null && calc?.margin !== undefined
                    ? formatMargin(calc.margin)
                    : '—'
                }
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Terdiri dari {validation.payload.bahan.length} bahan dan{' '}
              {validation.payload.biayaLain.length} biaya lain.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs font-semibold text-destructive">
            Usulan data belum lengkap: {validation.message}
          </p>
        )}

        <ApprovalActions
          disabled={disabled}
          onApprove={onApprove}
          onDeny={onDeny}
        />
      </section>
    )
  }

  if (toolName === 'ubah_resep') {
    const record =
      typeof originalArgs === 'object' && originalArgs !== null
        ? (originalArgs as { id?: unknown; payload?: unknown })
        : {}
    const id = typeof record.id === 'string' ? record.id : ''
    const existing = id ? getResep(id) : null
    const oldSummary = existing ? summarizeResep(existing) : null
    const validation = validateResepPayload(record.payload)
    const newCalc = validation.ok
      ? calculate(payloadToForm(validation.payload))
      : null

    return (
      <section className="rounded-2xl border-2 border-[var(--chip-line)] bg-[var(--foam)] p-4 shadow-sm">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--lagoon-deep)]">
          Konfirmasi perubahan resep
        </p>

        {validation.ok ? (
          <div className="mt-2 space-y-2 text-xs">
            <p className="text-sm font-bold text-foreground">
              {existing ? existing.nama : 'Resep tersimpan'}
            </p>
            <div className="divide-y divide-border rounded-xl border border-border bg-card px-3">
              <DiffRow
                label="Nama"
                before={existing?.nama ?? '—'}
                after={validation.payload.nama}
              />
              <DiffRow
                label="Porsi"
                before={existing ? `${existing.jumlahPorsi} porsi` : '—'}
                after={`${validation.payload.jumlahPorsi} porsi`}
              />
              <DiffRow
                label="HPP / porsi"
                before={
                  oldSummary?.hpp !== null && oldSummary?.hpp !== undefined
                    ? formatRupiah(oldSummary.hpp)
                    : '—'
                }
                after={
                  newCalc?.hpp !== null && newCalc?.hpp !== undefined
                    ? formatRupiah(newCalc.hpp)
                    : '—'
                }
              />
              <DiffRow
                label="Harga jual"
                before={
                  existing?.hargaJual !== null &&
                  existing?.hargaJual !== undefined
                    ? formatRupiah(existing.hargaJual)
                    : 'Kosong'
                }
                after={
                  validation.payload.hargaJual !== null
                    ? formatRupiah(validation.payload.hargaJual)
                    : 'Kosong'
                }
              />
              <DiffRow
                label="Jumlah bahan"
                before={existing ? `${existing.bahan.length} bahan` : '—'}
                after={`${validation.payload.bahan.length} bahan`}
              />
              <DiffRow
                label="Biaya lain"
                before={existing ? `${existing.biayaLain.length} item` : '—'}
                after={`${validation.payload.biayaLain.length} item`}
              />
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs font-semibold text-destructive">
            Usulan perubahan tidak valid: {validation.message}
          </p>
        )}

        <ApprovalActions
          disabled={disabled}
          onApprove={onApprove}
          onDeny={onDeny}
        />
      </section>
    )
  }

  const openId =
    typeof originalArgs === 'object' &&
    originalArgs !== null &&
    'id' in originalArgs &&
    typeof originalArgs.id === 'string'
      ? originalArgs.id
      : ''
  const targetRecipe = openId ? getResep(openId) : null

  return (
    <section className="rounded-2xl border-2 border-[var(--chip-line)] bg-[var(--foam)] p-4 shadow-sm">
      <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--lagoon-deep)]">
        Konfirmasi buka di kalkulator
      </p>
      <p className="mt-1.5 text-sm text-foreground">
        Buka resep{' '}
        <strong>{targetRecipe ? targetRecipe.nama : openId || 'ini'}</strong> di
        halaman kalkulator?
      </p>
      <ApprovalActions
        disabled={disabled}
        onApprove={onApprove}
        onDeny={onDeny}
      />
    </section>
  )
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words text-xs font-extrabold text-foreground sm:text-sm">
        {value}
      </p>
    </div>
  )
}

function DiffRow({
  label,
  before,
  after,
}: {
  label: string
  before: string
  after: string
}) {
  const changed = before !== after
  return (
    <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between">
      <span className="font-semibold text-muted-foreground">{label}</span>
      <span
        className={
          changed ? 'font-bold text-foreground' : 'text-muted-foreground'
        }
      >
        {before} → {after}
      </span>
    </div>
  )
}

function ApprovalActions({
  disabled,
  onApprove,
  onDeny,
}: {
  disabled: boolean
  onApprove: () => void
  onDeny: () => void
}) {
  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
      <button
        type="button"
        onClick={onApprove}
        disabled={disabled}
        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs hover:opacity-90 disabled:opacity-50"
      >
        <Check aria-hidden="true" className="size-4" />
        <span>Setujui & Jalankan</span>
      </button>
      <button
        type="button"
        onClick={onDeny}
        disabled={disabled}
        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-bold text-foreground hover:bg-accent disabled:opacity-50"
      >
        <X aria-hidden="true" className="size-4" />
        <span>Tolak</span>
      </button>
    </div>
  )
}
