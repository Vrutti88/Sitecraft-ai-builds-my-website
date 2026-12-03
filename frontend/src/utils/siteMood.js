export const SITE_MOODS = {
  warm_craft: {
    key: 'warm_craft',
    label: 'Warm Craft',
    badge: 'Artisanal & Hospitality',
    buttonRadius: '9999px',
    cardRadius: '14px',
    sectionTagStyle: 'italic',
    gridBg: false,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
    stagger: 0.07,
    floatY: 5,
  },
  editorial_luxe: {
    key: 'editorial_luxe',
    label: 'Editorial Luxe',
    badge: 'Studio & Boutique',
    buttonRadius: '2px',
    cardRadius: '4px',
    sectionTagStyle: 'normal',
    gridBg: false,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
    stagger: 0.09,
    floatY: 3,
  },
  modern_tech: {
    key: 'modern_tech',
    label: 'Modern Grid',
    badge: 'Tech & Professional',
    buttonRadius: '8px',
    cardRadius: '12px',
    sectionTagStyle: 'normal',
    gridBg: true,
    transition: { type: 'spring', stiffness: 260, damping: 24 },
    stagger: 0.05,
    floatY: 4,
  },
  classic_local: {
    key: 'classic_local',
    label: 'Clean Editorial',
    badge: 'Local Business',
    buttonRadius: '8px',
    cardRadius: '12px',
    sectionTagStyle: 'normal',
    gridBg: false,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
    stagger: 0.06,
    floatY: 4,
  },
};

export function detectSiteMood(project) {
  const override = project?.theme?.mood;
  if (override && override !== 'auto' && SITE_MOODS[override]) {
    return SITE_MOODS[override];
  }

  const heroEyebrow =
    (project?.sections || []).find((s) => s.section_key === 'hero')?.content
      ?.eyebrow || '';

  const haystack = [
    project?.site_meta?.category || '',
    heroEyebrow,
    project?.business_name || '',
  ]
    .join(' ')
    .toLowerCase();

  if (
    /(bakery|bake|cafe|coffee|roaster|restaurant|bistro|kitchen|food|sweet|pastry|tea|dining|pizza|dessert|florist|flower)/.test(
      haystack
    )
  ) {
    return SITE_MOODS.warm_craft;
  }

  if (
    /(salon|spa|beauty|boutique|jewelry|jewel|fashion|yoga|wellness|photo|interior|architect|gallery|atelier|bridal)/.test(
      haystack
    )
  ) {
    return SITE_MOODS.editorial_luxe;
  }

  if (
    /(tech|software|agency|consult|digital|marketing|clinic|dental|doctor|legal|law|finance|fitness|gym|academy|repair|it\b)/.test(
      haystack
    )
  ) {
    return SITE_MOODS.modern_tech;
  }

  return SITE_MOODS.classic_local;
}
