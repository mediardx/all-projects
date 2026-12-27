import { Link } from 'react-router-dom'
import { categories, officialId, shopPath } from '../../data/collections'
import { useCatalog } from '../../data/useCatalog'
import '../../styles/header.css'

type Category = typeof categories[number]

/** Picture links for a category's sub-collections, using a photo of a product in each one. */
export function MenuTiles({ category, onSelect }: { category: Category; onSelect: () => void }) {
  const catalog = useCatalog()
  const products = catalog.status === 'ready' ? catalog.data.products : []
  const used = new Set<string>()
  const tiles = category.sub.map(([id, name, official]) => {
    const matches = products.filter((product) => id === 'comforters-100'
      ? product.category === 'comforters' && /\b(100|150)\s*gsm\b/i.test(product.title)
      : product.collections.includes(officialId(official) ?? ''))
    const photo = matches.map((product) => product.images?.[0]).find((image) => image && !used.has(image))
    if (photo) used.add(photo)
    return { id, name, photo }
  })

  return <ul className="menu-tiles">
    {tiles.map((tile) => <li key={tile.id}><Link to={shopPath(tile.id)} onClick={onSelect}>
      <span className="menu-photo">{tile.photo && <img src={tile.photo} alt="" loading="lazy" decoding="async" width="160" height="160" />}</span>
      {tile.name}
    </Link></li>)}
    <li><Link to={shopPath(category.id)} onClick={onSelect}><span className="menu-photo menu-all">View all</span>{category.name}</Link></li>
  </ul>
}
