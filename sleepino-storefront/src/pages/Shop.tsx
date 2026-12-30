import { HubNotes } from '../components/shared/HubNotes'
import { hubCopy } from '../data/hubCopy'
import { Faq } from '../components/shared/Faq'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import '../styles/shop-filters.css'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import { categories, edits, shopPath } from '../data/collections'
import { contact } from '../data/store'
import { useBrowse } from '../data/useBrowse'
import { browsePageLimit, browseStep } from '../data/browse'
import { ProductCard } from '../components/ProductCard'
import { Breadcrumb, CatalogError, Empty, Loading, PageHeading, PageTitle } from '../components/ui'

const step = browseStep
const pageLimit = browsePageLimit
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
const options = (values: string[]) => values.map((value) => ({ id: value, label: value }))

function SelectFilter({ name, value, choices, onChange, placeholder }: { name: string; value: string; choices: Array<{ id: string; label: string }>; onChange: (next: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  const all = placeholder ? [{ id: '', label: placeholder }, ...choices] : choices
  const current = all.find((choice) => choice.id === value) ?? all[0]
  const close = () => { if (ref.current) ref.current.open = false }

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) close() }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { close(); ref.current?.querySelector('summary')?.focus() } }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])

  return <details className="pick" name="shop-filter" ref={ref} data-active={Boolean(value) && value !== 'featured'} onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary><span><small>{name}</small><b>{current?.label}</b></span><ChevronDown size={16} aria-hidden="true" /></summary>
    <ul aria-label={name}>{all.map((choice) => <li key={choice.id}>
      <button type="button" aria-pressed={choice.id === current?.id} onClick={() => { close(); onChange(choice.id) }}>{choice.label}{choice.id === current?.id && <Check size={15} aria-hidden="true" />}</button>
    </li>)}</ul>
  </details>
}

export default function Shop({ search = false }: { search?: boolean }) {
  const { collection } = useParams()
  const [params, setParams] = useSearchParams()
  const browseParams = new URLSearchParams()
  if (collection) browseParams.set('collection', collection)
  for (const key of ['q', 'type', 'material', 'color', 'size', 'price', 'sort', 'page', 'show']) {
    const value = params.get(key)
    if (value) browseParams.set(key, value.slice(0, 120))
  }
  const catalog = useBrowse(browseParams.toString())
  const query = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const material = params.get('material') ?? ''
  const color = params.get('color') ?? ''
  const size = params.get('size') ?? ''
  const price = params.get('price') ?? ''
  const type = params.get('type') ?? ''
  const requestedSize = Number(params.get('show'))
  const pageSize = Number.isSafeInteger(requestedSize) ? Math.max(step, Math.min(pageLimit, requestedSize)) : step
  const parent = categories.find((item) => item.id === collection || item.sub.some(([id]) => id === collection))
  const sub = parent?.sub.find(([id]) => id === collection)
  const edit = edits.find((item) => item.id === collection)
  const title = search ? 'Search bedding' : sub?.[1] ?? edit?.name ?? parent?.name ?? 'Shop all bedding'
  const data = catalog.status === 'ready' ? catalog.data : undefined
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / pageLimit))
  const page = data?.page ?? 1

  function setOption(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (key !== 'show') next.delete('show')
    if (key !== 'show' && key !== 'page') next.delete('page')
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
    <PageHeading title={(collection && hubCopy[shopPath(collection)]?.heading) || title} eyebrow={search ? undefined : 'The Sleepino collection'}>{parent?.description}</PageHeading>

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
          <SelectFilter name="Fabric" value={material} choices={options(catalog.data.facets.material)} onChange={(value) => setOption('material', value)} placeholder="All fabrics" />
          <SelectFilter name="Colour" value={color} choices={options(catalog.data.facets.color)} onChange={(value) => setOption('color', value)} placeholder="All colours" />
          <SelectFilter name="Size" value={size} choices={options(catalog.data.facets.size)} onChange={(value) => setOption('size', value)} placeholder="All sizes" />
          <SelectFilter name="Price" value={price} choices={prices} onChange={(value) => setOption('price', value)} placeholder="All prices" />
          <SelectFilter name="Sort by" value={sort} choices={sortOptions} onChange={(value) => setOption('sort', value)} />
        </div>
      </details>
      <div className="results-meta">
        <p role="status">{catalog.refreshing ? 'Updating results…' : <>{catalog.data.total} {catalog.data.total === 1 ? 'item' : 'items'}{query && ' for “' + query + '”'}</>}</p>
        {(type || material || color || price || size || sort !== 'featured') && <button type="button" className="text-link" onClick={clear}>Clear filters</button>}
      </div>
      {catalog.data.total ? <>
        <div id="shop-results" className="product-grid shop-grid" aria-busy={catalog.refreshing}>{catalog.data.products.map((product) => <ProductCard key={product.id} product={product} heading="h2" />)}</div>
        {((page - 1) * pageLimit + pageSize < catalog.data.total || page > 1) && <div className="load-more">
          {page > 1 && <button type="button" className="button button-outline" disabled={catalog.refreshing} onClick={() => { setOption('page', String(page - 1)); document.getElementById('shop-results')?.scrollIntoView() }}>Previous page</button>}
          {pageSize < pageLimit && (page - 1) * pageLimit + pageSize < catalog.data.total && <button type="button" className="button button-outline" disabled={catalog.refreshing} onClick={() => setOption('show', String(Math.min(pageLimit, pageSize + step)))}>Load more</button>}
          {pageSize >= pageLimit && page < totalPages && <button type="button" className="button button-outline" disabled={catalog.refreshing} onClick={() => { setOption('page', String(page + 1)); document.getElementById('shop-results')?.scrollIntoView() }}>Next page</button>}
        </div>}

      </> : <Empty title="No bedding found."><p>Try a different search or clear the selected filters.</p></Empty>}
    </>}
    {collection && <HubNotes path={shopPath(collection)} />}
    {collection && <Faq key={collection} page={collection} />}
    <div className="shop-live"><Link className="text-link" to="/collections">Browse all collections</Link><a className="text-link" href={contact.whatsapp}>Get help finding a product</a></div>
  </div>
}
