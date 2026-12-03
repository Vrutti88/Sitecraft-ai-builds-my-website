import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Globe,
  ImagePlus,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from 'lucide-react';
import { detectSiteMood } from '../utils/siteMood';

const CURRENT_YEAR = new Date().getFullYear();

const PALETTES = {
  stone: {
    bg: '#FAF9F6',
    surface: '#FFFFFF',
    subtle: '#F3EFE7',
    border: '#E6E1D6',
    ink: '#18181B',
    muted: '#66635D',
    accent: '#18181B',
    accentText: '#FAF9F6',
    glow: 'rgba(24, 24, 27, 0.07)',
  },
  forest: {
    bg: '#F6F7F4',
    surface: '#FFFFFF',
    subtle: '#E9EFE6',
    border: '#D6DFD2',
    ink: '#142019',
    muted: '#536258',
    accent: '#1F4D36',
    accentText: '#F6F7F4',
    glow: 'rgba(31, 77, 54, 0.1)',
  },
  terracotta: {
    bg: '#FBF8F5',
    surface: '#FFFFFF',
    subtle: '#F4EBE2',
    border: '#E7DAD0',
    ink: '#211814',
    muted: '#6E5C53',
    accent: '#9A482B',
    accentText: '#FBF8F5',
    glow: 'rgba(154, 72, 43, 0.1)',
  },
  slate: {
    bg: '#F8FAFC',
    surface: '#FFFFFF',
    subtle: '#EDF2F7',
    border: '#DCE3EC',
    ink: '#0F172A',
    muted: '#526074',
    accent: '#1E293B',
    accentText: '#F8FAFC',
    glow: 'rgba(30, 41, 59, 0.09)',
  },
};

function SectionShimmerOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-white/75 backdrop-blur-[2px]">
      <div className="animate-shimmer absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-indigo-100/80 to-transparent" />
      <div className="relative inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-medium text-indigo-600">
        <Sparkles className="h-3.5 w-3.5 animate-pulse" />
        <span>Regenerating section...</span>
      </div>
    </div>
  );
}

export default function SitePreviewFrame({
  project,
  selectedSectionKey,
  onSelectSection,
  viewport,
  regeneratingSectionId,
  motionSeed = 0,
  onOpenMedia,
}) {
  const theme = project.theme || { palette: 'stone', font: 'serif' };
  const p = PALETTES[theme.palette] || PALETTES.stone;
  const mood = detectSiteMood(project);

  const headingFont =
    theme.font === 'serif'
      ? "'Instrument Serif', Georgia, serif"
      : "'Inter', system-ui, sans-serif";

  const sections = (project.sections || []).filter((s) => s.is_visible);
  const byKey = Object.fromEntries(sections.map((s) => [s.section_key, s]));
  const logo = (project.assets || []).find((a) => a.role === 'logo');
  const businessName =
    project.business_name || project.site_meta?.business_name || 'Your Business';

  const hero = byKey.hero?.content;
  const about = byKey.about?.content;
  const offerings = byKey.offerings?.content;
  const gallery = byKey.gallery?.content;
  const contact = byKey.contact?.content;

  // Grounded quick-glance items strictly from verified contact/about data
  const quickFacts = [
    contact?.address
      ? { icon: MapPin, label: 'Location', value: contact.address }
      : null,
    contact?.phone
      ? { icon: Phone, label: 'Phone', value: contact.phone }
      : null,
    contact?.hours?.length
      ? { icon: Clock, label: 'Hours', value: contact.hours[0] }
      : null,
    ...(about?.highlights || []).slice(0, 2).map((hl) => ({
      icon: Sparkles,
      label: hl.label,
      value: hl.value,
    })),
  ]
    .filter(Boolean)
    .slice(0, 3);

  // Grounded ticker items for the animated marquee ribbon
  const marqueeTokens = [
    businessName,
    project.city,
    ...(about?.highlights || []).map((h) => `${h.label}: ${h.value}`),
    ...(offerings?.categories || [])
      .flatMap((c) => (c.items || []).map((i) => i.name))
      .slice(0, 4),
  ].filter(Boolean);

  const showHeroAside =
    Boolean(hero?.hero_image_url) || quickFacts.length > 0;

  const sectionRing = (key) =>
    selectedSectionKey === key
      ? 'ring-2 ring-inset ring-indigo-500/40'
      : 'hover:ring-1 hover:ring-inset hover:ring-zinc-300/60';

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className={`mx-auto w-full overflow-hidden rounded-xl border border-zinc-200 bg-white ${
        viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-4xl'
      }`}
    >
      {/* Minimal Browser Chrome */}
      <div className="flex h-10 items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
        </div>

        <div className="flex max-w-xs flex-1 items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-500">
          <Lock className="h-2.5 w-2.5 shrink-0 text-zinc-400" />
          <span className="truncate">
            websites.co.in/{project.slug || 'draft-site'}
          </span>
        </div>

        <span className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline">
          {mood.label}
        </span>
      </div>

      {/* Rendered Website Surface */}
      <div key={motionSeed} style={{ backgroundColor: p.bg, color: p.ink }}>
        {/* Sticky Editorial Header */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex h-16 items-center justify-between px-6 sm:px-8"
          style={{ borderBottom: `1px solid ${p.border}`, backgroundColor: p.bg }}
        >
          <div className="flex items-center gap-3">
            {logo ? (
              <img
                src={logo.public_url}
                alt={businessName}
                className="h-8 w-8 rounded-md object-cover"
                style={{ border: `1px solid ${p.border}` }}
              />
            ) : (
              <span
                className="flex h-7 w-7 items-center justify-center text-xs font-semibold"
                style={{
                  backgroundColor: p.accent,
                  color: p.accentText,
                  borderRadius: mood.buttonRadius,
                }}
              >
                {businessName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-sm font-semibold tracking-tight">
              {businessName}
            </span>
          </div>

          {viewport !== 'mobile' && (
            <div
              className="hidden items-center gap-6 text-xs font-medium sm:flex"
              style={{ color: p.muted }}
            >
              {about && <span className="hover:opacity-80">About</span>}
              {offerings?.categories?.length > 0 && (
                <span className="hover:opacity-80">
                  {offerings.heading || 'Offerings'}
                </span>
              )}
              {gallery?.photos?.length > 0 && (
                <span className="hover:opacity-80">Gallery</span>
              )}
              {contact && (
                <span
                  className="px-3 py-1.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: p.accent,
                    color: p.accentText,
                    borderRadius: mood.buttonRadius,
                  }}
                >
                  Visit & Contact
                </span>
              )}
            </div>
          )}
        </motion.div>

        {/* Hero Section */}
        {byKey.hero && (
          <div
            onClick={() => onSelectSection(byKey.hero.id)}
            className={`relative cursor-pointer overflow-hidden px-6 py-14 sm:px-8 sm:py-16 transition ${sectionRing('hero')}`}
            style={{ borderBottom: `1px solid ${p.border}` }}
          >
            {regeneratingSectionId === byKey.hero.id && <SectionShimmerOverlay />}

            {/* Ambient Radial Glow & Optional Grid */}
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full blur-3xl"
              style={{ background: p.glow }}
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full blur-3xl"
              style={{ background: p.glow }}
            />
            {mood.gridBg && (
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.35]"
                style={{
                  backgroundImage: `radial-gradient(${p.border} 1px, transparent 1px)`,
                  backgroundSize: '20px 20px',
                }}
              />
            )}

            <div
              className={`relative grid items-center gap-10 ${
                showHeroAside && viewport !== 'mobile'
                  ? 'md:grid-cols-12'
                  : 'mx-auto max-w-2xl text-center'
              }`}
            >
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={mood.transition}
                className={
                  showHeroAside && viewport !== 'mobile' ? 'md:col-span-7' : ''
                }
              >
                {hero?.eyebrow && (
                  <div
                    className={`mb-3 inline-flex items-center gap-2 px-3 py-1 text-[11px] font-medium uppercase tracking-widest ${
                      mood.sectionTagStyle === 'italic' ? 'italic' : ''
                    }`}
                    style={{
                      backgroundColor: p.subtle,
                      color: p.muted,
                      borderRadius: mood.buttonRadius,
                      border: `1px solid ${p.border}`,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full animate-pulse"
                      style={{ backgroundColor: p.accent }}
                    />
                    <span>{hero.eyebrow}</span>
                  </div>
                )}

                <h1
                  className="text-4xl leading-[1.04] tracking-tight sm:text-5xl lg:text-[54px]"
                  style={{
                    fontFamily: headingFont,
                    fontWeight: theme.font === 'serif' ? 400 : 600,
                  }}
                >
                  {hero?.headline || businessName}
                </h1>

                {hero?.subheadline && (
                  <p
                    className={`mt-4 max-w-lg text-[15px] leading-relaxed ${
                      !showHeroAside || viewport === 'mobile' ? 'mx-auto' : ''
                    }`}
                    style={{ color: p.muted }}
                  >
                    {hero.subheadline}
                  </p>
                )}

                <div
                  className={`mt-7 flex flex-wrap items-center gap-3 ${
                    !showHeroAside || viewport === 'mobile'
                      ? 'justify-center'
                      : ''
                  }`}
                >
                  {hero?.primary_cta_label && (
                    <motion.span
                      whileHover={{ y: -1, scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: p.accent,
                        color: p.accentText,
                        borderRadius: mood.buttonRadius,
                      }}
                    >
                      <span>{hero.primary_cta_label}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.span>
                  )}

                  {contact && (
                    <span
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium"
                      style={{
                        border: `1px solid ${p.border}`,
                        backgroundColor: p.surface,
                        color: p.ink,
                        borderRadius: mood.buttonRadius,
                      }}
                    >
                      <span>Visit & Hours</span>
                    </span>
                  )}

                  {!hero?.hero_image_url && onOpenMedia && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenMedia();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-indigo-300 bg-indigo-50/80 px-3 py-1.5 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <ImagePlus className="h-3 w-3" />
                      <span>Add Hero Photo</span>
                    </button>
                  )}
                </div>
              </motion.div>

              {/* Hero Right Column: Showcase Photo OR Grounded At-a-Glance Card */}
              {hero?.hero_image_url ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...mood.transition, delay: 0.12 }}
                  className={`relative overflow-hidden p-1.5 ${
                    viewport !== 'mobile' ? 'md:col-span-5' : ''
                  }`}
                  style={{
                    borderRadius: mood.cardRadius,
                    border: `1px solid ${p.border}`,
                    backgroundColor: p.surface,
                  }}
                >
                  <motion.div
                    animate={{ y: [0, -mood.floatY, 0] }}
                    transition={{
                      duration: 6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="overflow-hidden"
                    style={{ borderRadius: `calc(${mood.cardRadius} - 4px)` }}
                  >
                    <img
                      src={hero.hero_image_url}
                      alt={hero.hero_image_alt || businessName}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </motion.div>
                </motion.div>
              ) : quickFacts.length > 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...mood.transition, delay: 0.12 }}
                  className={viewport !== 'mobile' ? 'md:col-span-5' : ''}
                >
                  <motion.div
                    animate={{ y: [0, -mood.floatY, 0] }}
                    transition={{
                      duration: 6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="p-5"
                    style={{
                      backgroundColor: p.surface,
                      border: `1px solid ${p.border}`,
                      borderRadius: mood.cardRadius,
                    }}
                  >
                    <div
                      className="mb-3 flex items-center justify-between border-b pb-2.5 text-[10px] font-medium uppercase tracking-widest"
                      style={{ borderColor: p.border, color: p.muted }}
                    >
                      <span>At a Glance</span>
                      <span>{project.city || mood.badge}</span>
                    </div>
                    <div className="space-y-3">
                      {quickFacts.map((item, idx) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 text-left"
                          >
                            <span
                              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                              style={{
                                backgroundColor: p.subtle,
                                color: p.accent,
                              }}
                            >
                              <Icon className="h-3 w-3" />
                            </span>
                            <div className="min-w-0">
                              <div
                                className="text-[10px] uppercase tracking-wider"
                                style={{ color: p.muted }}
                              >
                                {item.label}
                              </div>
                              <div className="text-xs font-medium leading-snug">
                                {item.value}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </div>
          </div>
        )}

        {/* Animated Grounded Highlights Marquee */}
        {marqueeTokens.length >= 2 && (
          <div
            className="overflow-hidden py-2.5"
            style={{ backgroundColor: p.accent, color: p.accentText }}
          >
            <motion.div
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              className="flex w-max items-center gap-6 whitespace-nowrap text-[11px] font-medium uppercase tracking-widest"
            >
              {[...marqueeTokens, ...marqueeTokens].map((token, idx) => (
                <span key={idx} className="inline-flex items-center gap-6">
                  <span>{token}</span>
                  <span className="opacity-45">✦</span>
                </span>
              ))}
            </motion.div>
          </div>
        )}

        {/* About Section */}
        {byKey.about && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={mood.transition}
            onClick={() => onSelectSection(byKey.about.id)}
            className={`relative cursor-pointer overflow-hidden px-6 py-12 sm:px-8 transition ${sectionRing('about')}`}
            style={{ borderBottom: `1px solid ${p.border}` }}
          >
            {regeneratingSectionId === byKey.about.id && <SectionShimmerOverlay />}
            <div
              className="mb-2 text-[10px] font-medium uppercase tracking-widest"
              style={{ color: p.muted }}
            >
              01 · Story
            </div>
            <h2
              className="text-3xl tracking-tight sm:text-4xl"
              style={{
                fontFamily: headingFont,
                fontWeight: theme.font === 'serif' ? 400 : 600,
              }}
            >
              {about?.heading || 'About'}
            </h2>
            <div
              className={`mt-5 grid gap-8 ${
                about?.highlights?.length > 0 && viewport !== 'mobile'
                  ? 'md:grid-cols-12'
                  : ''
              }`}
            >
              <div
                className={`space-y-4 text-[15px] leading-relaxed ${
                  about?.highlights?.length > 0 && viewport !== 'mobile'
                    ? 'md:col-span-7'
                    : ''
                }`}
                style={{ color: p.muted }}
              >
                {(about?.story_paragraphs || []).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              {about?.highlights?.length > 0 && (
                <div
                  className={`grid gap-2.5 ${
                    viewport !== 'mobile' ? 'md:col-span-5' : ''
                  }`}
                >
                  {about.highlights.map((hl, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ ...mood.transition, delay: i * mood.stagger }}
                      className="px-4 py-3"
                      style={{
                        backgroundColor: p.surface,
                        border: `1px solid ${p.border}`,
                        borderLeft: `3px solid ${p.accent}`,
                        borderRadius: mood.cardRadius,
                      }}
                    >
                      <div
                        className="text-[10px] uppercase tracking-widest"
                        style={{ color: p.muted }}
                      >
                        {hl.label}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold">
                        {hl.value}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Offerings Section */}
        {byKey.offerings && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={mood.transition}
            onClick={() => onSelectSection(byKey.offerings.id)}
            className={`relative cursor-pointer overflow-hidden px-6 py-12 sm:px-8 transition ${sectionRing('offerings')}`}
            style={{ borderBottom: `1px solid ${p.border}` }}
          >
            {regeneratingSectionId === byKey.offerings.id && (
              <SectionShimmerOverlay />
            )}
            <div
              className="mb-2 text-[10px] font-medium uppercase tracking-widest"
              style={{ color: p.muted }}
            >
              02 · Offerings
            </div>
            <h2
              className="text-3xl tracking-tight sm:text-4xl"
              style={{
                fontFamily: headingFont,
                fontWeight: theme.font === 'serif' ? 400 : 600,
              }}
            >
              {offerings?.heading || 'Offerings'}
            </h2>
            {offerings?.intro && (
              <p className="mt-2 max-w-xl text-sm" style={{ color: p.muted }}>
                {offerings.intro}
              </p>
            )}
            <div className="mt-7 space-y-7">
              {(offerings?.categories || []).map((cat, ci) => (
                <div key={ci}>
                  {cat.name && (
                    <div
                      className="mb-3 flex items-center justify-between border-b pb-2"
                      style={{ borderColor: p.border }}
                    >
                      <h3
                        className="text-xs font-semibold uppercase tracking-widest"
                        style={{ color: p.muted }}
                      >
                        {cat.name}
                      </h3>
                      <span className="text-[11px]" style={{ color: p.muted }}>
                        {(cat.items || []).length} items
                      </span>
                    </div>
                  )}
                  <div
                    className={`grid gap-3 ${
                      viewport === 'mobile' ? 'grid-cols-1' : 'sm:grid-cols-2'
                    }`}
                  >
                    {(cat.items || []).map((item, ii) => (
                      <motion.div
                        key={ii}
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        whileHover={{ y: -3 }}
                        transition={{
                          ...mood.transition,
                          delay: ii * mood.stagger,
                        }}
                        className="flex flex-col justify-between p-4 transition-colors"
                        style={{
                          backgroundColor: p.surface,
                          border: `1px solid ${p.border}`,
                          borderRadius: mood.cardRadius,
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-baseline gap-2">
                            <span
                              className="font-mono text-[10px]"
                              style={{ color: p.muted }}
                            >
                              {String(ii + 1).padStart(2, '0')}
                            </span>
                            <span className="text-sm font-semibold leading-snug">
                              {item.name}
                            </span>
                          </div>
                          {item.price && (
                            <span
                              className="shrink-0 px-2.5 py-0.5 text-xs font-semibold"
                              style={{
                                backgroundColor: p.subtle,
                                color: p.accent,
                                borderRadius: mood.buttonRadius,
                              }}
                            >
                              {item.price}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p
                            className="mt-1.5 pl-5 text-xs leading-relaxed"
                            style={{ color: p.muted }}
                          >
                            {item.description}
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
              {(!offerings?.categories || offerings.categories.length === 0) && (
                <p className="text-xs italic" style={{ color: p.muted }}>
                  No offerings added yet. Edit this section in the sidebar.
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* Gallery Section (renders photos OR quick Studio upload prompt if empty) */}
        {byKey.gallery && (gallery?.photos?.length > 0 || onOpenMedia) && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={mood.transition}
            onClick={() => onSelectSection(byKey.gallery.id)}
            className={`relative cursor-pointer overflow-hidden px-6 py-12 sm:px-8 transition ${sectionRing('gallery')}`}
            style={{ borderBottom: `1px solid ${p.border}` }}
          >
            {regeneratingSectionId === byKey.gallery.id && (
              <SectionShimmerOverlay />
            )}
            <div className="flex items-end justify-between gap-4">
              <div>
                <div
                  className="mb-2 text-[10px] font-medium uppercase tracking-widest"
                  style={{ color: p.muted }}
                >
                  03 · Gallery
                </div>
                <h2
                  className="text-3xl tracking-tight sm:text-4xl"
                  style={{
                    fontFamily: headingFont,
                    fontWeight: theme.font === 'serif' ? 400 : 600,
                  }}
                >
                  {gallery?.heading || 'Inside & Highlights'}
                </h2>
              </div>
              {onOpenMedia && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenMedia();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Add Photos</span>
                </button>
              )}
            </div>

            {gallery?.photos?.length > 0 ? (
              <div
                className={`mt-6 grid gap-3.5 ${
                  viewport === 'mobile' ? 'grid-cols-1' : 'sm:grid-cols-3'
                }`}
              >
                {gallery.photos.map((photo, idx) => (
                  <motion.figure
                    key={idx}
                    initial={{ opacity: 0, scale: 0.96 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      ...mood.transition,
                      delay: idx * mood.stagger,
                    }}
                    className="group overflow-hidden"
                    style={{
                      backgroundColor: p.surface,
                      border: `1px solid ${p.border}`,
                      borderRadius: mood.cardRadius,
                    }}
                  >
                    <div className="overflow-hidden">
                      <img
                        src={photo.url}
                        alt={photo.caption || businessName}
                        className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    {photo.caption && (
                      <figcaption
                        className="px-3.5 py-2.5 text-xs"
                        style={{ color: p.muted }}
                      >
                        {photo.caption}
                      </figcaption>
                    )}
                  </motion.figure>
                ))}
              </div>
            ) : (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenMedia?.();
                }}
                className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white/70 px-6 py-10 text-center transition hover:border-indigo-400"
              >
                <ImagePlus className="h-5 w-5 text-indigo-500" />
                <p className="mt-2 text-xs font-medium text-zinc-800">
                  No gallery photos yet — click to upload your real storefront or product photos
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  Hidden automatically on the live public page until you add photos
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* Contrasting Accent Visit & Contact Band */}
        {byKey.contact && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={mood.transition}
            onClick={() => onSelectSection(byKey.contact.id)}
            className={`relative cursor-pointer overflow-hidden px-6 py-14 sm:px-8 transition ${sectionRing('contact')}`}
            style={{ backgroundColor: p.accent, color: p.accentText }}
          >
            {regeneratingSectionId === byKey.contact.id && (
              <SectionShimmerOverlay />
            )}
            <div className="mb-2 text-[10px] font-medium uppercase tracking-widest opacity-70">
              Visit & Connect
            </div>
            <h2
              className="text-3xl tracking-tight sm:text-4xl"
              style={{
                fontFamily: headingFont,
                fontWeight: theme.font === 'serif' ? 400 : 600,
              }}
            >
              {contact?.heading || 'Visit & Contact'}
            </h2>
            <div
              className={`mt-6 grid gap-3.5 ${
                viewport === 'mobile' ? 'grid-cols-1' : 'sm:grid-cols-2'
              }`}
            >
              {contact?.address && (
                <div
                  className="flex items-start gap-3 p-4"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: mood.cardRadius,
                  }}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 opacity-85" />
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">
                      Address
                    </div>
                    <p className="mt-1 text-sm">{contact.address}</p>
                  </div>
                </div>
              )}
              {(contact?.phone || contact?.email) && (
                <div
                  className="flex items-start gap-3 p-4"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: mood.cardRadius,
                  }}
                >
                  {contact.phone ? (
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 opacity-85" />
                  ) : (
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 opacity-85" />
                  )}
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">
                      Direct Contact
                    </div>
                    <div className="mt-1 space-y-0.5 text-sm">
                      {contact.phone && <div>{contact.phone}</div>}
                      {contact.email && <div>{contact.email}</div>}
                    </div>
                  </div>
                </div>
              )}
              {contact?.hours?.length > 0 && (
                <div
                  className="flex items-start gap-3 p-4"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: mood.cardRadius,
                  }}
                >
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 opacity-85" />
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">
                      Hours
                    </div>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {contact.hours.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              {contact?.social_links?.length > 0 && (
                <div
                  className="flex items-start gap-3 p-4"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: mood.cardRadius,
                  }}
                >
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 opacity-85" />
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">
                      Links
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {contact.social_links.map((l, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 text-xs font-medium"
                          style={{
                            border: '1px solid rgba(255,255,255,0.28)',
                            backgroundColor: 'rgba(255,255,255,0.1)',
                            borderRadius: mood.buttonRadius,
                          }}
                        >
                          {l.platform || 'Link'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Minimal Grounded Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs sm:px-8"
          style={{
            backgroundColor: p.accent,
            color: p.accentText,
            borderTop: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <span className="opacity-80">
            © {CURRENT_YEAR} {businessName}
          </span>
          <span className="opacity-70">Verified business profile</span>
        </div>
      </div>
    </motion.div>
  );
}
