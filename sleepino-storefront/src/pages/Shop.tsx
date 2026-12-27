import { Faq } from '../components/shared/Faq'
import { useId, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { categories, edits, officialId, shopPath } from '../data/collections'
import { contact } from '../data/store'
import { useCatalog } from '../data/useCatalog'
import { type Product } from '../data/catalog'
import { ProductCard } from '../components/ProductCard'
import { Breadcrumb, CatalogError, Empty, Loading, PageHeading, PageTitle } from '../components/ui'

const step = 16
const prices = [
  { id: '0-700', label: 'Under ₹700' },
  { id: '700-1500', label: '₹700 – ₹1,499' },
  { id: '1500-2500', label: '₹1,500 – ₹2,499' },
  { id: '2500-100000', label: '₹2,500 and above' },
]
const sortOptions = [
  { id: 'featured', label: 'Featured' },
  { id: 'low', label: 'Price: low to high' },
  { id: 'high', label: 'Price: high to low' },
  { id: 'new', label: 'New arrivals' },
  { id: 'name', label: 'Name: A to Z' },
]
const productColours = (product: Product) => [product.color, ...product.variants.map((variant) => variant.color ?? '')]
const options = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b)).map((value) => ({ id: value, label: value }))
const normalize = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

function SelectFilter({ name, value, choices, onChange, placeholder }: { name: string; value: string; choices: Array<{ id: string; label: string }>; onChange: (next: string) => void; placeholder?: string }) {
  const id = useId()
  return <div className="filter-control"><label htmlFor={id}>{name}</label><span className="select-wrap">
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {choices.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}
    </select><ChevronDown size={15} aria-hidden="true" />
  </span></div>
}

export default function Shop({ search = false }: { search?: boolean }) {
  const { collection } = useParams()
  const [params, setParams] = useSearchParams()
  const catalog = useCatalog()
  const query = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const material = params.get('material') ?? ''
  const color = params.get('color') ?? ''
  const size = params.get('size') ?? ''
  const price = params.get('price') ?? ''
  const type = params.get('type') ?? ''
  const [min, max] = price.split('-').map(Number)
  const pageSize = Math.max(step, Math.min(1000, Number(params.get('show')) || step))
  const parent = categories.find((item) => item.id === collection || item.sub.some(([id]) => id === collection))
  const sub = parent?.sub.find(([id]) => id === collection)
  const edit = edits.find((item) => item.id === collection)
  const title = search ? 'Search bedding' : sub?.[1] ?? edit?.name ?? parent?.name ?? 'Shop all bedding'
  const tokens = normalize(query).split(' ').filter(Boolean).map((word) => word.length > 3 ? word.replace(/s$/, '') : word)
  let collectionProducts: Product[] = []
  if (catalog.status === 'ready') {
    collectionProducts = catalog.data.products.filter((product) => {
      if (collection === 'comforters-100') return product.category === 'comforters' && (product.collections.includes(collection) || /\b(100|150)\s*gsm\b/i.test(product.title))
      if (collection === 'satin-edit') return product.material === 'Satin'
      if (sub) return product.collections.includes(officialId(sub[2]) ?? '')
      if (edit) return product.collections.includes(officialId(edit.official) ?? '')
      return !parent || product.category === parent.id
    })
  }

  const matches = collectionProducts.filter((product) => {
    const categoryName = categories.find((category) => category.id === product.category)?.name
    const content = normalize([product.title, product.sku, categoryName, ...productColours(product), product.material, product.composition, ...product.variants.flatMap((variant) => [variant.size, variant.sku])].join(' '))
    return tokens.every((word) => content.includes(word))
  })
  const filtered = matches.filter((product) =>
    (!type || product.category === type) && (!material || product.material === material) && (!color || productColours(product).includes(color))
    && (!size || product.variants.some((variant) => variant.size === size)) && (!price || (product.price >= min && product.price < max)),
  )
  if (sort === 'low') filtered.sort((a, b) => a.price - b.price)
  if (sort === 'high') filtered.sort((a, b) => b.price - a.price)
  if (sort === 'name') filtered.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'new' && catalog.status === 'ready') {
    const ranks = new Map(catalog.data.newArrivals.map((id, index) => [id, index]))
    filtered.sort((a, b) => (ranks.get(a.id) ?? ranks.size) - (ranks.get(b.id) ?? ranks.size))
  }

  function setOption(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'show') next.delete('show')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { preventScrollReset: true })
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get('q') ?? '').trim()
    const next = new URLSearchParams()
    if (value) next.set('q', value)
    setParams(next)
  }
  function clear() { setParams(query ? { q: query } : {}, { preventScrollReset: true }) }

  if (collection && !parent && !edit) return <div className="shell route-shell"><PageTitle title="Collection unavailable" /><Empty title="We couldn't find that collection."><Link to="/collections" className="button button-primary">Browse categories</Link></Empty></div>

  return <div className="shell route-shell shop-page">
    <PageTitle title={title} description={'Explore ' + title.toLowerCase() + ' from Sleepino. Browse fabrics, sizes and colours.'} />
    <Breadcrumb items={parent && sub ? [{ label: 'Shop', to: '/shop' }, { label: parent.name, to: shopPath(parent.id) }, { label: title }] : [{ label: search ? 'Search' : title }]} />
    <PageHeading title={title} eyebrow={search ? undefined : 'The Sleepino collection'}>{parent?.description}</PageHeading>

    {search ? <form className="search-form" role="search" onSubmit={submit} key={query}>
      <label className="sr-only" htmlFor="search-input">Search products</label><Search aria-hidden="true" size={22} />
      <input id="search-input" name="q" type="search" defaultValue={query} placeholder="Try satin, king size, or teal" maxLength={120} />
      <button className="button button-primary" type="submit">Search</button>
    </form> : <nav className="chip-list" aria-label={parent ? 'Subcategories' : 'Product categories'}>
      {parent ? <>
        <Link className="chip" to={shopPath(parent.id)} aria-current={sub ? undefined : 'page'}>All {parent.name.toLowerCase()}</Link>
        {parent.sub.map(([id, label]) => <Link className="chip" to={shopPath(id)} aria-current={id === collection ? 'page' : undefined} key={id}>{label}</Link>)}
      </> : <>
        <Link className="chip" to="/shop" aria-current={collection ? undefined : 'page'}>All bedding</Link>
        {categories.map((category) => <Link className="chip" to={shopPath(category.id)} key={category.id}>{category.name}</Link>)}
      </>}
    </nav>}

    {search && !query && <div className="search-popular"><p className="eyebrow">Popular searches</p><div className="chip-list">{['Fitted sheets', 'Satin', 'Pillow covers', 'Comforter', 'Cotton'].map((term) =>
      <Link className="chip" to={'/search?q=' + encodeURIComponent(term)} key={term}>{term}</Link>,
    )}</div></div>}

    {catalog.status === 'loading' && <Loading />}
    {catalog.status === 'error' && <CatalogError retry={catalog.retry} />}
    {catalog.status === 'ready' && <>
      <details className="shop-filters" open>
        <summary><SlidersHorizontal size={17} aria-hidden="true" /> Filter and sort</summary>
        <div className="filter-list">
          {!parent && <SelectFilter name="Product type" value={type} choices={categories.map((item) => ({ id: item.id, label: item.name }))} onChange={(value) => setOption('type', value)} placeholder="All types" />}
          <SelectFilter name="Fabric" value={material} choices={options(matches.map((item) => item.material))} onChange={(value) => setOption('material', value)} placeholder="All fabrics" />
          <SelectFilter name="Colour" value={color} choices={options(matches.flatMap(productColours))} onChange={(value) => setOption('color', value)} placeholder="All colours" />
          <SelectFilter name="Size" value={size} choices={options(matches.flatMap((item) => item.variants.map((variant) => variant.size)))} onChange={(value) => setOption('size', value)} placeholder="All sizes" />
          <SelectFilter name="Price" value={price} choices={prices} onChange={(value) => setOption('price', value)} placeholder="All prices" />
          <SelectFilter name="Sort by" value={sort} choices={sortOptions} onChange={(value) => setOption('sort', value)} />
        </div>
      </details>
      <div className="results-meta">
        <p role="status">{filtered.length} {filtered.length === 1 ? 'item' : 'items'}{query && ' for “' + query + '”'}</p>
        {(type || material || color || price || size || sort !== 'featured') && <button type="button" className="text-link" onClick={clear}>Clear filters</button>}
      </div>
      {filtered.length ? <>
        <div className="product-grid shop-grid">{filtered.slice(0, pageSize).map((product) => <ProductCard key={product.id} product={product} heading="h2" />)}</div>
        {filtered.length > pageSize && <div className="load-more"><button type="button" className="button button-outline" onClick={() => setOption('show', String(pageSize + step))}>Load more</button></div>}

      </> : <Empty title="No bedding found."><p>Try a different search or clear the selected filters.</p></Empty>}
    </>}
    {collection && <Faq key={collection} page={collection} />}
    <div className="shop-live"><Link className="text-link" to="/collections">Browse all collections</Link><a className="text-link" href={contact.whatsapp}>Get help finding a product</a></div>
  </div>
}
