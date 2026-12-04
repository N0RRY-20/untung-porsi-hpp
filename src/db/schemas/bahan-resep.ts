import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core'
import { resep } from './resep'
import { satuan } from './satuan'

export const bahanResep = pgTable(
  'bahan_resep',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    resepId: uuid('resep_id')
      .notNull()
      .references(() => resep.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    dipakai: numeric('dipakai', {
      precision: 12,
      scale: 3,
      mode: 'number',
    }).notNull(),
    satuanDipakai: text('satuan_dipakai')
      .notNull()
      .references(() => satuan.kode),
    hargaBeli: integer('harga_beli').notNull(),
    jumlahBeli: numeric('jumlah_beli', {
      precision: 12,
      scale: 3,
      mode: 'number',
    }).notNull(),
    satuanBeli: text('satuan_beli')
      .notNull()
      .references(() => satuan.kode),
    urutan: integer('urutan').notNull().default(0),
  },
  (table) => [
    check('bahan_resep_nama_check', sql`btrim(${table.nama}) <> ''`),
    check('bahan_resep_dipakai_check', sql`${table.dipakai} > 0`),
    check('bahan_resep_harga_beli_check', sql`${table.hargaBeli} >= 0`),
    check('bahan_resep_jumlah_beli_check', sql`${table.jumlahBeli} > 0`),
    index('idx_bahan_resep_resep_urutan').on(table.resepId, table.urutan),
  ],
)
