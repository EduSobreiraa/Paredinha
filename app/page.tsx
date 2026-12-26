import { products } from '@/lib/catalog'
import { currentUser } from '@/lib/session'
import Shop from './shop'

export default async function Home() {
  return <Shop admin={!!(await currentUser())?.admin} products={await products()} />
}
