import { Instagram, Mail, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, shopPath } from '../data/collections'
import { contact, policies } from '../data/store'
import { Wordmark } from './ui'

export function Footer() {
  return <footer className="site-footer">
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
      <nav aria-label="Customer care"><h2>Customer care</h2><Link to="/about-us">About Sleepino</Link><Link to="/orders">My orders</Link>{policies.map((policy) => <Link key={policy.slug} to={'/' + policy.slug}>{policy.name}</Link>)}</nav>
      <div className="footer-contact"><h2>Get in touch</h2><a href={contact.phoneUrl}>{contact.phone}</a><a href={'mailto:' + contact.email}>{contact.email}</a><p>Indore, Madhya Pradesh, India</p><Link to="/contact">Contact and support</Link></div>
    </div>
    <div className="shell footer-bottom"><span>© {new Date().getFullYear()} Sleepino</span><div className="management-actions"><Link to="/admin/products">Catalog upload</Link><Link to="/admin/orders">Store management</Link></div><span>India · INR ₹</span></div>
  </footer>
}
