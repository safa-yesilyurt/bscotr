import { useSiteContent } from '../context/SiteContentContext';

export default function AnnouncementBar({ barRef }) {
  const { content } = useSiteContent();
  const announcement = content.announcement || {};

  if (announcement.visible === false) {
    return null;
  }

  return (
    <div className="announcement" ref={barRef}>
      {announcement.text}
      {announcement.brandSuffix ? (
        <>
          {' '}
          <span>•</span> {announcement.brandSuffix}
        </>
      ) : null}
    </div>
  );
}
