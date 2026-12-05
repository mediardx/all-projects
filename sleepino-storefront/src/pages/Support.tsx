import { Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Breadcrumb, EditorialImage, PageHeading, PageTitle } from '../components/ui'
import { contact, storeUrl } from '../data/store'

const policyContent: Record<string, { title: string; lead: string; sections: { title: string; text: string }[] }> = {
  'shipping-policy': {
    title: 'Shipping policy', lead: 'Sleepino delivers across India.',
    sections: [
      { title: 'Processing', text: 'Orders placed Monday through Saturday are generally processed on the same or following business day. In-stock items typically ship within two business days of the order.' },
      { title: 'Delivery estimates', text: 'The published delivery estimate is 4–9 days. Check the selected item and delivery postcode for its current estimate.' },
      { title: 'Shipping charges', text: 'Any delivery charges depend on the order value and delivery location and are shown at official checkout.' },
    ],
  },
  'return-policy': {
    title: 'Return policy', lead: 'Eligibility and timelines depend on the product.',
    sections: [
      { title: 'Before shipping', text: 'Request cancellation before the order ships. After dispatch, use the order support channel for assistance.' },
      { title: 'Returns and exchanges', text: 'Select items qualify for a return or exchange. The standard window is three days for most eligible items. The product listing gives the applicable window and conditions.' },
      { title: 'Item condition', text: 'Eligible items should be unused, unwashed, and in their original packaging with tags. Customized items are excluded.' },
      { title: 'Collection and charges', text: 'You may be asked to send the parcel back if pickup is unavailable. Fees can vary by case. Contact Sleepino with your order details.' },
    ],
  },
  'privacy-policy': {
    title: 'Privacy policy', lead: 'This storefront saves your bag and saved items in this browser. Sleepino handles account and payment information on its live store.',
    sections: [
      { title: 'Order information', text: 'When you continue to the live store, Sleepino can use the details you provide to process transactions, help you with your order, and arrange delivery.' },
      { title: 'Fulfilment', text: 'Couriers and fulfilment providers may receive the contact information they need to complete an order.' },
      { title: 'Browser data', text: 'You can clear saved items and bag contents by removing site data in your browser. Review the full merchant policy for its practices.' },
    ],
  },
  'terms-and-conditions': {
    title: 'Terms of service', lead: 'The live Sleepino store publishes the terms for its products and orders.',
    sections: [
      { title: 'Catalog and offers', text: 'Prices, availability, and offers can change. Check the official product listing and checkout for the current details.' },
      { title: 'Appearance and fit', text: 'Screen settings can affect colour appearance. Verify photos, product measurements, and specifications on Sleepino before ordering.' },
      { title: 'Returns', text: 'Refer to the listing and the merchant return policy for eligibility and deadlines.' },
    ],
  },
}

export function PolicyPage() {
  const { pathname } = useLocation()
  const policy = policyContent[pathname.split('/')[1]]
  return <div className="shell route-shell">
    <PageTitle title={policy.title} />
    <Breadcrumb items={[{ label: policy.title }]} />
    <PageHeading title={policy.title} eyebrow="Customer care">{policy.lead}</PageHeading>
    <article className="prose-content">
      {policy.sections.map(({ title, text }) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}
      <div className="policy-links"><a className="button button-primary" href={storeUrl + pathname}>Read the full official policy</a><Link to="/contact" className="text-link">Contact Sleepino</Link></div>
    </article>
  </div>
}

export function About() {
  return <div className="shell route-shell">
    <PageTitle title="Our story" /><Breadcrumb items={[{ label: 'Our story' }]} />
    <div className="about-feature">
      <div className="about-copy"><p className="eyebrow">Our story</p><h1>Good nights<br />begin here.</h1>
        <p>Sleepino is a small Indian enterprise based in Indore, Madhya Pradesh. The collection brings together bed sheets, comforters, pillow covers and the finishing touches that make a bedroom feel like home.</p>
        <p>Explore everyday cotton, easy-care microfiber and smooth satin in a range of colours and sizes.</p>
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
