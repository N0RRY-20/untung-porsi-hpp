import { Sparkles } from 'lucide-react'

export function AiBadge({
  helperText,
  className = '',
}: {
  helperText?: string
  className?: string
}) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--chip-line)] bg-[var(--sand)] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[var(--lagoon-deep)]">
        <Sparkles aria-hidden="true" className="size-3" />
        <span>AI</span>
      </span>
      {helperText && (
        <span className="text-xs text-muted-foreground">{helperText}</span>
      )}
    </span>
  )
}
