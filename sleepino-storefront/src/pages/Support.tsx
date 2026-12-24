import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Breadcrumb, EditorialImage, PageHeading, PageTitle } from '../components/ui'
import { contact, policies } from '../data/store'
import policyContent from '../data/policyContent.json'

type Block = { type: string; text?: string; items?: string[] }
const content: Record<string, Block[]> = policyContent

export function PolicyPage() {
  const { pathname } = useLocation()
  const slug = pathname.split('/')[1]
  const policy = policies.find((entry) => entry.slug === slug)
  if (!policy) return null
  return <div className="shell route-shell">
    <PageTitle title={policy.name} />
    <Breadcrumb items={[{ label: policy.name }]} />
    <PageHeading title={policy.name} eyebrow="Customer care" />
    <article className="prose-content">
      {content[slug]?.map((block, index) => {
        if (block.type === 'h2') return <h2 key={index}>{block.text}</h2>
        if (block.type === 'ul' || block.type === 'ol') {
          const List = block.type
          return <List key={index}>{block.items?.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</List>
        }
        return <p key={index}>{block.text}</p>
      })}
      {slug === 'privacy-policy' && <section>
        <h2>Information used by this storefront</h2>
        <p>Your bag and saved items are stored in your browser. When you place an order, we store your delivery details, selected items and order status in our database to fulfil and support the order. Online deposits are processed by Razorpay. We store payment references and the amount paid, not your card or bank credentials. Your private tracking code lets you access your order status.</p>
        <p>Contact Sleepino if you have questions about your personal information.</p>
      </section>}
      <div className="policy-links"><Link className="button button-primary" to="/contact">Contact Sleepino</Link>
        {policies.filter((entry) => entry.slug !== slug).map((entry) => <Link key={entry.slug} to={'/' + entry.slug} className="text-link">{entry.name}</Link>)}
      </div>
    </article>
  </div>
}

export function About() {
  return <div className="shell route-shell">
    <PageTitle title="Our story" /><Breadcrumb items={[{ label: 'Our story' }]} />
    <div className="about-feature">
      <div className="about-copy"><p className="eyebrow">Our story</p><h1>Good nights<br />begin here.</h1>
        {content['about-us']?.map((block, index) => <p key={index}>{block.text}</p>)}
        <p>Sleepino is based in Indore, Madhya Pradesh. Explore bed sheets, comforters, pillow covers and finishing touches in a range of fabrics, colours and sizes.</p>
        <Link className="button button-primary" to="/shop">Explore the collection</Link>
      </div>
      <EditorialImage asset="story" alt="Draped mauve and ivory bedding fabric" sizes="(max-width: 760px) 93vw, 52vw" eager />
    </div>
  </div>
}

export function Contact() {
  const contactItems = [
    { name: 'Call Sleepino', value: contact.phone, href: contact.phoneUrl, Icon: Phone },
    { name: 'WhatsApp', value: '+91 62668 75094', href: contact.whatsapp, Icon: MessageCircle },
    { name: 'Email', value: contact.email, href: 'mailto:' + contact.email, Icon: Mail },
    { name: 'Instagram', value: '@_sleepino_', href: contact.instagram, Icon: Instagram },
  ]
  return <div className="shell route-shell">
    <PageTitle title="Contact and support" /><Breadcrumb items={[{ label: 'Contact and support' }]} />
    <PageHeading title="How can we help?" eyebrow="Sleepino customer care">Get help with sizing, delivery, returns or an existing order.</PageHeading>
    <div className="contact-grid">
      {contactItems.map(({ name, value, href, Icon }) => <a className="contact-card" key={name} href={href}><Icon aria-hidden="true" size={23} /><h2>{name}</h2><p>{value}</p></a>)}
      <section className="contact-card"><MapPin aria-hidden="true" size={23} /><h2>Sleepino in Indore</h2><p>{contact.address}</p></section>
    </div>
  </div>
}
