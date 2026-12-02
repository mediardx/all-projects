import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { InvitationPreview } from './InvitationPreview';
import { templates } from './invitationTemplates';

function visibleTemplateCount() {
  if (window.matchMedia('(max-width: 540px)').matches) return 1;
  if (window.matchMedia('(max-width: 900px)').matches) return 2;
  return 3;
}

function wrapIndex(index: number) {
  return (index + templates.length) % templates.length;
}

export function TemplateCarousel() {
  const [slide, setSlide] = useState({ index: 0, direction: 0 });
  const [visibleCount, setVisibleCount] = useState(visibleTemplateCount);
  const [isPaused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [isHovered, setHovered] = useState(false);

  useEffect(() => {
    const onResize = () => setVisibleCount(visibleTemplateCount());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (isPaused || isHovered) return;
    const timer = window.setTimeout(() => {
      setSlide((current) => ({ index: wrapIndex(current.index + 1), direction: 1 }));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [slide, isPaused, isHovered]);

  function move(direction: -1 | 1) {
    setSlide((current) => ({ index: wrapIndex(current.index + direction), direction }));
  }

  // Keep a card just outside each edge so a slide can animate across the loop.
  const track = Array.from({ length: visibleCount + 2 }, (_, offset) =>
    templates[wrapIndex(slide.index + offset - 1)],
  );

  return (
    <div
      className="studio-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Invitation templates"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(':focus-visible:not(.studio-carousel-pause)')) setPaused(true);
      }}
    >
      <div className="studio-carousel-controls">
        <button type="button" className="studio-carousel-pause" onClick={() => setPaused(!isPaused)}>
          {isPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          {isPaused ? 'Play' : 'Pause'}
        </button>
        <span aria-live={isPaused ? 'polite' : 'off'}>{slide.index + 1} of {templates.length}</span>
      </div>
      <div className="studio-carousel-row">
        <button type="button" className="studio-carousel-arrow" aria-label="Previous invitation template" onClick={() => move(-1)}>
          <ChevronLeft size={21} aria-hidden="true" />
        </button>
        <div className="studio-carousel-window" style={{ '--visible-templates': visibleCount } as CSSProperties}>
          <ul className="studio-examples" key={slide.index} data-direction={slide.direction} aria-label="Featured templates">
            {track.map((template, offset) => {
              const offscreen = offset === 0 || offset > visibleCount;
              return (
                <li className="studio-example" key={template.id} inert={offscreen} aria-hidden={offscreen}>
                  <InvitationPreview template={template} />
                  <div className="studio-example-footer">
                    <div className="studio-example-caption">
                      <h3>{template.label}</h3>
                      <p>{template.occasion}</p>
                    </div>
                    <Link
                      to={`/create/${template.id}`}
                      className="studio-style-button"
                      aria-label={`Use this style: ${template.label}`}
                    >
                      Use this style
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <button type="button" className="studio-carousel-arrow" aria-label="Next invitation template" onClick={() => move(1)}>
          <ChevronRight size={21} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
