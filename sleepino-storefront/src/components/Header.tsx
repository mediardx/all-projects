import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound } from 'lucide-react'
import { categories, shopPath } from '../data/collections'
import { useStore } from '../state/store'
import { Dialog } from './Dialog'
import { Wordmark } from './ui'

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const navigation = useRef<HTMLDivElement>(null)
  const shopButton = useRef<HTMLButtonElement>(null)
  const { count } = useStore()

  useEffect(() => {
    if (!shopOpen) return
    function outside(event: PointerEvent) {
      if (!navigation.current?.contains(event.target as Node)) setShopOpen(false)
    }
    function keyboard(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setShopOpen(false)
      shopButton.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', keyboard)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', keyboard)
    }
  }, [shopOpen])

  return <>
    <header className="site-header">
      <div className="announcement"><span aria-hidden="true" className="announcement-star">✦</span><Link to="/shop/satin-edit">Discover the satin collection</Link></div>
      <div className="shell header-inner">
        <button type="button" className="icon-button mobile-menu" aria-label="Open navigation" onClick={(event) => { event.currentTarget.focus(); setMobileOpen(true) }}><Menu aria-hidden="true" size={24} /></button>
        <Wordmark />
        <nav className="desktop-nav" aria-label="Primary navigation">
          <div ref={navigation} className="shop-menu">
            <button ref={shopButton} aria-expanded={shopOpen} aria-controls="shop-menu" type="button" onClick={() => setShopOpen(!shopOpen)}>Shop <ChevronDown aria-hidden="true" size={14} /></button>
            {shopOpen && <div id="shop-menu" className="shop-popover">
              <Link to="/shop" onClick={() => setShopOpen(false)} className="shop-menu-all">Shop all bedding</Link>
              {categories.map((category) => <Link key={category.id} to={shopPath(category.id)} onClick={() => setShopOpen(false)}>{category.name}</Link>)}
              <Link to="/shop/premium" onClick={() => setShopOpen(false)}>Premium collection</Link>
            </div>}
          </div>
          <NavLink to="/shop/sheets">Bed sheets</NavLink>
          <NavLink to="/shop/comforters">Comforters</NavLink>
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
        {categories.map((category) => <Link key={category.id} to={shopPath(category.id)} onClick={() => setMobileOpen(false)}>{category.name}</Link>)}
        <Link to="/shop/premium" onClick={() => setMobileOpen(false)}>Premium collection</Link>
        <Link to="/about-us" onClick={() => setMobileOpen(false)}>Our story</Link>
        <Link to="/saved" onClick={() => setMobileOpen(false)}>Saved items</Link>
        <Link to="/orders" onClick={() => setMobileOpen(false)}>My orders</Link>
      </nav>
    </Dialog>}
  </>
}
