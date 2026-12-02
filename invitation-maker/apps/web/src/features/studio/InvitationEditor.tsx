import { CalendarDays, ChevronLeft, Copy, Grid2X2, ImagePlus, Smile, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { InvitationPreview } from './InvitationPreview';
import { EditorPanel, EventPanel, MoodPanel, StylePanel, TemplateGallery } from './InvitationEditorPanels';
import { makePrompt, styleLabel, templates } from './invitationTemplates';
import type { ArtStyle, EventDetails, InvitationTemplate, Mood } from './invitationTemplates';
import './invitationEditor.css';

const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxPhotoBytes = 10 * 1024 * 1024;
type Panel = 'Event' | 'Style' | 'Mood' | 'Browse templates';

export function InvitationEditor() {
  const { templateId } = useParams();
  const template = templates.find(({ id }) => id === templateId);
  if (!template) return <Navigate to="/#styles" replace />;
  return <Editor template={template} />;
}

function Editor({ template }: { template: InvitationTemplate }) {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const promptPreview = useRef<HTMLTextAreaElement>(null);
  const photoRequest = useRef(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [savedEvent, setEvent] = useState<EventDetails>();
  const [styleOverride, setStyle] = useState<ArtStyle>();
  const [selectedMoods, setMoods] = useState<Mood[]>([]);
  const [editedDirection, setDirection] = useState<string>();
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string>();
  const [photoError, setPhotoError] = useState('');
  const [copied, setCopied] = useState(false);

  const event: EventDetails = savedEvent ?? { ...template.event, details: '', photoTreatment: 'blend' };
  const style = styleOverride ?? template.artStyle;
  const direction = editedDirection ?? template.artDirection;
  const prompt = makePrompt(direction, event, style, selectedMoods, photo !== null);

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    setCopied(false);
  }, [prompt]);

  useEffect(() => {
    if (!photo) {
      setPhotoUrl(undefined);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  async function selectPhoto(file?: File) {
    if (!file) return;
    const request = ++photoRequest.current;
    setPhotoError('');
    if (!photoTypes.includes(file.type) || file.size > maxPhotoBytes) {
      setPhotoError('Choose a JPG, PNG, or WebP image up to 10 MB.');
      return;
    }
    try {
      const image = await createImageBitmap(file);
      image.close();
      if (request === photoRequest.current) setPhoto(file);
    } catch {
      if (request === photoRequest.current) setPhotoError('This image could not be opened. Try another photo.');
    }
  }

  function removePhoto() {
    ++photoRequest.current;
    setPhoto(null);
    setPhotoError('');
  }

  function pickTemplate(next: InvitationTemplate) {
    if (next.id !== template.id) {
      setDirection(undefined);
      setStyle(undefined);
      navigate(`/create/${next.id}`);
    }
    setPanel(null);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      const field = promptPreview.current;
      if (field) {
        const disclosure = field.closest('details');
        if (disclosure) disclosure.open = true;
        field.focus();
        field.select();
      }
    }
  }

  return (
    <div className="invitation-editor">
      <Link className="invitation-back" to="/#styles"><ChevronLeft size={17} aria-hidden="true" /> Back to invitation styles</Link>
      <div className="invitation-editor-heading">
        <div>
          <p className="studio-kicker">Invitation editor</p>
          <h1 ref={heading} tabIndex={-1}>Make it <em>yours.</em></h1>
          <p>Start with a design, add your details, and see your invitation come together.</p>
        </div>
        <button type="button" className="invitation-secondary" onClick={() => setPanel('Browse templates')}>
          <Grid2X2 size={17} aria-hidden="true" /> Browse templates
        </button>
      </div>

      <div className="invitation-editor-layout">
        <div className="invitation-editor-controls">
          <section className="invitation-editor-box" aria-labelledby="invitation-design-title">
            <h2 id="invitation-design-title">Design brief</h2>
            <div className="invitation-template-summary">
              <img src={`/templates/${template.artwork}.jpg`} alt="" width="62" height="58" />
              <div><span>{template.occasion}</span><strong>{template.label}</strong></div>
            </div>
            <label className="invitation-control-label" htmlFor="invitation-prompt">Design prompt</label>
            <textarea id="invitation-prompt" rows={4} maxLength={1800} value={direction} onChange={(change) => setDirection(change.target.value)} />
            <div className="invitation-prompt-actions">
              <button type="button" className="invitation-text-button" onClick={copyPrompt}>
                <Copy size={15} aria-hidden="true" /> {copied ? 'Prompt copied' : 'Copy full prompt'}
              </button>
              {editedDirection !== undefined && <button type="button" className="invitation-text-button" onClick={() => setDirection(undefined)}>Reset prompt</button>}
            </div>
            <span className="invitation-sr-only" role="status">{copied ? 'Full prompt copied to the clipboard.' : ''}</span>
            <details className="invitation-prompt-disclosure">
              <summary>Review full prompt</summary>
              <textarea ref={promptPreview} aria-label="Full design prompt" rows={6} readOnly value={prompt} />
            </details>
          </section>

          <section className="invitation-editor-box" aria-labelledby="invitation-personalize-title">
            <h2 id="invitation-personalize-title">Personalize the invitation</h2>
            <div className="invitation-options">
              <button type="button" onClick={() => setPanel('Event')}><CalendarDays size={18} aria-hidden="true" /><span>Event<small>{savedEvent ? 'Details added' : 'Add details'}</small></span></button>
              <button type="button" onClick={() => setPanel('Style')}><Sparkles size={18} aria-hidden="true" /><span>Style<small>{styleLabel(style)}</small></span></button>
              <button type="button" onClick={() => setPanel('Mood')}><Smile size={18} aria-hidden="true" /><span>Mood<small>{selectedMoods.length ? `${selectedMoods.length} selected` : 'Choose moods'}</small></span></button>
            </div>
            <div className="invitation-upload">
              <div><h3>Your photo</h3><p>Replace the sample artwork with a JPG, PNG, or WebP up to 10 MB.</p></div>
              <label className="invitation-secondary invitation-upload-button">
                <ImagePlus size={17} aria-hidden="true" /> {photo ? 'Replace photo' : 'Upload photo'}
                <input type="file" accept={photoTypes.join(',')} onChange={(change) => {
                  void selectPhoto(change.currentTarget.files?.[0]);
                  change.currentTarget.value = '';
                }} />
              </label>
              {photo && <div className="invitation-file"><span>{photo.name}</span><button type="button" className="invitation-text-button" onClick={removePhoto}>Remove photo</button></div>}
              {photoError && <p className="invitation-file-error" role="alert">{photoError}</p>}
            </div>
          </section>
        </div>

        <section className="invitation-preview-panel" aria-labelledby="invitation-live-title">
          <div className="invitation-preview-heading">
            <h2 id="invitation-live-title">Live preview</h2>
            <span>{photo ? 'Your photo' : 'Template artwork'}</span>
          </div>
          <div className="invitation-preview-mat">
            <InvitationPreview template={template} event={event} style={style} moods={selectedMoods} photoUrl={photoUrl} />
          </div>
          <p>Style and mood personalize the layout. The prompt describes the artwork.</p>
        </section>
      </div>

      {panel && (
        <EditorPanel title={panel} wide={panel === 'Browse templates'} onClose={() => setPanel(null)}>
          {panel === 'Event' && <EventPanel event={event} onApply={(value) => { setEvent(value); setPanel(null); }} />}
          {panel === 'Style' && <StylePanel selected={style} onApply={(value) => { setStyle(value); setPanel(null); }} />}
          {panel === 'Mood' && <MoodPanel selected={selectedMoods} onApply={(value) => { setMoods(value); setPanel(null); }} />}
          {panel === 'Browse templates' && <TemplateGallery activeId={template.id} onSelect={pickTemplate} />}
        </EditorPanel>
      )}
    </div>
  );
}
