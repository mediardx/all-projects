import { useEffect } from 'react'
import faqs from '../../data/faqs.json'
import { faqSchema } from '../../data/pageMeta'
import '../../styles/faq.css'

/** FAQs for one page. Each question belongs to exactly one page, and the schema matches the visible text. */
export function Faq({ page }: { page: string }) {
  const faq = (faqs as Record<string, { title: string; items: string[][] }>)[page]

  useEffect(() => {
    if (!faq) return
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(faqSchema(page))
    document.head.appendChild(script)
    return () => script.remove()
  }, [faq, page])

  if (!faq) return null
  return <section className="section-space faq" aria-labelledby="faq-title">
    <h2 id="faq-title">{faq.title}</h2>
    <div>{faq.items.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
  </section>
}
