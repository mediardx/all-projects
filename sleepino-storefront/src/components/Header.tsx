import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound } from 'lucide-react'
import { categories, shopPath } from '../data/collections'
import { useStore } from '../state/store'
import { Dialog } from './Dialog'
import { MenuTiles, preloadMenu } from './layout/MenuTiles'
import { Wordmark } from './ui'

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
        <nav className="desktop-nav mega-nav" aria-label="Primary navigation" onPointerEnter={preloadMenu} onMouseLeave={() => setOpenMenu(undefined)}>
          <NavLink to="/shop" end onMouseEnter={() => setOpenMenu(undefined)}>Shop all</NavLink>
          {categories.map((category) => <div className="mega-item" key={category.id} onMouseEnter={() => setOpenMenu(category.id)}
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(undefined) }}>
            <NavLink to={shopPath(category.id)} onClick={() => setOpenMenu(undefined)}>{category.id === 'more' ? 'More' : category.name}</NavLink>
            <button type="button" aria-label={'Show ' + category.name + ' menu'} aria-expanded={openMenu === category.id}
              onClick={() => setOpenMenu(openMenu === category.id ? undefined : category.id)}><ChevronDown aria-hidden="true" size={14} /></button>
            {openMenu === category.id && <div className="mega-panel"><MenuTiles category={category} onSelect={() => setOpenMenu(undefined)} /></div>}
          </div>)}
          <NavLink to="/about-us" onMouseEnter={() => setOpenMenu(undefined)}>Our story</NavLink>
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
