import { drizzle } from 'drizzle-orm/neon-http'
import { env } from '../config/env.server'
import * as bahanResepSchema from './schemas/bahan-resep'
import * as biayaLainResepSchema from './schemas/biaya-lain-resep'
import * as resepSchema from './schemas/resep'
import * as satuanSchema from './schemas/satuan'

const schema = {
  ...satuanSchema,
  ...resepSchema,
  ...bahanResepSchema,
  ...biayaLainResepSchema,
}

export const db = drizzle(env.DATABASE_URL, { schema })
