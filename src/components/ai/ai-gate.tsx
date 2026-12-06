import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'
import { useAiConfig } from '#/features/ai/config'
import { AiBadge } from './ai-badge'

export function AiGate({
  children,
  title = 'Fitur AI belum aktif',
  description = 'Pakai kunci API Gemini milikmu sendiri untuk mengaktifkan asisten ini. Gratis dipakai langsung di browsermu.',
  ctaLabel = 'Aktifkan AI',
  variant = 'card',
}: {
  children: ReactNode
  title?: string
  description?: string
  ctaLabel?: string
  variant?: 'card' | 'inline'
}) {
  const { isActive } = useAiConfig()

  if (isActive) {
    return <>{children}</>
  }

  if (variant === 'inline') {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <AiBadge />
            <p className="text-xs font-bold text-foreground">{title}</p>
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
        <Link
          to="/pengaturan-ai"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--chip-line)] bg-card px-3.5 text-xs font-bold text-[var(--lagoon-deep)] no-underline shadow-xs transition hover:bg-[var(--sand)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <KeyRound aria-hidden="true" className="size-3.5" />
          <span>{ctaLabel}</span>
        </Link>
      </div>
    )
  }

  return (
    <section className="rounded-3xl border border-dashed border-border bg-card/85 p-5 shadow-xs sm:p-6">
      <AiBadge />
      <h2 className="mt-3 text-lg font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <Link
        to="/pengaturan-ai"
        className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline shadow-xs transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <KeyRound aria-hidden="true" className="size-4" />
        <span>{ctaLabel}</span>
      </Link>
    </section>
  )
}
