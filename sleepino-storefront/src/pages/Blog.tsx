import { type MouseEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Breadcrumb, Empty, PageHeading, PageTitle } from '../components/ui'
import posts from '../data/blogs.json'
import { markdownHtml } from '../data/markdown'
import { postJsonLd } from '../data/seo'
import '../styles/blog.css'

export default function Blog() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const post = posts.find((item) => item.slug === slug)
  // Keep links inside the article on the client router.
  function follow(event: MouseEvent) {
    const href = (event.target as Element).closest('a')?.getAttribute('href')
    if (href?.startsWith('/') && !event.ctrlKey && !event.metaKey) { event.preventDefault(); navigate(href) }
  }

  if (!slug) return <div className="shell route-shell">
    <PageTitle title="Sleep guides" /><Breadcrumb items={[{ label: 'Sleep guides' }]} /><PageHeading title="Sleep guides" />
    <ul className="blog-list">{posts.map((item) => <li key={item.slug}><h2><Link to={'/blog/' + item.slug}>{item.title}</Link></h2><p>{item.description}</p></li>)}</ul>
  </div>
  if (!post) return <div className="shell route-shell"><PageTitle title="Guide not found" noindex /><Empty title="We couldn't find that guide."><Link className="button button-primary" to="/blog">All guides</Link></Empty></div>
  return <div className="shell route-shell">
    <PageTitle title={post.seoTitle} description={post.description} jsonLd={postJsonLd(post)} />
    <Breadcrumb items={[{ label: 'Sleep guides', to: '/blog' }, { label: post.title }]} />
    <article className="post" onClick={follow}><h1>{post.title}</h1><div dangerouslySetInnerHTML={{ __html: markdownHtml(post.body) }} /></article>
  </div>
}
