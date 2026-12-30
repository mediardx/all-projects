import { productImageSources } from '../../data/images'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { categories, shopPath } from '../../data/collections'
import { loadHomeCatalog } from '../../data/catalog'
import { menuPhotos } from '../../data/homeCatalog'
import '../../styles/header.css'

type Category = typeof categories[number]

let ready: Record<string, string> | undefined

/** Fetches the menu's photos (from the short product list) and puts the images in the browser cache. */
export async function loadMenuPhotos() {
  if (ready) return ready
  const data = await loadHomeCatalog()
  ready = data.menu ?? menuPhotos(data.products)
  return ready
}

export function preloadMenu() {
  void loadMenuPhotos().catch(() => {})
}

/** Picture links for a category's sub-collections, using a photo of a product in each one. */
export function MenuTiles({ category, onSelect }: { category: Category; onSelect: () => void }) {
  const [photos, setPhotos] = useState(ready ?? {})
  useEffect(() => { loadMenuPhotos().then(setPhotos, () => {}) }, [])
  const tiles = category.sub.map(([id, name]) => ({ id, name, photo: photos[id] }))

  return <ul className="menu-tiles">
    {tiles.map((tile) => <li key={tile.id}><Link to={shopPath(tile.id)} onClick={onSelect}>
      <span className="menu-photo">{tile.photo && <img {...productImageSources(tile.photo, "160px")} alt="" decoding="async" loading="lazy" width="160" height="160" />}</span>
      {tile.name}
    </Link></li>)}
    <li><Link to={shopPath(category.id)} onClick={onSelect}><span className="menu-photo menu-all">View all</span>{category.name}</Link></li>
  </ul>
}
