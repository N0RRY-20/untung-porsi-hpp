export function KonfirmasiHapus({
  nama,
  deleting,
  onCancel,
  onConfirm,
}: {
  nama: string
  deleting: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div
      className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
      role="alert"
    >
      <p className="text-sm font-semibold text-foreground">
        Hapus resep “{nama}”?
      </p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        Bahan dan biaya yang tersimpan bersama resep ini juga akan dihapus.
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="min-h-11 rounded-xl bg-destructive px-4 text-sm font-bold text-destructive-foreground disabled:cursor-wait disabled:opacity-60"
        >
          {deleting ? 'Menghapus…' : 'Ya, hapus resep'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="min-h-11 rounded-xl border border-border bg-background px-4 text-sm font-bold text-foreground disabled:opacity-60"
        >
          Batal
        </button>
      </div>
    </div>
  )
}
