import { IconArrow } from './icons';

/* A one-line notice above the nav, on every page. The copy comes from the
   layout, which also leaves it off the page it links to. */

interface AnnouncementProps {
  text: string;
  link: { label: string, href: string };
}

export function Announcement({ text, link }: AnnouncementProps) {
  return (
    <div className="border-b border-hairline bg-indigo-tint text-indigo-ink">
      <p className="site-container py-2.5 text-center text-sm leading-[1.5]">
        {text}{' '}
        <a
          href={link.href}
          className="inline-flex items-center gap-1 font-medium whitespace-nowrap underline underline-offset-2 transition-colors duration-150 hover:text-indigo"
        >
          {link.label} <IconArrow size={14} />
        </a>
      </p>
    </div>
  );
}
