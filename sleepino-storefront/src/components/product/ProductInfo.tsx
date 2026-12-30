import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../../data/catalog'
import '../../styles/product-info.css'

// Summaries of the shipping and returns pages; those pages hold the full wording.
const delivery = [
  'We ship all over India.',
  'In-stock orders placed Monday to Saturday are shipped within two business days.',
  'Delivery takes 4 to 9 days at most.',
  'Shipping charges depend on order value and location, and are shown at checkout.',
  'An order can be cancelled before it is shipped.',
]
const returns = [
  'Returns and exchanges apply to select products; for most, the window is 3 days.',
  'Items must be unused and unwashed, with original packaging and tags.',
  'Customised products cannot be returned or exchanged.',
  'Where pick-up is not available, you send the item to our office.',
  'Return or exchange charges may apply.',
]

interface Props { product: Product; description: string; size?: string }

export function ProductInfo({ product, description, size }: Props) {
  const [tab, setTab] = useState(0)
  const paragraphs = description.split(/\n+/).map((line) => line.trim()).filter(Boolean)
  const facts: [string, string][] = [
    ['Brand', product.brand ?? 'Sleepino'],
    ['Material', product.material],
    ['Fabric composition', product.composition ?? ''],
    ['Selected size or set', size ?? ''],
    ...Object.entries(product.facts ?? {}).filter(([key]) => !['Brand', 'Material'].includes(key)) as [string, string][],
  ]
  const tabs = [
    { title: 'Description', body: <>{paragraphs.map((text, i) => <p key={i}>{text}</p>)}
      {product.care && <><h3>Care instructions</h3><p className="info-care">{product.care}</p></>}</> },
    { title: 'Product details', body: <dl>{facts.filter(([, value]) => value).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl> },
    { title: 'Delivery & returns', body: <>
      <h3>Delivery</h3>{product.delivery && <p>{product.delivery}</p>}<ul>{delivery.map((line) => <li key={line}>{line}</li>)}</ul>
      <Link className="text-link" to="/shipping-policy">Read the shipping policy</Link>
      <h3>Returns and exchanges</h3>{product.returns && <p>{product.returns}</p>}<ul>{returns.map((line) => <li key={line}>{line}</li>)}</ul>
      <Link className="text-link" to="/return-policy">Read the return policy</Link></> },
  ]

  return <div className="product-info">
    <div className="info-tabs" role="tablist" aria-label="About this product">
      {tabs.map((item, i) => <button key={item.title} type="button" role="tab" id={'info-tab-' + i} aria-controls={'info-panel-' + i} aria-selected={tab === i} onClick={() => setTab(i)}>{item.title}</button>)}
    </div>
    {tabs.map((item, i) => <div key={item.title} className="info-panel" role="tabpanel" id={'info-panel-' + i} aria-labelledby={'info-tab-' + i} hidden={tab !== i}>{item.body}</div>)}
  </div>
}
