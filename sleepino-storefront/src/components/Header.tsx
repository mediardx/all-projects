import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound } from 'lucide-react'
import { categories, shopPath } from '../data/collections'
import { useStore } from '../state/store'
import { Dialog } from './Dialog'
import { MenuTiles, preloadMenu } from './layout/MenuTiles'
import { Wordmark } from './ui'

type Category = typeof categories[number]

function MegaItem({ category, open, onOpen, onClose }: { category: Category; open: boolean; onOpen: () => void; onClose: () => void }) {
  const item = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pinned = useRef(false)
  const opening = useRef<number | undefined>(undefined)
  const closing = useRef<number | undefined>(undefined)
  const cancelTimers = () => {
    window.clearTimeout(opening.current)
    window.clearTimeout(closing.current)
    opening.current = closing.current = undefined
  }
  useEffect(() => () => { window.clearTimeout(opening.current); window.clearTimeout(closing.current) }, [])
  useEffect(() => { if (!open) pinned.current = false }, [open])
  useLayoutEffect(() => {
    const anchor = item.current, menu = panel.current
    if (!open || !anchor || !menu) return
    const position = () => {
      const rect = anchor.getBoundingClientRect()
      const width = menu.getBoundingClientRect().width
      const margin = 12
      const left = Math.max(margin, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - margin))
      menu.style.left = (left - rect.left) + 'px'
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(anchor)
    observer.observe(menu)
    window.addEventListener('resize', position)
    return () => { observer.disconnect(); window.removeEventListener('resize', position) }
  }, [open])
  return <div className="mega-item" ref={item}
    onPointerEnter={(event) => {
      if (event.pointerType !== 'mouse') return
      cancelTimers()
      if (!open) opening.current = window.setTimeout(onOpen, 110)
    }}
    onPointerLeave={(event) => {
      if (event.pointerType !== 'mouse') return
      cancelTimers()
      if (!pinned.current) closing.current = window.setTimeout(onClose, 180)
    }}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) { cancelTimers(); onClose() } }}
    onKeyDown={(event) => { if (event.key === 'Escape' && open) { cancelTimers(); event.preventDefault(); event.stopPropagation(); trigger.current?.focus(); onClose() } }}>
    <NavLink to={shopPath(category.id)} onClick={onClose}>{category.name}</NavLink>
    <button ref={trigger} type="button" aria-label={'Show ' + category.name + ' menu'} aria-expanded={open} aria-controls={open ? 'menu-' + category.id : undefined}
      onClick={() => { cancelTimers(); if (open && pinned.current) { pinned.current = false; onClose() } else { pinned.current = true; onOpen() } }}><ChevronDown aria-hidden="true" size={14} /></button>
    {open && <div ref={panel} id={'menu-' + category.id} className="mega-panel"><MenuTiles category={category} onSelect={onClose} /></div>}
  </div>
}

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<string>()
  // Fetch the menu photos once the page is quiet, so dropdowns open with pictures already there.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover)').matches) return
    const timer = window.setTimeout(preloadMenu, 1500)
    return () => window.clearTimeout(timer)
  }, [])
  const { count } = useStore()
  const [drawerGroup, setDrawerGroup] = useState<string>()
  const { pathname } = useLocation()

  useEffect(() => setOpenMenu(undefined), [pathname])
  useEffect(() => {
    if (!openMenu) return
    function keyboard(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenMenu(undefined)
    }
    function outside(event: PointerEvent) {
      if (!(event.target as Element).closest('.mega-nav')) setOpenMenu(undefined)
    }
    document.addEventListener('keydown', keyboard)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', keyboard)
      document.removeEventListener('pointerdown', outside)
    }
  }, [openMenu])

  return <>
    <header className="site-header">
      <div className="announcement"><span aria-hidden="true" className="announcement-star">✦</span><Link to="/shop/satin-edit">Discover the satin collection</Link></div>
      <div className="shell header-inner">
        <button type="button" className="icon-button mobile-menu" aria-label="Open navigation" onClick={(event) => { event.currentTarget.focus(); setMobileOpen(true) }}><Menu aria-hidden="true" size={24} /></button>
        <Wordmark />
        <nav className="desktop-nav mega-nav" aria-label="Primary navigation" onPointerEnter={preloadMenu}>
          <NavLink to="/shop" end>Shop all</NavLink>
          {categories.map((category) => <MegaItem key={category.id} category={category} open={openMenu === category.id}
            onOpen={() => setOpenMenu(category.id)} onClose={() => setOpenMenu((current) => current === category.id ? undefined : current)} />)}
          <NavLink to="/about-us">Our story</NavLink>
        </nav>
        <nav className="header-actions" aria-label="Shopping tools">
          <Link to="/search" className="icon-button" aria-label="Search"><Search size={20} aria-hidden="true" /></Link>
          <Link to="/orders" className="icon-button wide-action" aria-label="My orders"><UserRound size={20} aria-hidden="true" /></Link>
          <Link to="/saved" className="icon-button wide-action" aria-label="Saved items"><Heart size={20} aria-hidden="true" /></Link>
          <Link to="/bag" className="icon-button bag-button" aria-label={count ? 'Bag, ' + count + ' items' : 'Bag'}><ShoppingBag size={21} aria-hidden="true" /><span aria-hidden="true">{count}</span></Link>
        </nav>
      </div>
    </header>
    {mobileOpen && <Dialog title="Explore Sleepino" onClose={() => setMobileOpen(false)}>
      <nav className="drawer-links" aria-label="Mobile navigation">
        <Link to="/shop" onClick={() => setMobileOpen(false)}>Shop all bedding</Link>
        {categories.map((category) => <details className="drawer-group" name="drawer" key={category.id} onToggle={(event) => setDrawerGroup(event.currentTarget.open ? category.id : undefined)}>
          <summary>{category.name}</summary>
          {drawerGroup === category.id && <MenuTiles category={category} onSelect={() => setMobileOpen(false)} />}
        </details>)}
        <Link to="/shop/premium" onClick={() => setMobileOpen(false)}>Premium collection</Link>
        <Link to="/about-us" onClick={() => setMobileOpen(false)}>Our story</Link>
        <Link to="/saved" onClick={() => setMobileOpen(false)}>Saved items</Link>
        <Link to="/orders" onClick={() => setMobileOpen(false)}>My orders</Link>
      </nav>
    </Dialog>}
  </>
}
