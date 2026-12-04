import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'

import { BandingkanBar } from '#/components/resep/bandingkan-bar'
import { ResepCard } from '#/components/resep/resep-card'
import { exportResepBackup, importResepBackup } from '#/features/resep/backup'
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
  const [backupStatus, setBackupStatus] = useState<{
    kind: 'success' | 'error' | 'working'
    message: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  function handleExport() {
    try {
      exportResepBackup()
      setBackupStatus({ kind: 'success', message: 'Cadangan JSON diunduh.' })
    } catch (error) {
      setBackupStatus({
        kind: 'error',
        message:
          error instanceof Error ? error.message : 'Gagal membuat cadangan.',
      })
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return

    setBackupStatus({ kind: 'working', message: 'Mengimpor cadangan…' })
    try {
      const result = await importResepBackup(file)
      reloadRecipes()
      setBackupStatus({
        kind: 'success',
        message: `${result.imported} resep diimpor, ${result.skipped} dilewati.`,
      })
    } catch (error) {
      setBackupStatus({
        kind: 'error',
        message:
          error instanceof Error ? error.message : 'Gagal mengimpor cadangan.',
      })
    } finally {
      input.value = ''
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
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

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={handleExport}
            className="min-h-11 rounded-xl border border-border px-4 text-sm font-bold text-foreground hover:bg-accent"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-11 rounded-xl border border-border px-4 text-sm font-bold text-foreground hover:bg-accent"
          >
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(event) => void handleImport(event)}
            hidden
          />
        </div>
        <div className="text-sm leading-6">
          <p className="text-muted-foreground">
            Data tersimpan di browser ini saja. Export rutin sebagai cadangan.
          </p>
          {backupStatus && (
            <p
              className={
                backupStatus.kind === 'error'
                  ? 'mt-1 font-semibold text-destructive'
                  : 'mt-1 font-semibold text-foreground'
              }
              role={backupStatus.kind === 'error' ? 'alert' : 'status'}
            >
              {backupStatus.message}
            </p>
          )}
        </div>
      </section>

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
          <Link
            to="/kalkulator"
            search={{ resep: undefined }}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground no-underline hover:opacity-90"
          >
            Mulai dari contoh
          </Link>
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
