import { Link } from 'react-router-dom'
import { hubCopy } from '../../data/hubCopy'
import '../../styles/blog.css'

export function HubNotes({ path }: { path: string }) {
  const hub = hubCopy[path]
  if (!hub) return null
  return <section className="hub-copy">
    <p>{hub.intro}</p>
    {hub.sections.map(([name, text]) => <div key={name}><h2>{name}</h2><p>{text}</p></div>)}
    <nav aria-label="Related">{hub.links.map(([name, href]) => <Link className="text-link" to={href} key={href}>{name}</Link>)}</nav>
  </section>
}
