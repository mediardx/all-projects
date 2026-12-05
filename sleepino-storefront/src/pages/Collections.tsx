import { Link } from 'react-router-dom'
import { categories, shopPath } from '../data/collections'
import { Breadcrumb, EditorialImage, PageHeading, PageTitle } from '../components/ui'

export default function Collections() {
  return <div className="shell route-shell">
    <PageTitle title="Bedding categories" />
    <Breadcrumb items={[{ label: 'Categories' }]} />
    <PageHeading title="Shop by category" />
    <div className="category-grid collections-grid">
      {categories.map((category) => <article className="category-card" key={category.id}>
        <Link to={shopPath(category.id)}>
          <div className="category-media"><EditorialImage asset={category.image} alt="" /></div>
          <h2>{category.name}</h2><p>{category.description}</p>
        </Link>
        <div className="chip-list">{category.sub.map(([id, label]) => <Link key={id} to={shopPath(id)} className="chip">{label}</Link>)}</div>
      </article>)}
    </div>
  </div>
}
