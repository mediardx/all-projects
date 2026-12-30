import { Hero } from '../components/home/Hero'
import { Link } from 'react-router-dom'
import { Feather, Headphones, Truck } from 'lucide-react'
import { useState } from 'react'
import { EditorialImage, PageTitle } from '../components/ui'
import { MarketplaceTicker, ShopTheLook } from '../components/home/HomeExtras'
import { Bestsellers } from '../components/home/Bestsellers'
import { Testimonials } from '../components/home/Testimonials'
import { Faq } from '../components/shared/Faq'
import { Reveal } from '../components/Reveal'
import { categories, shopPath } from '../data/collections'


const collectionStories = [
  { label: 'Satin', asset: 'story', alt: 'Soft folds of mauve and ivory fabric', title: 'A little more', emphasis: 'luxurious.',
    text: 'Silky pillow covers, glossy sheets and colours that change softly in the light.', link: '/shop/satin-edit', action: 'Explore satin' },
  { label: 'Fitted', asset: 'fitted', alt: 'A sage sheet fitted snugly around the mattress', title: 'A better', emphasis: 'fit.',
    text: 'Easy-care microfiber and fitted corners for a sheet that stays tucked in.', link: '/shop/microfiber-fitted', action: 'Explore fitted sheets' },
  { label: 'Comforters', asset: 'comforters', alt: 'A folded burgundy comforter in afternoon sun', title: 'Make it', emphasis: 'cosier.',
    text: 'Choose an all-season layer or a heavier comforter for cold nights.', link: '/shop/comforters', action: 'Explore comforters' },
]

export default function Home() {
  const [selectedStory, setSelectedStory] = useState(0)
  const story = collectionStories[selectedStory]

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

    {/* Order follows the shopper: find a category, see what sells, get ideas, check reviews, then explore. */}
    <Bestsellers />

    <ShopTheLook />

    <Testimonials />

    <section className="shell section-space editorial-section" aria-labelledby="editorial-title">
      <Reveal className="editorial-feature">
        <div className="feature-media"><EditorialImage asset={story.asset} alt={story.alt} sizes="(max-width: 760px) 92vw, 54vw" /></div>
        <div className="feature-copy">
          <div className="feature-story" aria-live="polite">
            <p className="eyebrow">Bedding collections</p>
            <h2 id="editorial-title">{story.title} <em>{story.emphasis}</em></h2>
            <p>{story.text}</p>
            <Link to={story.link} className="button button-light">{story.action}</Link>
          </div>
          <div className="feature-tabs" role="group" aria-label="Choose a spotlight collection">
            {collectionStories.map((item, index) => <button type="button" key={item.label} aria-pressed={selectedStory === index} onClick={() => setSelectedStory(index)}>{item.label}</button>)}
          </div>
        </div>
      </Reveal>
    </section>

    <MarketplaceTicker />

    <div className="shell"><Faq page="home" /></div>
  </>
}
