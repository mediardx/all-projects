import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { moods, photoTreatments, styles, templateCategories, templates } from './invitationTemplates';
import type { ArtStyle, EventDetails, InvitationTemplate, Mood, PhotoTreatment } from './invitationTemplates';

export function EditorPanel({ title, wide, children, onClose }: {
  title: string;
  wide: boolean;
  children: ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      requestAnimationFrame(() => {
        if (!element.isConnected && trigger instanceof HTMLElement && trigger.isConnected) {
          trigger.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  return (
    <dialog className={wide ? 'invitation-dialog invitation-dialog--gallery' : 'invitation-dialog'}
      aria-labelledby="invitation-dialog-title" ref={dialog} onClose={onClose}>
      <div className="invitation-dialog-heading">
        <h2 id="invitation-dialog-title">{title}</h2>
        <button type="button" className="studio-carousel-arrow" aria-label={`Close ${title.toLowerCase()}`} onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function EventPanel({ event, onApply }: { event: EventDetails; onApply: (value: EventDetails) => void }) {
  const [draft, setDraft] = useState(event);
  const [titleError, setTitleError] = useState(false);

  return (
    <form className="invitation-form" onSubmit={(submit) => {
      submit.preventDefault();
      if (!draft.title.trim()) {
        setTitleError(true);
        return;
      }
      onApply({ ...draft, title: draft.title.trim() });
    }}>
      <label htmlFor="event-title">Event title <span aria-hidden="true">*</span></label>
      <input id="event-title" required maxLength={80} value={draft.title}
        aria-describedby="event-title-hint" aria-invalid={titleError}
        onChange={(change) => { setDraft({ ...draft, title: change.target.value }); setTitleError(false); }} />
      <p id="event-title-hint" className="invitation-field-hint" role={titleError ? 'alert' : undefined}>
        {titleError ? 'Enter an event title.' : 'Event title is required. All other details are optional.'}
      </p>
      <label htmlFor="event-date">Date &amp; time</label>
      <input id="event-date" placeholder="e.g. Saturday, May 16 at 2 PM" maxLength={85}
        value={draft.date} onChange={(change) => setDraft({ ...draft, date: change.target.value })} />
      <label htmlFor="event-location">Location or address</label>
      <input id="event-location" placeholder="e.g. The Garden House, 12 Rose Lane" maxLength={120}
        value={draft.location} onChange={(change) => setDraft({ ...draft, location: change.target.value })} />
      <label htmlFor="event-details">Additional details</label>
      <textarea id="event-details" rows={3} placeholder="e.g. Dinner is served at 7 PM. RSVP by May 3." maxLength={280}
        value={draft.details} onChange={(change) => setDraft({ ...draft, details: change.target.value })} />
      <label htmlFor="event-photo-treatment">Handling of your photo</label>
      <select id="event-photo-treatment" value={draft.photoTreatment}
        onChange={(change) => setDraft({ ...draft, photoTreatment: change.target.value as PhotoTreatment })}>
        {photoTreatments.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
      <button type="submit" className="studio-style-button">Add details</button>
    </form>
  );
}

export function StylePanel({ selected, onApply }: { selected: ArtStyle; onApply: (value: ArtStyle) => void }) {
  const [draft, setDraft] = useState(selected);

  return (
    <form className="invitation-form" onSubmit={(submit) => { submit.preventDefault(); onApply(draft); }}>
      <fieldset className="invitation-choice-list">
        <legend className="invitation-sr-only">Artwork styles</legend>
        {styles.map(({ id, label }) => (
          <label key={id}>
            <span>{label}</span>
            <input type="radio" name="invitation-art-style" value={id} checked={draft === id} onChange={() => setDraft(id)} />
          </label>
        ))}
      </fieldset>
      <button type="submit" className="studio-style-button">Apply style</button>
    </form>
  );
}

export function MoodPanel({ selected, onApply }: { selected: Mood[]; onApply: (value: Mood[]) => void }) {
  const [draft, setDraft] = useState(selected);

  return (
    <form className="invitation-form" onSubmit={(submit) => { submit.preventDefault(); onApply(draft); }}>
      <fieldset className="invitation-choice-list">
        <legend className="invitation-sr-only">Invitation moods</legend>
        {moods.map((mood) => (
          <label key={mood}>
            <span>{mood}</span>
            <input type="checkbox" checked={draft.includes(mood)}
              onChange={() => setDraft((current) => current.includes(mood) ? current.filter((item) => item !== mood) : [...current, mood])} />
          </label>
        ))}
      </fieldset>
      <button type="submit" className="studio-style-button">Add mood</button>
    </form>
  );
}

export function TemplateGallery({ activeId, onSelect }: { activeId: string; onSelect: (template: InvitationTemplate) => void }) {
  const [category, setCategory] = useState('All');
  const matchingTemplates = category === 'All' ? templates : templates.filter(({ occasion }) => occasion === category);

  return (
    <>
      <div className="invitation-gallery-filters" role="group" aria-label="Filter templates by occasion">
        {templateCategories.map((filter) => (
          <button key={filter} type="button" aria-pressed={category === filter} onClick={() => setCategory(filter)}>{filter}</button>
        ))}
      </div>
      <ul className="invitation-gallery">
        {matchingTemplates.map((template) => (
          <li key={template.id}>
            <button type="button" className="invitation-gallery-card" aria-current={template.id === activeId ? 'true' : undefined}
              onClick={() => onSelect(template)}>
              <img src={`/templates/${template.artwork}.jpg`} alt="" width="840" height="560" loading="lazy" />
              <span><strong>{template.label}</strong><small>{template.occasion}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
