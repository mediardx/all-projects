import type { ArtStyle, EventDetails, InvitationTemplate, Mood } from './invitationTemplates';

type Props = {
  template: InvitationTemplate;
  event?: EventDetails;
  style?: ArtStyle;
  moods?: Mood[];
  photoUrl?: string;
};

export function InvitationPreview({ template, event, style, moods, photoUrl }: Props) {
  const { title, date, location } = event ?? template.event;

  return (
    <div
      className={`studio-sample studio-sample--${template.theme}`}
      data-art-style={style}
      data-mood={moods?.join(' ')}
      data-photo-treatment={photoUrl ? event?.photoTreatment : undefined}
    >
      <img
        className="studio-sample-art"
        src={photoUrl ?? `/templates/${template.artwork}.jpg`}
        alt={photoUrl ? 'Your uploaded photo' : ''}
        width="840"
        height="560"
      />
      <div className="studio-sample-paper">
        <span>{template.overline}</span>
        <strong>{title.trim() || 'Your invitation'}</strong>
        {(date || location) && <span>{[date, location].filter(Boolean).join(' · ')}</span>}
        {event?.details && <span className="invitation-extra-details">{event.details}</span>}
      </div>
    </div>
  );
}
