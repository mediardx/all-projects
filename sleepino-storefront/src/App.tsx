import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Empty, Loading, PageTitle } from './components/ui'
import { categories, edits, officialId, shopPath } from './data/collections'
import { policies } from './data/store'
import Home from './pages/Home'
import { StoreProvider, useStoreMessage } from './state/store'
import { PageEffects } from './components/layout/PageEffects'
import { Tilt } from './components/layout/Tilt'

const Reviews = lazy(() => import('./pages/Reviews').then((module) => ({ default: module.Reviews })))
const Blog = lazy(() => import('./pages/Blog'))
const StoreManagement = lazy(() => import('./pages/StoreManagement'))
const CatalogUpload = lazy(() => import('./pages/CatalogUpload'))
const Shop = lazy(() => import('./pages/Shop'))
const Collections = lazy(() => import('./pages/Collections'))
const Product = lazy(() => import('./pages/Product'))
const Bag = lazy(() => import('./pages/Commerce').then((module) => ({ default: module.Bag })))
const Checkout = lazy(() => import('./pages/Checkout').then((module) => ({ default: module.Checkout })))
const Orders = lazy(() => import('./pages/Checkout').then((module) => ({ default: module.Orders })))
const Saved = lazy(() => import('./pages/Commerce').then((module) => ({ default: module.Saved })))
const About = lazy(() => import('./pages/Support').then((module) => ({ default: module.About })))
const Contact = lazy(() => import('./pages/Support').then((module) => ({ default: module.Contact })))
const Policy = lazy(() => import('./pages/Support').then((module) => ({ default: module.PolicyPage })))

function NotFound() {
  return <div className="shell route-shell"><PageTitle title="Page not found" /><h1 className="sr-only">Page not found</h1><Empty title="This page has drifted away."><Link className="button button-primary" to="/">Go to the homepage</Link></Empty></div>
}

class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (!this.state.failed) return this.props.children
    return <Empty title="This page couldn’t load."><button className="button button-primary" type="button" onClick={() => window.location.reload()}>Reload page</button></Empty>
  }
}

function OriginalCollection() {
  const { id } = useParams()
  for (const category of categories) {
    if (officialId(category.official) === id) return <Navigate replace to={shopPath(category.id)} />
    const match = category.sub.find((entry) => officialId(entry[2]) === id)
    if (match) return <Navigate replace to={shopPath(match[0])} />
  }
  const edit = edits.find((entry) => officialId(entry.official) === id)
  return edit ? <Navigate replace to={shopPath(edit.id)} /> : <NotFound />
}

function Storefront() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const message = useStoreMessage()
  const previousPath = useRef(location.pathname)
  const page = useRef<HTMLElement>(null)

  useEffect(() => {
    if (previousPath.current === location.pathname) return
    previousPath.current = location.pathname
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
    page.current?.focus({ preventScroll: true })
  }, [location.pathname, navigationType])

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Header key={location.pathname} />
    <main id="main-content" ref={page} tabIndex={-1}>
      <RouteErrorBoundary key={location.pathname}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route index element={<Home />} />
            <Route path="admin/orders" element={<StoreManagement />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="blog/:slug?" element={<Blog />} />
            <Route path="admin/products" element={<CatalogUpload />} />
            <Route path="featured/all-products" element={<Navigate replace to="/shop" />} />
            <Route path="featured/new-arrivals" element={<Navigate replace to="/shop?sort=new" />} />
            <Route path="featured/best-sellers" element={<Navigate replace to="/shop/spotlight" />} />
            <Route path="collections" element={<Collections />} />
            <Route path="shop" element={<Shop />} />
            <Route path="shop/satin-sheets" element={<Navigate replace to="/shop/satin-bedsheets" />} />
            <Route path="shop/:collection" element={<Shop />} />
            <Route path="search" element={<Shop search />} />
            <Route path="product/:id/:slug?" element={<Product />} />
            <Route path=":slug/catalogue/:id/:sku?" element={<Product />} />
            <Route path=":slug/collection/:id" element={<OriginalCollection />} />
            <Route path="saved" element={<Saved />} />
            <Route path="bag" element={<Bag />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="about-us" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="contact-us" element={<Navigate to="/contact" replace />} />
            {policies.map((policy) => <Route key={policy.slug} path={policy.slug} element={<Policy />} />)}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
      <div className={message ? 'toast toast-visible' : 'toast'} role="status">{message && <><Check aria-hidden="true" size={19} /><span>{message}</span><Link to={message.includes('your bag') ? '/bag' : '/saved'}>{message.includes('your bag') ? 'View bag' : 'View saved'}</Link></>}</div>
    </main>
    <Footer />
    <PageEffects /><Tilt />
  </>
}

export default function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL}><StoreProvider><Storefront /></StoreProvider></BrowserRouter>
}
