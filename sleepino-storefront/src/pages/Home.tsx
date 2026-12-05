import { Link } from 'react-router-dom'
import { Feather, Headphones, Sparkle, Truck } from 'lucide-react'
import { useState } from 'react'
import { EditorialImage, PageTitle } from '../components/ui'
import { ProductCard } from '../components/ProductCard'
import { Reveal } from '../components/Reveal'
import { type Product } from '../data/catalog'
import { categories, shopPath } from '../data/collections'
import featuredData from '../data/featured.json'
import { storeUrl } from '../data/store'

const featured = featuredData as Product[]
const imageBase = import.meta.env.BASE_URL + 'images/'
const feedback = [
  { name: 'Rajalaxmi', summary: 'Found the fitted sheet soft and lightweight, with a smooth feel.' },
  { name: 'Megha', summary: 'Liked how soft and comfortable the fabric felt against the skin.' },
  { name: 'Rubi', summary: 'Found the fitted sheet breathable in humid Mumbai weather and liked the snug fit.' },
]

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
    <section className="shell hero-wrap" aria-labelledby="hero-title">
      <div className="hero">
        <div className="hero-copy">
          <p className="eyebrow hero-kicker"><Sparkle size={15} aria-hidden="true" /> The art of resting well</p>
          <h1 id="hero-title">Good nights.<br /><em>Softer mornings.</em></h1>
          <p className="hero-description">Bedding you’ll look forward to coming home to. Find your favourite feel, from crisp cotton to silky satin.</p>
          <Link className="button button-primary" to="/shop">Shop the collection</Link>
        </div>
        <div className="hero-visual">
          <img src={imageBase + 'hero-960.webp'} srcSet={imageBase + 'hero-640.webp 640w, ' + imageBase + 'hero-960.webp 960w, ' + imageBase + 'hero-1440.webp 1440w'}
            sizes="(max-width: 760px) calc(100vw - 32px), (max-width: 1500px) 56vw, 790px" alt="Wine-coloured bedding and cream pillows in a sunlit bedroom"
            width="1440" height="960" fetchPriority="high" />
        </div>
      </div>
    </section>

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

    <section className="spotlight section-space" aria-labelledby="spotlight-title">
      <Reveal className="shell">
        <div className="section-heading">
          <div><p className="eyebrow">The Sleepino edit</p><h2 id="spotlight-title">In the spotlight.</h2></div>
          <Link to="/shop/spotlight" className="text-link">View the spotlight collection</Link>
        </div>
        <div className="product-grid">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        <p className="image-note">Editorial imagery. See individual listings for product photos and availability.</p>
      </Reveal>
    </section>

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

    <section className="shell section-space review-section" aria-labelledby="feedback-title">
      <Reveal>
        <div className="section-heading">
          <div><p className="eyebrow">Customer feedback</p><h2 id="feedback-title">From Sleepino bedrooms.</h2></div>
          <a className="text-link" href={storeUrl}>Read reviews on Sleepino</a>
        </div>
        <div className="review-grid">
          {feedback.map((review) => <article key={review.name}><span className="review-mark" aria-hidden="true">✳</span><p>{review.summary}</p><h3>{review.name} <span>· Fitted sheet review</span></h3></article>)}
        </div>
      </Reveal>
    </section>
  </>
}
