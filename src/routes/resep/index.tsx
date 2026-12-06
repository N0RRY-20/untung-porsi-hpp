import { useCallback, useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Sparkles } from 'lucide-react'

import { AiGate } from '#/components/ai/ai-gate'
import { AppHeader } from '#/components/layout/app-header'
import { BandingkanBar } from '#/components/resep/bandingkan-bar'
import { ResepCard } from '#/components/resep/resep-card'
import {
  RESEP_STORAGE_EVENT,
  RESEP_STORAGE_KEY,
  deleteResep,
  listResep,
} from '#/features/resep/storage'
import { summarizeResep } from '#/features/resep/summary'
import type { ResepListItem } from '#/features/resep/types'

export const Route = createFileRoute('/resep/')({ component: ResepIndexPage })

function ResepIndexPage() {
  const [recipes, setRecipes] = useState<ResepListItem[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const reloadRecipes = useCallback(() => {
    try {
      setRecipes(listResep().map(summarizeResep))
      setLoadError(null)
    } catch (error) {
      setRecipes(null)
      setLoadError(
        error instanceof Error ? error.message : 'Gagal memuat resep.',
      )
    }
  }, [])

  useEffect(() => {
    reloadRecipes()

    function handleStorageChange(event: StorageEvent) {
      if (event.key === null || event.key === RESEP_STORAGE_KEY) {
        reloadRecipes()
      }
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener(RESEP_STORAGE_EVENT, reloadRecipes)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener(RESEP_STORAGE_EVENT, reloadRecipes)
    }
  }, [reloadRecipes])

  function selectRecipe(id: string, checked: boolean) {
    setSelectedIds((current) => {
      if (checked) return current.length < 2 ? [...current, id] : current
      return current.filter((selectedId) => selectedId !== id)
    })
  }

  function handleDelete(id: string) {
    setDeletingId(id)
    setDeleteError(null)
    try {
      const result = deleteResep(id)
      if (!result.ok) {
        setDeleteError('Resep tidak ditemukan atau sudah dihapus.')
        return
      }
      setSelectedIds((current) =>
        current.filter((selectedId) => selectedId !== id),
      )
      reloadRecipes()
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Gagal menghapus resep.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen text-foreground">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              to="/kalkulator"
              search={{ resep: undefined }}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-muted-foreground no-underline hover:text-foreground"
            >
              ← Kembali ke kalkulator
            </Link>
            <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Resep tersimpan
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Buka kembali, ubah, atau bandingkan hitungan resep kamu.
            </p>
          </div>
          <Link
            to="/kalkulator"
            search={{ resep: undefined }}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Buat resep
          </Link>
        </header>

        <aside className="rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          Data resep tersimpan di browser ini saja. Siapa pun yang dapat
          menggunakan profil browser ini bisa melihat dan mengubahnya.
        </aside>

        {loadError ? (
          <section className="rounded-3xl border border-destructive/30 bg-card p-6 text-center">
            <h2 className="text-lg font-bold text-foreground">
              Gagal memuat resep
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
            <button
              type="button"
              onClick={reloadRecipes}
              className="mt-4 min-h-11 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground"
            >
              Coba lagi
            </button>
          </section>
        ) : recipes === null ? (
          <ResepListSkeleton />
        ) : recipes.length === 0 ? (
          <section className="rounded-3xl border border-dashed border-border bg-card/70 px-5 py-12 text-center">
            <h2 className="text-xl font-bold text-foreground">
              Belum ada resep tersimpan
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
              Mulai dari contoh Croissant atau Es Kopi, lalu simpan resep untuk
              dibuka kembali kapan saja.
            </p>
            <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/kalkulator"
                search={{ resep: undefined }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:opacity-90"
              >
                Mulai dari contoh
              </Link>
              <AiGate
                variant="inline"
                title="Atau bikinin resep dengan AI"
                description="Sebut nama menu dan jumlah porsi untuk membuat draft resep otomatis."
                ctaLabel="Aktifkan AI"
              >
                <Link
                  to="/kalkulator"
                  search={{ aksi: 'sulap' }}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--chip-line)] bg-[var(--sand)] px-5 text-sm font-bold text-[var(--sea-ink)] no-underline hover:opacity-90"
                >
                  <Sparkles aria-hidden="true" className="size-4" />
                  <span>✨ Bikinin resep dengan AI</span>
                </Link>
              </AiGate>
            </div>
          </section>
        ) : (
          <>
            {deleteError && (
              <p
                className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive"
                role="alert"
              >
                {deleteError}
              </p>
            )}
            <div className="flex flex-col gap-4">
              {recipes.map((recipe) => (
                <ResepCard
                  key={recipe.id}
                  resep={recipe}
                  selected={selectedIds.includes(recipe.id)}
                  selectionDisabled={
                    selectedIds.length >= 2 && !selectedIds.includes(recipe.id)
                  }
                  deleting={deletingId === recipe.id}
                  onSelect={selectRecipe}
                  onDelete={handleDelete}
                />
              ))}
            </div>
            {selectedIds.length > 0 && (
              <BandingkanBar selectedIds={selectedIds} />
            )}
          </>
        )}
      </main>
    </div>
  )
}

function ResepListSkeleton() {
  return (
    <section className="flex flex-col gap-4" aria-label="Memuat resep">
      {[0, 1].map((index) => (
        <div
          key={index}
          className="min-h-48 animate-pulse rounded-3xl border border-border bg-card p-5"
          role="status"
        >
          <span className="sr-only">Memuat resep…</span>
          <div className="h-5 w-1/3 rounded bg-muted" />
          <div className="mt-4 h-16 rounded-2xl bg-muted/70" />
          <div className="mt-4 h-11 rounded-xl bg-muted/70" />
        </div>
      ))}
    </section>
  )
}
