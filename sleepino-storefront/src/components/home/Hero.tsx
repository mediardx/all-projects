import { Link } from 'react-router-dom'
import { googleListing } from '../../data/googleReviews'
import './hero.css'

const images = import.meta.env.BASE_URL + 'images/'
// Back to front. The last one sits nearest, so it loads first.
const layers = [
  ['satin-white', 'Ivory satin bedding in morning light'],
  ['fitted', 'Sage fitted sheet on a wooden bed'],
  ['comforters', 'Wine-coloured quilted comforter'],
]

export function Hero() {
  return <section className="shell home-hero" aria-labelledby="hero-title">
    <div className="home-hero-copy">
      <p className="eyebrow">Made in India · Delivered across India</p>
      <h1 id="hero-title">Soft bed sheets, <em>made for Indian homes.</em></h1>
      <p>Sheets, comforters and pillow covers from crisp cotton to silky satin, starting at ₹495.</p>
      <div className="home-hero-actions">
        <Link className="button" to="/shop">Shop bestsellers</Link>
        <Link to="/shop/satin-edit">Explore satin</Link>
      </div>
      <p className="home-hero-proof"><span aria-hidden="true">★★★★★</span> {googleListing.rating} from {googleListing.count} Google reviews</p>
    </div>
    <div className="home-hero-layers">{layers.map(([name, alt]) => <img key={name} src={images + name + '-560.webp'}
      srcSet={images + name + '-320.webp 320w, ' + images + name + '-560.webp 560w, ' + images + name + '-840.webp 840w'}
      sizes="(max-width: 760px) 56vw, 420px" alt={alt} width="560" height="700" fetchPriority="high" />)}</div>
  </section>
}
