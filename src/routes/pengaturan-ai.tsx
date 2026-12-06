import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Wifi,
} from 'lucide-react'
import { AiBadge } from '#/components/ai/ai-badge'
import { AppHeader } from '#/components/layout/app-header'
import { callAiAction } from '#/features/ai/client'
import {
  clearAiApiKey,
  saveAiApiKey,
  saveAiModels,
  useAiConfig,
} from '#/features/ai/config'
import {
  CURATED_GEMINI_MODELS,
  DEFAULT_GEMINI_MODEL,
} from '#/features/ai/models'
import type { AllowedGeminiModel } from '#/features/ai/models'
import {
  AI_RATE_LIMIT_EVENT,
  getRateLimitStatus,
} from '#/features/ai/rate-limit'
import type { RateLimitStatus } from '#/features/ai/rate-limit'
import type { PingOutput } from '#/features/ai/schemas'

export const Route = createFileRoute('/pengaturan-ai')({
  head: () => ({
    meta: [
      { title: 'Pengaturan AI — UntungPorsi' },
      {
        name: 'description',
        content:
          'Atur kunci API Gemini pribadi dan pilih model AI untuk UntungPorsi.',
      },
    ],
  }),
  component: PengaturanAiPage,
})

function PengaturanAiPage() {
  const { hydrated, config, isActive, refresh } = useAiConfig()
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [textModel, setTextModel] =
    useState<AllowedGeminiModel>(DEFAULT_GEMINI_MODEL)
  const [visionModel, setVisionModel] = useState<AllowedGeminiModel | null>(
    null,
  )
  const [showKey, setShowKey] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{
    kind: 'success' | 'info' | 'error'
    text: string
  } | null>(null)
  const [testState, setTestState] = useState<{
    status: 'idle' | 'loading' | 'success' | 'error'
    message: string | null
  }>({ status: 'idle', message: null })
  const [rateStatus, setRateStatus] = useState<RateLimitStatus | null>(null)

  useEffect(() => {
    if (!hydrated) return
    setApiKeyInput(config.apiKey)
    setTextModel(config.textModel)
    setVisionModel(config.visionModel)
  }, [hydrated, config.apiKey, config.textModel, config.visionModel])

  useEffect(() => {
    function updateRate() {
      setRateStatus(getRateLimitStatus())
    }
    updateRate()
    window.addEventListener(AI_RATE_LIMIT_EVENT, updateRate)
    return () => window.removeEventListener(AI_RATE_LIMIT_EVENT, updateRate)
  }, [])

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    setSaveMessage(null)

    try {
      saveAiModels({ textModel, visionModel })
      const trimmedKey = apiKeyInput.trim()

      if (trimmedKey.length > 0) {
        await saveAiApiKey(trimmedKey)
        refresh()
        setSaveMessage({
          kind: 'success',
          text: 'Pengaturan AI tersimpan di browser ini. Fitur AI sudah aktif.',
        })
      } else {
        refresh()
        setSaveMessage({
          kind: 'info',
          text: 'Pilihan model disimpan. Isi kunci API Gemini jika ingin mengaktifkan fitur AI.',
        })
      }
    } catch (error) {
      setSaveMessage({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Gagal menyimpan pengaturan AI.',
      })
    }
  }

  async function handleTestConnection() {
    setSaveMessage(null)
    const candidateKey = apiKeyInput.trim() || config.apiKey.trim()
    if (!candidateKey) {
      setTestState({
        status: 'error',
        message: 'Masukkan kunci API Gemini dulu sebelum mengetes koneksi.',
      })
      return
    }

    setTestState({ status: 'loading', message: 'Menguji koneksi ke Gemini…' })

    try {
      await callAiAction<PingOutput>(
        { action: 'ping', model: textModel },
        { apiKeyOverride: candidateKey },
      )
      setRateStatus(getRateLimitStatus())
      setTestState({
        status: 'success',
        message: 'Koneksi berhasil! Kunci Gemini aktif dan siap dipakai.',
      })
    } catch (error) {
      setRateStatus(getRateLimitStatus())
      setTestState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Gagal terhubung ke Gemini. Coba periksa kunci atau internetmu.',
      })
    }
  }

  async function handleClearKey() {
    setSaveMessage(null)
    setTestState({ status: 'idle', message: null })
    try {
      await clearAiApiKey()
      setApiKeyInput('')
      refresh()
      setSaveMessage({
        kind: 'info',
        text: 'Kunci API dihapus. Semua fitur AI kini nonaktif dan kalkulator tetap berjalan normal.',
      })
    } catch {
      setSaveMessage({
        kind: 'error',
        text: 'Gagal menghapus kunci API dari penyimpanan browser.',
      })
    }
  }

  const selectedModelMeta = CURATED_GEMINI_MODELS.find(
    (item) => item.id === textModel,
  )

  return (
    <div className="min-h-screen text-foreground">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
        <header>
          <AiBadge helperText="Kunci pribadi, kendali penuh di tanganmu" />
          <h1 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Pengaturan AI
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            Aktifkan asisten resep, scan foto struk, dan saran untung memakai
            kunci API Google Gemini milikmu sendiri.
          </p>
        </header>

        <section
          aria-live="polite"
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm ${
            isActive
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-border bg-card text-foreground'
          }`}
        >
          {isActive ? (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-emerald-700"
            />
          ) : (
            <KeyRound
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
            />
          )}
          <div className="min-w-0">
            <p className="font-bold">
              Status AI: {isActive ? 'Aktif' : 'Belum aktif (Off)'}
            </p>
            <p className="mt-0.5 text-xs leading-5 opacity-85">
              {isActive
                ? 'Kamu bisa memakai Scan Struk, Bikinin Resep, Konsultan Untung, dan Asisten Chat.'
                : 'Tanpa kunci API, kalkulator HPP dan penyimpanan resep tetap bekerja 100% secara manual.'}
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-border/80 bg-card/95 p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--chip-line)] bg-[var(--sand)]/45 p-3.5 text-xs leading-5 text-foreground">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-[var(--palm)]"
            />
            <p>
              <strong>Kunci API milikmu sendiri.</strong> Dipakai sekali per
              permintaan, tidak disimpan di server kami, tidak dibagikan.
            </p>
          </div>

          <form onSubmit={handleSave} className="mt-5 flex flex-col gap-5">
            <div>
              <label
                htmlFor="gemini-api-key"
                className="mb-1.5 block text-xs font-bold text-foreground"
              >
                Kunci API Google Gemini
              </label>
              <div className="flex h-11 items-center overflow-hidden rounded-xl border border-input bg-background shadow-xs focus-within:ring-2 focus-within:ring-ring">
                <input
                  id="gemini-api-key"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  value={apiKeyInput}
                  onChange={(event) => setApiKeyInput(event.target.value)}
                  placeholder="Tempel kunci API Gemini kamu (mis. AIza...)"
                  className="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Sembunyikan kunci' : 'Lihat kunci'}
                  className="inline-flex h-full items-center gap-1.5 border-l border-input px-3 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  {showKey ? (
                    <>
                      <EyeOff aria-hidden="true" className="size-4" />
                      <span>Tutup</span>
                    </>
                  ) : (
                    <>
                      <Eye aria-hidden="true" className="size-4" />
                      <span>Lihat</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="gemini-text-model"
                className="mb-1.5 block text-xs font-bold text-foreground"
              >
                Pilihan model AI utama (teks & foto struk)
              </label>
              <select
                id="gemini-text-model"
                value={textModel}
                onChange={(event) =>
                  setTextModel(event.target.value as AllowedGeminiModel)
                }
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold text-foreground shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {CURATED_GEMINI_MODELS.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}
                  </option>
                ))}
              </select>
              {selectedModelMeta && (
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {selectedModelMeta.description}
                </p>
              )}
            </div>

            <details className="rounded-2xl border border-border/80 bg-muted/25 p-3.5">
              <summary className="cursor-pointer text-xs font-bold text-foreground">
                Pengaturan lanjutan (opsional)
              </summary>
              <div className="mt-3">
                <label
                  htmlFor="gemini-vision-model"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Model khusus scan foto struk
                </label>
                <select
                  id="gemini-vision-model"
                  value={visionModel ?? ''}
                  onChange={(event) => {
                    const value = event.target.value
                    setVisionModel(
                      value === '' ? null : (value as AllowedGeminiModel),
                    )
                  }}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">
                    Ikuti model utama ({selectedModelMeta?.label ?? textModel})
                  </option>
                  {CURATED_GEMINI_MODELS.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  Semua model di daftar ini sudah mendukung baca foto struk.
                  Biarkan mengikuti model utama jika tidak perlu membedakan.
                </p>
              </div>
            </details>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <button
                type="submit"
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground shadow-xs transition hover:opacity-90"
              >
                Simpan pengaturan
              </button>
              <button
                type="button"
                onClick={() => void handleTestConnection()}
                disabled={testState.status === 'loading'}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--chip-line)] bg-[var(--sand)] px-4 text-sm font-bold text-[var(--sea-ink)] transition hover:opacity-90 disabled:opacity-60"
              >
                {testState.status === 'loading' ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <Wifi aria-hidden="true" className="size-4" />
                )}
                <span>Tes koneksi</span>
              </button>
              <button
                type="button"
                onClick={() => void handleClearKey()}
                disabled={!isActive && !apiKeyInput.trim()}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border px-4 text-sm font-bold text-destructive transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                <span>Hapus key</span>
              </button>
            </div>

            {saveMessage && (
              <p
                role={saveMessage.kind === 'error' ? 'alert' : 'status'}
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-5 ${
                  saveMessage.kind === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : saveMessage.kind === 'error'
                      ? 'border-destructive/30 bg-destructive/5 text-destructive'
                      : 'border-border bg-muted/40 text-foreground'
                }`}
              >
                {saveMessage.text}
              </p>
            )}

            {testState.status !== 'idle' && testState.message && (
              <div
                role={testState.status === 'error' ? 'alert' : 'status'}
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-5 ${
                  testState.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : testState.status === 'error'
                      ? 'border-destructive/30 bg-destructive/5 text-destructive'
                      : 'border-border bg-muted/40 text-foreground'
                }`}
              >
                {testState.status === 'success' ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                ) : testState.status === 'error' ? (
                  <TriangleAlert
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                ) : (
                  <Loader2
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 animate-spin"
                  />
                )}
                <span>{testState.message}</span>
              </div>
            )}
          </form>

          {rateStatus && (
            <p className="mt-4 border-t border-border/70 pt-3 text-xs text-muted-foreground">
              Pengaman kuota lokal: sudah terpakai{' '}
              <strong>
                {rateStatus.used} dari {rateStatus.limit}
              </strong>{' '}
              permintaan AI dalam 1 jam terakhir.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-border/80 bg-card/85 p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-extrabold text-foreground">
            Cara dapat kunci API Gemini (gratis di Google AI Studio)
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
            <li>
              Buka Google AI Studio lewat tombol di bawah, lalu masuk dengan
              akun Google kamu.
            </li>
            <li>
              Tekan tombol <strong>Create API key</strong> untuk membuat kunci
              baru (pilih proyek bawaan jika diminta).
            </li>
            <li>
              Salin kunci yang muncul, tempel di kolom atas, lalu tekan{' '}
              <strong>Simpan pengaturan</strong> dan{' '}
              <strong>Tes koneksi</strong>.
            </li>
          </ol>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-bold text-[var(--lagoon-deep)] no-underline hover:bg-accent"
          >
            <span>Buka Google AI Studio</span>
            <ExternalLink aria-hidden="true" className="size-4" />
          </a>
        </section>
      </main>
    </div>
  )
}
