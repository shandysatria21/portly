import type { PriceInput } from './lib/calc'

export type Deal = PriceInput & {
  buyer: string
  port: string
  product: string
}