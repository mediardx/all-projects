import { PaymentLogos } from './PaymentLogos'
import { Headphones, IndianRupee, Instagram, Mail, MessageCircle, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, shopPath } from '../data/collections'
import { googleListing } from '../data/googleReviews'
import { contact, policies } from '../data/store'
import { Wordmark } from './ui'
import '../styles/footer.css'

const trust = [
  [Truck, 'Delivery across India', 'Usually 4–9 days', '/shipping-policy'],
  [ShieldCheck, 'Secure payments', 'Processed by Razorpay', '/privacy-policy'],
  [IndianRupee, 'Cash on delivery', 'Pay the balance at your door', '/shipping-policy'],
  [RotateCcw, 'Returns', 'On eligible items, see policy', '/return-policy'],
  [Headphones, 'Need help?', 'Call, WhatsApp or email', '/contact'],
] as const

export function Footer() {
  return <footer className="site-footer">
    <ul className="shell footer-trust">{trust.map(([Icon, title, text, to]) => <li key={title}><Link to={to}><Icon size={24} aria-hidden="true" /><strong>{title}</strong><span>{text}</span></Link></li>)}</ul>
    <div className="shell footer-main">
      <div className="footer-brand">
        <Wordmark />
        <p>Bedding for good nights and slower mornings. Made in India.</p>
        <div className="footer-social">
          <a className="icon-button" aria-label="Sleepino on Instagram" href={contact.instagram}><Instagram size={19} aria-hidden="true" /></a>
          <a className="icon-button" aria-label="Email Sleepino" href={'mailto:' + contact.email}><Mail size={19} aria-hidden="true" /></a>
          <a className="icon-button" aria-label="Chat with Sleepino on WhatsApp" href={contact.whatsapp}><MessageCircle size={19} aria-hidden="true" /></a>
        </div>
      </div>
      <nav aria-label="Shop categories"><h2>Explore</h2>{categories.map((category) => <Link key={category.id} to={shopPath(category.id)}>{category.name}</Link>)}</nav>
      <nav aria-label="Customer care"><h2>Customer care</h2><Link to="/about-us">About Sleepino</Link><Link to="/orders">My orders</Link><Link to="/blog">Sleep guides</Link><Link to="/shop/ac-comforters">AC comforters</Link><Link to="/shop/satin-pillow-covers">Satin pillow covers</Link><Link to="/shop/satin-bedsheets">Satin bedsheets</Link><Link to="/shop/mattress-toppers">Mattress toppers</Link>{policies.map((policy) => <Link key={policy.slug} to={'/' + policy.slug}>{policy.name}</Link>)}</nav>
      <div className="footer-contact"><h2>Get in touch</h2><a href={contact.phoneUrl}>{contact.phone}</a><a href={'mailto:' + contact.email}>{contact.email}</a><p>Indore, Madhya Pradesh, India</p><Link to="/contact">Contact and support</Link></div>
    </div>
    <nav className="shell footer-links" aria-label="Popular collections">
      {categories.map((category) => <div key={category.id}><h2>{category.name}</h2>{category.sub.map(([id, name]) => <Link key={id} to={shopPath(id)}>{name}</Link>)}</div>)}
    </nav>
    <div className="shell footer-about">
      <h2>Bedding online from Indore, delivered across India</h2>
      <p>Sleepino offers cotton, microfiber and satin bed sheets, fitted and round elastic sheets, comforters and dohars in several weights, pillow covers, bed skirts, duvet covers and curtains. Pay an online deposit and the balance on delivery, and reach us by phone, WhatsApp or email if you need help choosing a size.</p>
    </div>
    <div className="shell footer-pay">
      <strong>We accept</strong><PaymentLogos />
      <p>Online payments are processed by Razorpay. Country of origin: India. {contact.address}.</p>
    </div>
    <div className="shell footer-bottom"><span>© {new Date().getFullYear()} Sleepino</span><span>India · INR ₹</span></div>
    <FooterScene />
  </footer>
}

// Own photos, one tile per collection.
const scenes = [
  ['sheets', 'Bed sheets', 'Crisp cotton to smooth satin', 'sheets'],
  ['comforters', 'Comforters', 'Light layers and winter warmth', 'comforters'],
  ['fitted', 'Fitted sheets', 'Stays put, corner to corner', 'fitted'],
  ['pillows', 'Pillow covers', 'The soft finishing touch', 'pillows'],
  ['satin-bedsheets', 'Satin', 'A little shine for your bedroom', 'satin-grey'],
]

function FooterScene() {
  const images = import.meta.env.BASE_URL + 'images/'
  return <section className="footer-scene" aria-labelledby="footer-scene-title">
    <header>
      <p className="eyebrow">Made in India · Delivered across India</p>
      <h2 id="footer-scene-title">You spend a third of your life in bed.<br /><em>Make it feel wonderful.</em></h2>
      <p>Rated {googleListing.rating} ★ from {googleListing.count} reviews on Google · Cash on delivery available</p>
    </header>
    <ul>{scenes.map(([id, name, line, image]) => <li key={id}><Link to={shopPath(id)}>
      <img src={images + image + '-560.webp'} srcSet={images + image + '-320.webp 320w, ' + images + image + '-560.webp 560w, ' + images + image + '-840.webp 840w'}
        sizes="(max-width: 760px) 50vw, 25vw" alt="" loading="lazy" decoding="async" />
      <span><b>{name}</b><small>{line}</small></span>
    </Link></li>)}</ul>
    <div className="footer-scene-actions">
      <Link className="button" to="/shop">Shop your new bed</Link>
      <a className="text-link" href={contact.whatsapp}>Ask us on WhatsApp</a>
    </div>
  </section>
}
