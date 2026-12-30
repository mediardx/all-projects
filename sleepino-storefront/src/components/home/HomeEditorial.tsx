import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EditorialImage } from '../ui'
import { Reveal } from '../Reveal'

const collectionStories = [
  { label: 'Satin', asset: 'story', alt: 'Soft folds of mauve and ivory fabric', title: 'A little more', emphasis: 'luxurious.',
    text: 'Silky pillow covers, glossy sheets and colours that change softly in the light.', link: '/shop/satin-edit', action: 'Explore satin' },
  { label: 'Fitted', asset: 'fitted', alt: 'A sage sheet fitted snugly around the mattress', title: 'A better', emphasis: 'fit.',
    text: 'Easy-care microfiber and fitted corners for a sheet that stays tucked in.', link: '/shop/microfiber-fitted', action: 'Explore fitted sheets' },
  { label: 'Comforters', asset: 'comforters', alt: 'A folded burgundy comforter in afternoon sun', title: 'Make it', emphasis: 'cosier.',
    text: 'Choose an all-season layer or a heavier comforter for cold nights.', link: '/shop/comforters', action: 'Explore comforters' },
]

export function HomeEditorial() {
  const [selectedStory, setSelectedStory] = useState(0)
  const story = collectionStories[selectedStory]
  return <>
    <section className="shell section-space editorial-section" aria-labelledby="editorial-title">
      <Reveal className="editorial-feature">
        <div className="feature-media"><EditorialImage asset={story.asset} alt={story.alt} sizes="(max-width: 760px) 92vw, 54vw" /></div>
        <div className="feature-copy">
          <div className="feature-story" aria-live="polite">
            <p className="eyebrow">Bedding collections</p>
            <h2 id="editorial-title">{story.title} <em>{story.emphasis}</em></h2>
            <p>{story.text}</p>
            <Link to={story.link} className="button button-light">{story.action}</Link>
          </div>
          <div className="feature-tabs" role="group" aria-label="Choose a spotlight collection">
            {collectionStories.map((item, index) => <button type="button" key={item.label} aria-pressed={selectedStory === index} onClick={() => setSelectedStory(index)}>{item.label}</button>)}
          </div>
        </div>
      </Reveal>
    </section>

  </>
}
