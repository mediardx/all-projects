import { Hero } from '../components/home/Hero'
import { Link } from 'react-router-dom'
import { Feather, Headphones, Truck } from 'lucide-react'
import { EditorialImage, PageTitle } from '../components/ui'
import { categories, shopPath } from '../data/collections'


import { lazy } from 'react'
import { DeferredSection } from '../components/DeferredSection'

const Bestsellers = lazy(() => import('../components/home/Bestsellers').then((m) => ({ default: m.Bestsellers })))
const ShopTheLook = lazy(() => import('../components/home/HomeExtras').then((m) => ({ default: m.ShopTheLook })))
const MarketplaceTicker = lazy(() => import('../components/home/HomeExtras').then((m) => ({ default: m.MarketplaceTicker })))
const Testimonials = lazy(() => import('../components/home/Testimonials').then((m) => ({ default: m.Testimonials })))
const HomeEditorial = lazy(() => import('../components/home/HomeEditorial').then((m) => ({ default: m.HomeEditorial })))
const Faq = lazy(() => import('../components/shared/Faq').then((m) => ({ default: m.Faq })))

export default function Home() {

  return <>
    <PageTitle title="" />
    <Hero />

    <div className="shell benefits" aria-label="Shopping with Sleepino">
      <div><Feather aria-hidden="true" size={22} /><span>Made in India</span></div>
      <Link to="/shipping-policy"><Truck aria-hidden="true" size={22} /><span>India delivery</span></Link>
      <Link to="/contact"><Headphones aria-hidden="true" size={22} /><span>Here to help</span></Link>
    </div>

    <section className="shell section-space category-section" aria-labelledby="categories-title">
      <div className="section-heading">
        <div><p className="eyebrow">Shop by category</p><h2 id="categories-title">Find your kind of soft.</h2></div>
        <Link className="text-link" to="/collections">View all categories</Link>
      </div>
      <div className="category-grid">
        {categories.slice(0, 4).map((category) => <Link className="category-card" to={shopPath(category.id)} key={category.id}>
          <div className="category-media"><EditorialImage asset={category.image} alt="" /></div>
          <h3>{category.name}</h3><p>{category.description}</p>
        </Link>)}
      </div>
    </section>

    <DeferredSection label="bestsellers" desktop={760} mobile={720}><Bestsellers /></DeferredSection>
    <DeferredSection label="shop the look" desktop={670} mobile={670}><ShopTheLook /></DeferredSection>
    <DeferredSection label="customer reviews" desktop={770} mobile={870}><Testimonials /></DeferredSection>
    <DeferredSection label="bedding guides" desktop={435} mobile={570}><HomeEditorial /></DeferredSection>
    <DeferredSection label="marketplace links" desktop={150} mobile={150}><MarketplaceTicker /></DeferredSection>
    <DeferredSection label="frequently asked questions" desktop={550} mobile={550}><div className="shell"><Faq page="home" /></div></DeferredSection>
  </>
}
