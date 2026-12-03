const PALETTES = {
  stone: {
    bg: '#FAF9F6',
    surface: '#FFFFFF',
    subtle: '#F2EFE9',
    border: '#E5E1D8',
    ink: '#18181B',
    muted: '#66635D',
    accent: '#18181B',
    accentText: '#FAF9F6',
  },
  forest: {
    bg: '#F6F7F4',
    surface: '#FFFFFF',
    subtle: '#EAEFE7',
    border: '#D8E0D4',
    ink: '#142019',
    muted: '#546359',
    accent: '#1F4D36',
    accentText: '#F6F7F4',
  },
  terracotta: {
    bg: '#FBF8F5',
    surface: '#FFFFFF',
    subtle: '#F4ECE4',
    border: '#E7DBD0',
    ink: '#211814',
    muted: '#6E5C53',
    accent: '#9A482B',
    accentText: '#FBF8F5',
  },
  slate: {
    bg: '#F8FAFC',
    surface: '#FFFFFF',
    subtle: '#EEF2F6',
    border: '#DCE3EC',
    ink: '#0F172A',
    muted: '#526074',
    accent: '#1E293B',
    accentText: '#F8FAFC',
  },
};

export default function SitePreviewFrame({ project, selectedSectionKey, onSelectSection, viewport }) {
  const theme = project.theme || { palette: 'stone', font: 'serif' };
  const p = PALETTES[theme.palette] || PALETTES.stone;
  const headingFont =
    theme.font === 'serif'
      ? "'Instrument Serif', Georgia, serif"
      : "'Inter', system-ui, sans-serif";

  const sections = (project.sections || []).filter((s) => s.is_visible);
  const byKey = Object.fromEntries(sections.map((s) => [s.section_key, s]));
  const logo = (project.assets || []).find((a) => a.role === 'logo');
  const businessName = project.business_name || project.site_meta?.business_name || 'Your Business';

  const hero = byKey.hero?.content;
  const about = byKey.about?.content;
  const offerings = byKey.offerings?.content;
  const gallery = byKey.gallery?.content;
  const contact = byKey.contact?.content;

  const sectionRing = (key) =>
    selectedSectionKey === key ? 'ring-2 ring-[#18181B]/30 ring-offset-2' : '';

  return (
    <div
      className={`mx-auto overflow-hidden rounded-lg border border-[#E5E1D8] shadow-xs transition-all ${
        viewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
      }`}
      style={{ backgroundColor: p.bg, color: p.ink }}
    >
      {/* Simulated Site Header */}
      <div
        className="flex h-14 items-center justify-between px-6"
        style={{ borderBottom: `1px solid ${p.border}`, backgroundColor: p.bg }}
      >
        <div className="flex items-center gap-2.5">
          {logo && (
            <img
              src={logo.public_url}
              alt={businessName}
              className="h-7 w-7 rounded object-cover"
              style={{ border: `1px solid ${p.border}` }}
            />
          )}
          <span className="text-sm font-semibold tracking-tight">{businessName}</span>
        </div>
        <div className="hidden gap-5 text-xs sm:flex" style={{ color: p.muted }}>
          {about && <span>About</span>}
          {offerings?.categories?.length > 0 && <span>{offerings.heading || 'Offerings'}</span>}
          {gallery?.photos?.length > 0 && <span>Gallery</span>}
          {contact && <span>Contact</span>}
        </div>
      </div>

      {/* Hero */}
      {byKey.hero && (
        <div
          onClick={() => onSelectSection(byKey.hero.id)}
          className={`cursor-pointer px-6 py-12 transition ${sectionRing('hero')}`}
          style={{ borderBottom: `1px solid ${p.border}` }}
        >
          <div
            className={`grid items-center gap-8 ${
              hero?.hero_image_url && viewport !== 'mobile' ? 'md:grid-cols-12' : 'grid-cols-1'
            }`}
          >
            <div className={hero?.hero_image_url && viewport !== 'mobile' ? 'md:col-span-7' : ''}>
              {hero?.eyebrow && (
                <div
                  className="mb-2.5 text-[11px] font-medium uppercase tracking-widest"
                  style={{ color: p.muted }}
                >
                  {hero.eyebrow}
                </div>
              )}
              <h1
                className="text-4xl leading-[1.08] tracking-tight sm:text-5xl"
                style={{ fontFamily: headingFont, fontWeight: theme.font === 'serif' ? 400 : 600 }}
              >
                {hero?.headline || businessName}
              </h1>
              {hero?.subheadline && (
                <p className="mt-4 max-w-xl text-sm leading-relaxed" style={{ color: p.muted }}>
                  {hero.subheadline}
                </p>
              )}
              {hero?.primary_cta_label && (
                <span
                  className="mt-6 inline-block rounded px-4 py-2 text-xs font-medium"
                  style={{ backgroundColor: p.accent, color: p.accentText }}
                >
                  {hero.primary_cta_label}
                </span>
              )}
            </div>
            {hero?.hero_image_url && (
              <div
                className={`overflow-hidden rounded-md ${
                  viewport !== 'mobile' ? 'md:col-span-5' : ''
                }`}
                style={{ border: `1px solid ${p.border}`, backgroundColor: p.subtle }}
              >
                <img
                  src={hero.hero_image_url}
                  alt={hero.hero_image_alt || businessName}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* About */}
      {byKey.about && (
        <div
          onClick={() => onSelectSection(byKey.about.id)}
          className={`cursor-pointer px-6 py-10 transition ${sectionRing('about')}`}
          style={{ borderBottom: `1px solid ${p.border}` }}
        >
          <h2
            className="text-2xl sm:text-3xl"
            style={{ fontFamily: headingFont, fontWeight: theme.font === 'serif' ? 400 : 600 }}
          >
            {about?.heading || 'About'}
          </h2>
          <div
            className={`mt-4 grid gap-6 ${
              about?.highlights?.length > 0 && viewport !== 'mobile' ? 'md:grid-cols-12' : ''
            }`}
          >
            <div
              className={`space-y-3 text-sm leading-relaxed ${
                about?.highlights?.length > 0 && viewport !== 'mobile' ? 'md:col-span-7' : ''
              }`}
              style={{ color: p.muted }}
            >
              {(about?.story_paragraphs || []).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            {about?.highlights?.length > 0 && (
              <div
                className={`rounded-md p-4 ${
                  viewport !== 'mobile' ? 'md:col-span-5' : ''
                }`}
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="space-y-3">
                  {about.highlights.map((hl, i) => (
                    <div
                      key={i}
                      className="pb-2.5 last:border-b-0 last:pb-0"
                      style={{ borderBottom: `1px solid ${p.border}` }}
                    >
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
                        {hl.label}
                      </div>
                      <div className="text-sm font-medium">{hl.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Offerings */}
      {byKey.offerings && (
        <div
          onClick={() => onSelectSection(byKey.offerings.id)}
          className={`cursor-pointer px-6 py-10 transition ${sectionRing('offerings')}`}
          style={{ borderBottom: `1px solid ${p.border}` }}
        >
          <h2
            className="text-2xl sm:text-3xl"
            style={{ fontFamily: headingFont, fontWeight: theme.font === 'serif' ? 400 : 600 }}
          >
            {offerings?.heading || 'Offerings'}
          </h2>
          {offerings?.intro && (
            <p className="mt-2 text-sm" style={{ color: p.muted }}>
              {offerings.intro}
            </p>
          )}
          <div className="mt-6 space-y-6">
            {(offerings?.categories || []).map((cat, ci) => (
              <div key={ci}>
                {cat.name && (
                  <h3
                    className="mb-2.5 text-xs font-medium uppercase tracking-wider"
                    style={{ color: p.muted }}
                  >
                    {cat.name}
                  </h3>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  {(cat.items || []).map((item, ii) => (
                    <div
                      key={ii}
                      className="rounded-md p-3.5"
                      style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{item.name}</span>
                        {item.price && (
                          <span className="text-xs font-medium" style={{ color: p.accent }}>
                            {item.price}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-1 text-xs leading-relaxed" style={{ color: p.muted }}>
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {(!offerings?.categories || offerings.categories.length === 0) && (
              <p className="text-xs italic" style={{ color: p.muted }}>
                No offerings added yet. Edit this section on the left to add items.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Gallery */}
      {byKey.gallery && gallery?.photos?.length > 0 && (
        <div
          onClick={() => onSelectSection(byKey.gallery.id)}
          className={`cursor-pointer px-6 py-10 transition ${sectionRing('gallery')}`}
          style={{ borderBottom: `1px solid ${p.border}` }}
        >
          <h2
            className="text-2xl sm:text-3xl"
            style={{ fontFamily: headingFont, fontWeight: theme.font === 'serif' ? 400 : 600 }}
          >
            {gallery?.heading || 'Gallery'}
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {gallery.photos.map((photo, idx) => (
              <figure
                key={idx}
                className="overflow-hidden rounded-md"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <img
                  src={photo.url}
                  alt={photo.caption || businessName}
                  className="aspect-[4/3] w-full object-cover"
                />
                {photo.caption && (
                  <figcaption className="px-3 py-2 text-xs" style={{ color: p.muted }}>
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </div>
      )}

      {/* Contact */}
      {byKey.contact && (
        <div
          onClick={() => onSelectSection(byKey.contact.id)}
          className={`cursor-pointer px-6 py-10 transition ${sectionRing('contact')}`}
        >
          <h2
            className="text-2xl sm:text-3xl"
            style={{ fontFamily: headingFont, fontWeight: theme.font === 'serif' ? 400 : 600 }}
          >
            {contact?.heading || 'Visit & Contact'}
          </h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {contact?.address && (
              <div
                className="rounded-md p-4"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
                  Address
                </div>
                <p className="mt-1 text-sm">{contact.address}</p>
              </div>
            )}
            {(contact?.phone || contact?.email) && (
              <div
                className="rounded-md p-4"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
                  Direct Contact
                </div>
                <div className="mt-1 space-y-0.5 text-sm">
                  {contact.phone && <div>{contact.phone}</div>}
                  {contact.email && <div>{contact.email}</div>}
                </div>
              </div>
            )}
            {contact?.hours?.length > 0 && (
              <div
                className="rounded-md p-4"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
                  Hours
                </div>
                <ul className="mt-1 space-y-0.5 text-sm">
                  {contact.hours.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
            {contact?.social_links?.length > 0 && (
              <div
                className="rounded-md p-4"
                style={{ backgroundColor: p.surface, border: `1px solid ${p.border}` }}
              >
                <div className="text-[10px] uppercase tracking-wider" style={{ color: p.muted }}>
                  Links
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {contact.social_links.map((l, i) => (
                    <span
                      key={i}
                      className="rounded px-2.5 py-1 text-xs"
                      style={{ border: `1px solid ${p.border}`, backgroundColor: p.bg }}
                    >
                      {l.platform || 'Link'}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
