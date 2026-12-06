import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
  TrendingDown,
  TriangleAlert,
} from 'lucide-react'

import { KonsultanUntungPanel } from '#/components/ai/konsultan-untung-panel'
import { ScanStrukPanel } from '#/components/ai/scan-struk-panel'
import { SulapResepPanel } from '#/components/ai/sulap-resep-panel'
import type { SulapDraftPayload } from '#/components/ai/sulap-resep-panel'
import { AppHeader } from '#/components/layout/app-header'
import type { UsulanBahanItem } from '#/features/ai/types'
import { calculate } from '#/features/kalkulator/hitung'
import {
  formatMargin,
  formatRupiah,
  formatTargetMargin,
  formatUnitPrice,
} from '#/features/kalkulator/format'
import { contohCroissant, contohEsKopi } from '#/features/kalkulator/contoh'
import { formToPayload, resepToForm } from '#/features/resep/mapping'
import { createResep, getResep, updateResep } from '#/features/resep/storage'
import type { ResepDetail } from '#/features/resep/types'
import type {
  CalculatorForm,
  IngredientInput,
  OtherCostInput,
} from '#/features/kalkulator/types'
import { KartuRingkasan } from '#/components/share/kartu-ringkasan'

export const Route = createFileRoute('/kalkulator')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { resep?: string; aksi?: 'sulap' } => ({
    ...(typeof search.resep === 'string' && search.resep.length > 0
      ? { resep: search.resep }
      : {}),
    ...(search.aksi === 'sulap' ? { aksi: 'sulap' as const } : {}),
  }),
  head: () => ({
    meta: [
      {
        title: 'Kalkulator HPP — UntungPorsi',
      },
      {
        name: 'description',
        content:
          'Hitung modal per porsi, untung, margin, dan saran harga jual resep.',
      },
    ],
  }),
  component: KalkulatorPage,
})

const units = ['g', 'kg', 'ml', 'l', 'pcs'] as const

function createBlankForm(): CalculatorForm {
  return {
    recipeName: '',
    servings: '10',
    ingredients: [createIngredient('bahan-1')],
    otherCosts: [],
    salePrice: '',
    targetMargin: '30',
  }
}

function createIngredient(id: string): IngredientInput {
  return {
    id,
    name: '',
    usedAmount: '',
    usedUnit: 'g',
    purchasePrice: '',
    purchaseAmount: '',
    purchaseUnit: 'g',
  }
}

function createOtherCost(id: string): OtherCostInput {
  return { id, name: '', amountPerServing: '' }
}

function copyForm(form: CalculatorForm): CalculatorForm {
  return {
    ...form,
    ingredients: form.ingredients.map((ingredient) => ({ ...ingredient })),
    otherCosts: form.otherCosts.map((cost) => ({ ...cost })),
  }
}

function KalkulatorPage() {
  const [form, setForm] = useState<CalculatorForm>(createBlankForm)
  const [loadedRecipe, setLoadedRecipe] = useState<ResepDetail | null>(null)
  const [recipeLoadStatus, setRecipeLoadStatus] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >('idle')
  const [loadError, setLoadError] = useState<string | null>(null)
  const nextRowNumber = useRef(1)
  const hydratedRecipeId = useRef<string | null | undefined>(undefined)
  const justCreatedRecipeId = useRef<string | null>(null)
  const [saveStatus, setSaveStatus] = useState<
    'idle' | 'saving' | 'saved' | 'updated' | 'error'
  >('idle')
  const [saveError, setSaveError] = useState<string | null>(null)
  const { resep: recipeId, aksi } = Route.useSearch()
  const navigate = useNavigate({ from: '/kalkulator' })
  const result = useMemo(() => calculate(form), [form])

  useEffect(() => {
    const requestedRecipeId = recipeId ?? null
    if (hydratedRecipeId.current === requestedRecipeId) return
    hydratedRecipeId.current = requestedRecipeId
    setLoadedRecipe(null)
    setLoadError(null)
    setSaveError(null)

    if (requestedRecipeId === null) {
      setRecipeLoadStatus('idle')
      setForm(createBlankForm())
      setSaveStatus('idle')
      return
    }

    setRecipeLoadStatus('loading')
    try {
      const detail = getResep(requestedRecipeId)
      setRecipeLoadStatus('loaded')
      if (!detail) {
        setForm(createBlankForm())
        setSaveStatus('idle')
        return
      }

      setLoadedRecipe(detail)
      setForm(resepToForm(detail))
      setSaveStatus(
        justCreatedRecipeId.current === requestedRecipeId ? 'saved' : 'idle',
      )
      if (justCreatedRecipeId.current === requestedRecipeId) {
        justCreatedRecipeId.current = null
      }
    } catch (error) {
      setRecipeLoadStatus('error')
      setForm(createBlankForm())
      setSaveStatus('idle')
      setLoadError(
        error instanceof Error ? error.message : 'Gagal memuat resep.',
      )
    }
  }, [recipeId])

  function updateFormField<TField extends keyof CalculatorForm>(
    field: TField,
    value: CalculatorForm[TField],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function updateIngredient(
    id: string,
    field: keyof Omit<IngredientInput, 'id'>,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient) =>
        ingredient.id === id ? { ...ingredient, [field]: value } : ingredient,
      ),
    }))
  }

  function updateOtherCost(
    id: string,
    field: keyof Omit<OtherCostInput, 'id'>,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      otherCosts: current.otherCosts.map((cost) =>
        cost.id === id ? { ...cost, [field]: value } : cost,
      ),
    }))
  }

  function addIngredient() {
    nextRowNumber.current += 1
    setForm((current) => ({
      ...current,
      ingredients: [
        ...current.ingredients,
        createIngredient(`bahan-${nextRowNumber.current}`),
      ],
    }))
  }

  function addOtherCost() {
    nextRowNumber.current += 1
    setForm((current) => ({
      ...current,
      otherCosts: [
        ...current.otherCosts,
        createOtherCost(`biaya-${nextRowNumber.current}`),
      ],
    }))
  }

  function loadExample(example: CalculatorForm) {
    setForm(copyForm(example))
  }

  function applyScannedIngredients(selectedItems: UsulanBahanItem[]) {
    const newRows: IngredientInput[] = selectedItems.map((item) => {
      nextRowNumber.current += 1
      return {
        id: `bahan-${nextRowNumber.current}`,
        name: item.nama,
        usedAmount: item.dipakai,
        usedUnit: item.satuanDipakai,
        purchasePrice: item.hargaBeli,
        purchaseAmount: item.jumlahBeli,
        purchaseUnit: item.satuanBeli,
      }
    })

    setForm((current) => {
      const hasAnyFilled = current.ingredients.some((ingredient) =>
        [
          ingredient.name,
          ingredient.usedAmount,
          ingredient.purchasePrice,
          ingredient.purchaseAmount,
        ].some((value) => value.trim() !== ''),
      )
      return {
        ...current,
        ingredients: hasAnyFilled
          ? [...current.ingredients, ...newRows]
          : newRows,
      }
    })
  }

  function applySulapDraft(draft: SulapDraftPayload) {
    const ingredients: IngredientInput[] = draft.bahan.map((item) => {
      nextRowNumber.current += 1
      return {
        id: `bahan-${nextRowNumber.current}`,
        name: item.nama,
        usedAmount: item.dipakai,
        usedUnit: item.satuanDipakai,
        purchasePrice: item.hargaBeli,
        purchaseAmount: item.jumlahBeli,
        purchaseUnit: item.satuanBeli,
      }
    })
    const otherCosts: OtherCostInput[] = draft.biayaLain.map((cost) => {
      nextRowNumber.current += 1
      return {
        id: `biaya-${nextRowNumber.current}`,
        name: cost.nama,
        amountPerServing: cost.nominalPerPorsi,
      }
    })

    if (recipeId) {
      hydratedRecipeId.current = null
      setLoadedRecipe(null)
      setRecipeLoadStatus('idle')
      void navigate({ to: '/kalkulator', search: {}, replace: true })
    }

    setSaveStatus('idle')
    setSaveError(null)
    setForm((current) => ({
      ...current,
      recipeName: draft.nama,
      servings: draft.jumlahPorsi,
      ingredients,
      otherCosts,
      salePrice: '',
    }))
  }

  const hasExistingFormInput = useMemo(() => {
    const hasNameOrPrice =
      form.recipeName.trim() !== '' || form.salePrice.trim() !== ''
    const hasIngredient = form.ingredients.some((ingredient) =>
      [
        ingredient.name,
        ingredient.usedAmount,
        ingredient.purchasePrice,
        ingredient.purchaseAmount,
      ].some((value) => value.trim() !== ''),
    )
    const hasOtherCost = form.otherCosts.some(
      (cost) => cost.name.trim() !== '' || cost.amountPerServing.trim() !== '',
    )
    return hasNameOrPrice || hasIngredient || hasOtherCost
  }, [form])

  async function saveRecipe() {
    if (result.hpp === null || saveStatus === 'saving') return
    setSaveStatus('saving')
    setSaveError(null)
    try {
      const payload = formToPayload(form)
      const response = recipeId
        ? updateResep(recipeId, payload)
        : createResep(payload)
      if (!response.ok) {
        setSaveStatus('error')
        setSaveError(response.message)
        return
      }

      if (recipeId) {
        setLoadedRecipe(getResep(recipeId))
        setSaveStatus('updated')
      } else {
        justCreatedRecipeId.current = response.id
        await navigate({
          to: '/kalkulator',
          search: { resep: response.id },
          replace: true,
        })
        setSaveStatus('saved')
      }
    } catch (error) {
      setSaveStatus('error')
      setSaveError(
        error instanceof Error ? error.message : 'Penyimpanan gagal.',
      )
    }
  }

  const completeIngredientCount = result.ingredients.filter(
    (ingredient) => ingredient.cost !== null,
  ).length

  let status: {
    label: string
    className: string
    message: string
    Icon: typeof CheckCircle2
  } | null = null

  if (result.margin !== null && result.profit !== null) {
    if (result.profit < 0) {
      status = {
        label: 'Rugi',
        className: 'border-rose-200 bg-rose-50 text-rose-800',
        message: `Harga jual masih kurang ${formatRupiah(Math.abs(result.profit))} dari modal per porsi.`,
        Icon: TrendingDown,
      }
    } else if (result.margin >= 30) {
      status = {
        label: 'Margin sehat',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        message: `Dari ${formatRupiah(result.salePrice ?? 0)}, kamu pegang ${formatRupiah(result.profit)} per porsi.`,
        Icon: CheckCircle2,
      }
    } else if (result.margin >= 10) {
      status = {
        label: 'Margin tipis',
        className: 'border-amber-200 bg-amber-50 text-amber-900',
        message: `Dari ${formatRupiah(result.salePrice ?? 0)}, kamu pegang ${formatRupiah(result.profit)} per porsi.`,
        Icon: TriangleAlert,
      }
    } else {
      status = {
        label: 'Untung tipis',
        className: 'border-rose-200 bg-rose-50 text-rose-800',
        message: `Untung tipis: dari ${formatRupiah(result.salePrice ?? 0)} kamu cuma pegang ${formatRupiah(result.profit)} per porsi.`,
        Icon: TriangleAlert,
      }
    }
  }

  return (
    <div className="min-h-screen text-foreground">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-7 sm:px-6 sm:py-10">
        <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--palm)]">
              Temukan harga yang pas
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Kalkulator HPP
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Hitung modal per porsi dari bahan dan biaya lainnya, lalu lihat
              berapa untung yang benar-benar kamu pegang.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[320px]">
            <p className="text-xs font-semibold text-muted-foreground">
              Coba hitung dari contoh
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loadExample(contohCroissant)}
                className="min-h-11 rounded-xl border border-border bg-card px-3 py-2 text-left text-xs font-semibold text-foreground shadow-sm transition hover:border-[var(--lagoon-deep)] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Croissant Mentega
              </button>
              <button
                type="button"
                onClick={() => loadExample(contohEsKopi)}
                className="min-h-11 rounded-xl border border-border bg-card px-3 py-2 text-left text-xs font-semibold text-foreground shadow-sm transition hover:border-[var(--lagoon-deep)] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Es Kopi Susu
              </button>
            </div>
          </div>
        </section>

        <SulapResepPanel
          defaultOpen={aksi === 'sulap'}
          hasExistingFormInput={hasExistingFormInput}
          onApplyDraft={applySulapDraft}
        />

        <section className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/90 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => void saveRecipe()}
              disabled={
                saveStatus === 'saving' ||
                result.hpp === null ||
                Boolean(
                  recipeId &&
                  (recipeLoadStatus !== 'loaded' ||
                    loadedRecipe?.id !== recipeId),
                )
              }
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saveStatus === 'saving'
                ? 'Menyimpan…'
                : recipeId
                  ? 'Simpan perubahan'
                  : 'Simpan resep'}
            </button>
            <Link
              to="/resep"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-bold text-foreground no-underline hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Resep tersimpan
            </Link>
          </div>
          <div className="min-h-6 text-sm" aria-live="polite">
            {saveStatus === 'saving' && (
              <span className="font-semibold text-muted-foreground">
                Menyimpan…
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="font-semibold text-emerald-700">Tersimpan</span>
            )}
            {saveStatus === 'updated' && (
              <span className="font-semibold text-emerald-700">
                Perubahan tersimpan
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="font-semibold text-destructive" role="alert">
                Gagal menyimpan, coba lagi.
              </span>
            )}
            {recipeId && recipeLoadStatus === 'loading' && (
              <span
                className="font-semibold text-muted-foreground"
                role="status"
              >
                Memuat resep…
              </span>
            )}
            {recipeId && recipeLoadStatus === 'error' && loadError && (
              <span className="font-semibold text-destructive" role="alert">
                {loadError}
              </span>
            )}
            {recipeId &&
              recipeLoadStatus === 'loaded' &&
              !loadError &&
              loadedRecipe === null && (
                <span className="font-semibold text-destructive" role="alert">
                  Resep tidak ditemukan. Periksa tautan atau kembali ke resep
                  tersimpan.
                </span>
              )}
          </div>
          {saveError && saveStatus === 'error' && (
            <p className="text-xs text-destructive" role="alert">
              {saveError}
            </p>
          )}
        </section>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.8fr)] lg:gap-6">
          <div className="flex min-w-0 flex-col gap-5">
            <section className="rounded-3xl border border-border/80 bg-card/90 p-4 shadow-sm sm:p-6">
              <SectionHeading number="1" title="Identitas resep">
                Mulai dari nama resep dan jumlah hasil jadi.
              </SectionHeading>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
                <TextField
                  id="recipe-name"
                  label="Nama resep"
                  value={form.recipeName}
                  onChange={(value) => updateFormField('recipeName', value)}
                  placeholder="Contoh: Croissant mentega"
                />
                <NumberField
                  id="servings"
                  label="Jumlah porsi"
                  value={form.servings}
                  onChange={(value) => updateFormField('servings', value)}
                  min="1"
                  step="1"
                  inputMode="numeric"
                  error={result.servingsError}
                />
              </div>
            </section>

            <section className="rounded-3xl border border-border/80 bg-card/90 p-4 shadow-sm sm:p-6">
              <SectionHeading number="2" title="Bahan resep">
                Masukkan jumlah yang dipakai dan ukuran saat kamu membeli bahan.
              </SectionHeading>
              <div className="mt-5 flex flex-col gap-3">
                {form.ingredients.map((ingredient, index) => {
                  const calculation = result.ingredients[index]

                  return (
                    <article
                      key={ingredient.id}
                      className="min-w-0 rounded-2xl border border-border/80 bg-background/70 p-3 sm:p-4"
                    >
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-foreground">
                          Bahan {index + 1}
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              ingredients: current.ingredients.filter(
                                (item) => item.id !== ingredient.id,
                              ),
                            }))
                          }
                          aria-label={`Hapus bahan ${index + 1}`}
                          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </button>
                      </div>

                      <TextField
                        id={`${ingredient.id}-name`}
                        label="Nama bahan"
                        value={ingredient.name}
                        onChange={(value) =>
                          updateIngredient(ingredient.id, 'name', value)
                        }
                        placeholder="Contoh: Tepung terigu"
                      />

                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <QuantityField
                          id={`${ingredient.id}-used`}
                          label="Jumlah dipakai"
                          value={ingredient.usedAmount}
                          unit={ingredient.usedUnit}
                          onValueChange={(value) =>
                            updateIngredient(ingredient.id, 'usedAmount', value)
                          }
                          onUnitChange={(value) =>
                            updateIngredient(ingredient.id, 'usedUnit', value)
                          }
                          inputMode="decimal"
                        />
                        <NumberField
                          id={`${ingredient.id}-purchase-price`}
                          label="Harga beli (total)"
                          value={ingredient.purchasePrice}
                          onChange={(value) =>
                            updateIngredient(
                              ingredient.id,
                              'purchasePrice',
                              value,
                            )
                          }
                          min="0"
                          step="any"
                          inputMode="decimal"
                          prefix="Rp"
                        />
                        <QuantityField
                          id={`${ingredient.id}-purchase`}
                          label="Jumlah beli"
                          value={ingredient.purchaseAmount}
                          unit={ingredient.purchaseUnit}
                          onValueChange={(value) =>
                            updateIngredient(
                              ingredient.id,
                              'purchaseAmount',
                              value,
                            )
                          }
                          onUnitChange={(value) =>
                            updateIngredient(
                              ingredient.id,
                              'purchaseUnit',
                              value,
                            )
                          }
                          inputMode="decimal"
                        />
                        <div className="flex min-h-[68px] flex-col justify-center rounded-xl bg-muted/55 px-3 py-2">
                          <span className="text-[11px] font-medium text-muted-foreground">
                            Harga satuan otomatis
                          </span>
                          <span className="mt-0.5 break-all text-sm font-bold text-foreground">
                            {calculation.unitPrice !== null
                              ? formatUnitPrice(
                                  calculation.unitPrice,
                                  calculation.usedUnit,
                                )
                              : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                        <span className="text-xs text-muted-foreground">
                          Biaya kontribusi bahan
                        </span>
                        <span className="text-sm font-extrabold text-foreground">
                          {calculation.cost !== null
                            ? formatRupiah(calculation.cost)
                            : '—'}
                        </span>
                      </div>
                      {calculation.errors.length > 0 && (
                        <ul
                          className="mt-2 flex list-disc flex-col gap-1 pl-4 text-xs font-medium text-destructive"
                          role="alert"
                        >
                          {calculation.errors.map((error) => (
                            <li key={error}>{error}</li>
                          ))}
                        </ul>
                      )}
                    </article>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={addIngredient}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--lagoon-deep)]/50 px-4 text-sm font-bold text-[var(--palm)] transition hover:bg-[var(--sand)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
              >
                <Plus aria-hidden="true" className="size-4" />
                Tambah bahan
              </button>
              <ScanStrukPanel onApplyItems={applyScannedIngredients} />
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Satuan yang tersedia: g, kg, ml, l, dan pcs. Satuan beli dan
                dipakai harus satu keluarga.
              </p>
            </section>

            <section className="rounded-3xl border border-border/80 bg-card/90 p-4 shadow-sm sm:p-6">
              <SectionHeading number="3" title="Biaya lain per porsi">
                Tambahkan biaya yang tidak masuk ke bahan, seperti tenaga kerja
                atau gas.
              </SectionHeading>
              <div className="mt-5 flex flex-col gap-3">
                {form.otherCosts.map((cost, index) => {
                  const calculation = result.otherCosts[index]

                  return (
                    <div
                      key={cost.id}
                      className="grid min-w-0 grid-cols-[minmax(0,1fr)_40px] items-start gap-2"
                    >
                      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
                        <TextField
                          id={`${cost.id}-name`}
                          label={`Nama biaya ${index + 1}`}
                          value={cost.name}
                          onChange={(value) =>
                            updateOtherCost(cost.id, 'name', value)
                          }
                          placeholder="Contoh: Tenaga kerja"
                        />
                        <NumberField
                          id={`${cost.id}-amount`}
                          label="Nominal per porsi"
                          value={cost.amountPerServing}
                          onChange={(value) =>
                            updateOtherCost(cost.id, 'amountPerServing', value)
                          }
                          min="0"
                          step="any"
                          inputMode="decimal"
                          prefix="Rp"
                          error={calculation.errors[0] ?? null}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            otherCosts: current.otherCosts.filter(
                              (item) => item.id !== cost.id,
                            ),
                          }))
                        }
                        aria-label={`Hapus biaya ${index + 1}`}
                        className="mt-6 inline-flex size-10 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
              <button
                type="button"
                onClick={addOtherCost}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--lagoon-deep)]/50 px-4 text-sm font-bold text-[var(--palm)] transition hover:bg-[var(--sand)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
              >
                <Plus aria-hidden="true" className="size-4" />
                Tambah biaya lain
              </button>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-5">
            <section
              className="overflow-hidden rounded-3xl border border-border/80 bg-card/95 shadow-sm"
              aria-live="polite"
            >
              <div className="bg-[var(--sand)]/65 px-5 py-5 sm:px-6">
                <SectionHeading number="4" title="Hasil hitungan">
                  {form.recipeName.trim() || 'Ringkasan resep kamu'}
                </SectionHeading>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Modal per porsi (HPP)
                </p>
                <p className="mt-1 break-words text-4xl font-extrabold tracking-tight text-foreground sm:text-[2.75rem]">
                  {result.hpp !== null ? formatRupiah(result.hpp) : '—'}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Total biaya bahan untuk satu porsi, ditambah biaya lainnya.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <SummaryMetric
                    label="Total biaya bahan"
                    value={
                      result.hpp !== null
                        ? formatRupiah(result.totalIngredients)
                        : '—'
                    }
                  />
                  <SummaryMetric
                    label="Biaya lain / porsi"
                    value={
                      result.hpp !== null
                        ? formatRupiah(result.totalOtherPerServing)
                        : '—'
                    }
                  />
                </div>
                {result.hpp === null && (
                  <p className="mt-4 rounded-xl border border-border/80 bg-background/75 px-3 py-2.5 text-xs leading-5 text-muted-foreground">
                    {result.servingsError
                      ? result.servingsError
                      : form.ingredients.some(
                            (ingredient) =>
                              ingredient.name.trim() ||
                              ingredient.usedAmount.trim() ||
                              ingredient.purchasePrice.trim() ||
                              ingredient.purchaseAmount.trim(),
                          )
                        ? 'Lengkapi input yang ditandai untuk melihat HPP.'
                        : 'Isi minimal satu bahan untuk melihat HPP resep.'}
                  </p>
                )}
              </div>

              <div className="px-5 py-5 sm:px-6">
                <h3 className="text-sm font-bold text-foreground">
                  Breakdown biaya bahan
                </h3>
                {completeIngredientCount > 0 ? (
                  <ul className="mt-3 flex flex-col divide-y divide-border/70">
                    {result.ingredients
                      .filter((ingredient) => ingredient.cost !== null)
                      .map((ingredient) => (
                        <li
                          key={ingredient.id}
                          className="flex min-w-0 items-start justify-between gap-3 py-2.5 text-sm"
                        >
                          <span className="min-w-0 break-words text-muted-foreground">
                            {ingredient.name}
                          </span>
                          <span className="shrink-0 font-semibold text-foreground">
                            {formatRupiah(ingredient.cost ?? 0)}
                          </span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    Biaya kontribusi setiap bahan akan muncul di sini.
                  </p>
                )}
              </div>

              <div className="border-t border-border/80 px-5 py-5 sm:px-6">
                <NumberField
                  id="sale-price"
                  label="Harga jual per porsi"
                  value={form.salePrice}
                  onChange={(value) => updateFormField('salePrice', value)}
                  min="0"
                  step="any"
                  inputMode="decimal"
                  prefix="Rp"
                  error={result.salePriceError}
                />
                {result.profit !== null && result.margin !== null && status && (
                  <div
                    className={`mt-4 rounded-2xl border p-4 ${status.className}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex min-w-0 items-center gap-2 text-sm font-extrabold">
                        <status.Icon
                          aria-hidden="true"
                          className="size-4 shrink-0"
                        />
                        {status.label}
                      </span>
                      <span className="shrink-0 text-sm font-bold">
                        {formatMargin(result.margin)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5">{status.message}</p>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-current/15 pt-3 text-sm">
                      <span className="font-medium">Untung per porsi</span>
                      <span className="font-extrabold">
                        {formatRupiah(result.profit)}
                      </span>
                    </div>
                  </div>
                )}
                {!form.salePrice.trim() && (
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Isi harga jual untuk melihat untung dan margin.
                  </p>
                )}
              </div>

              <div className="border-t border-border/80 bg-muted/25 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-2">
                  <Sparkles
                    aria-hidden="true"
                    className="size-4 text-[var(--palm)]"
                  />
                  <h3 className="text-sm font-bold text-foreground">
                    Saran harga jual
                  </h3>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Harga untuk mencapai target margin, dibulatkan ke atas per
                  Rp100.
                </p>
                <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-end gap-3">
                  <NumberField
                    id="target-margin"
                    label="Target margin"
                    value={form.targetMargin}
                    onChange={(value) => updateFormField('targetMargin', value)}
                    min="0"
                    step="any"
                    inputMode="decimal"
                    suffix="%"
                    error={result.targetMarginError}
                  />
                  <div className="min-h-[68px] rounded-xl border border-border bg-card px-3 py-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Harga yang disarankan
                    </span>
                    <span className="mt-1 block break-words text-lg font-extrabold text-foreground">
                      {result.recommendedPrice !== null
                        ? formatRupiah(result.recommendedPrice)
                        : '—'}
                    </span>
                  </div>
                </div>
                {result.targetMargin !== null && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Target saat ini {formatTargetMargin(result.targetMargin)}.
                  </p>
                )}
              </div>
              <KonsultanUntungPanel form={form} result={result} />
              <div className="px-5 pb-5 sm:px-6 sm:pb-6">
                <KartuRingkasan
                  recipeName={form.recipeName}
                  servings={form.servings}
                  hpp={result.hpp}
                  salePrice={result.salePrice}
                  profit={result.profit}
                  margin={result.margin}
                  targetMargin={result.targetMargin}
                  recommendedPrice={result.recommendedPrice}
                />
              </div>
            </section>
          </aside>
        </div>

        <p className="pb-4 text-center text-xs text-muted-foreground">
          Perhitungan langsung berubah saat kamu mengedit isian.
        </p>
      </main>
    </div>
  )
}

function SectionHeading({
  number,
  title,
  children,
}: {
  number: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--sand)] text-xs font-extrabold text-[var(--palm)]">
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-extrabold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
          {children}
        </p>
      </div>
    </div>
  )
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border/70 bg-background/70 px-3 py-2.5">
      <p className="text-[10px] font-semibold leading-4 text-muted-foreground sm:text-[11px]">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-extrabold text-foreground">
        {value}
      </p>
    </div>
  )
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <label className="block min-w-0" htmlFor={id}>
      <span className="mb-1.5 block text-xs font-semibold text-foreground">
        {label}
      </span>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
      />
    </label>
  )
}

function NumberField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step,
  inputMode,
  prefix,
  suffix,
  error,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  min?: string
  max?: string
  step?: string
  inputMode: 'decimal' | 'numeric'
  prefix?: string
  suffix?: string
  error?: string | null
}) {
  return (
    <label className="block min-w-0" htmlFor={id}>
      <span className="mb-1.5 block text-xs font-semibold text-foreground">
        {label}
      </span>
      <span
        className={`flex h-11 min-w-0 items-center rounded-xl border bg-background shadow-sm transition focus-within:ring-2 focus-within:ring-ring ${error ? 'border-destructive' : 'border-input'}`}
      >
        {prefix && (
          <span className="pl-3 text-xs font-semibold text-muted-foreground">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode={inputMode}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          min={min}
          max={max}
          step={step}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
        />
        {suffix && (
          <span className="pr-3 text-xs font-semibold text-muted-foreground">
            {suffix}
          </span>
        )}
      </span>
      {error && (
        <span
          id={`${id}-error`}
          className="mt-1 block text-xs font-medium text-destructive"
          role="alert"
        >
          {error}
        </span>
      )}
    </label>
  )
}

function QuantityField({
  id,
  label,
  value,
  unit,
  onValueChange,
  onUnitChange,
  inputMode,
}: {
  id: string
  label: string
  value: string
  unit: string
  onValueChange: (value: string) => void
  onUnitChange: (value: string) => void
  inputMode: 'decimal'
}) {
  return (
    <label className="block min-w-0" htmlFor={id}>
      <span className="mb-1.5 block text-xs font-semibold text-foreground">
        {label}
      </span>
      <span className="grid h-11 min-w-0 grid-cols-[minmax(0,1fr)_76px] overflow-hidden rounded-xl border border-input bg-background shadow-sm transition focus-within:ring-2 focus-within:ring-ring">
        <input
          id={id}
          type="number"
          inputMode={inputMode}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          min="0"
          step="any"
          className="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
        />
        <select
          id={`${id}-unit`}
          aria-label={`Satuan ${label.toLowerCase()}`}
          value={unit}
          onChange={(event) => onUnitChange(event.target.value)}
          className="h-full w-full border-l border-input bg-muted/45 px-2 text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {units.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </span>
    </label>
  )
}
