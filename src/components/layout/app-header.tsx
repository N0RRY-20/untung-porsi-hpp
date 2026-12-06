import { Link, useRouterState } from '@tanstack/react-router'
import {
  Bot,
  Calculator,
  CheckCircle2,
  FolderOpen,
  Settings,
  Sparkles,
} from 'lucide-react'
import { useAiConfig } from '#/features/ai/config'

const navItems = [
  {
    to: '/kalkulator' as const,
    label: 'Kalkulator',
    Icon: Calculator,
    match: (pathname: string) => pathname.startsWith('/kalkulator'),
  },
  {
    to: '/resep' as const,
    label: 'Resep',
    Icon: FolderOpen,
    match: (pathname: string) => pathname.startsWith('/resep'),
  },
  {
    to: '/asisten' as const,
    label: 'Asisten',
    Icon: Bot,
    match: (pathname: string) => pathname.startsWith('/asisten'),
  },
]

export function AppHeader() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const { isActive } = useAiConfig()
  const isSettingsActive = pathname.startsWith('/pengaturan-ai')

  return (
    <header className="border-b border-border/75 bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl text-base font-extrabold tracking-tight text-foreground no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className="inline-flex size-8 items-center justify-center rounded-lg bg-[var(--sand)] text-[var(--lagoon-deep)]"
              aria-hidden="true"
            >
              <Sparkles className="size-4" />
            </span>
            <span>
              Untung<span className="text-[var(--palm)]">Porsi</span>
            </span>
          </Link>

          <Link
            to="/pengaturan-ai"
            aria-current={isSettingsActive ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-bold no-underline transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden ${
              isActive
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {isActive ? (
              <CheckCircle2 aria-hidden="true" className="size-3.5" />
            ) : (
              <Settings aria-hidden="true" className="size-3.5" />
            )}
            <span>{isActive ? 'AI Aktif' : 'AI Off'}</span>
          </Link>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
        >
          {navItems.map(({ to, label, Icon, match }) => {
            const active = match(pathname)
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold no-underline transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none sm:text-sm ${
                  active
                    ? 'bg-[var(--sand)] text-[var(--sea-ink)] shadow-xs'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span>{label}</span>
              </Link>
            )
          })}

          <Link
            to="/pengaturan-ai"
            aria-current={isSettingsActive ? 'page' : undefined}
            className={`hidden min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold no-underline transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex ${
              isSettingsActive
                ? 'border-[var(--lagoon-deep)] bg-[var(--sand)] text-[var(--sea-ink)]'
                : isActive
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70'
                  : 'border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            {isActive ? (
              <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
            ) : (
              <Settings aria-hidden="true" className="size-3.5 shrink-0" />
            )}
            <span>{isActive ? 'AI Aktif' : 'Pengaturan AI (Off)'}</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}
