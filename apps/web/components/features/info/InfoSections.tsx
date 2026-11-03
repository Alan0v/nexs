import type { InfoSection } from '@/lib/info-pages';

/** A page's sections: a heading, then paragraphs and/or a list. */
export function InfoSections({ sections }: { sections: InfoSection[] }) {
  return (
    <div className="grid gap-[clamp(28px,4vw,44px)]">
      {sections.map((section) => (
        <section key={section.heading} className="grid gap-3">
          <h2 className="text-[clamp(1.4rem,2.4vw,1.8rem)] leading-tight">{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text} className="max-w-[68ch] text-[1.02rem] leading-relaxed">
              {text}
            </p>
          ))}
          {section.items && (
            <ul className="grid max-w-[68ch] gap-2 ps-5 text-[1.02rem] leading-relaxed marker:text-accent [list-style:square]">
              {section.items.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

/** Questions as disclosure rows: the answers stay out of the way until asked for. */
export function FaqList({ sections }: { sections: InfoSection[] }) {
  return (
    <div className="grid max-w-[76ch] border-t-[1.5px] border-dashed border-coal/35">
      {sections.map((section) => (
        <details key={section.heading} className="group border-b-[1.5px] border-dashed border-coal/35" data-testid="faq-item">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.1rem] font-semibold [&::-webkit-details-marker]:hidden">
            {section.heading}
            <span aria-hidden className="text-2xl leading-none text-accent transition-transform duration-200 group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="grid gap-3 pb-5">
            {section.paragraphs?.map((text) => (
              <p key={text} className="leading-relaxed">
                {text}
              </p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
