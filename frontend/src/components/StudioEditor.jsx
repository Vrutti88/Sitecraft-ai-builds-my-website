import { Check, Copy, ExternalLink, Eye, EyeOff, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import SitePreviewFrame from './SitePreviewFrame';

const PALETTES = [
  { key: 'stone', label: 'Stone', swatch: '#FAF9F6' },
  { key: 'forest', label: 'Forest', swatch: '#1F4D36' },
  { key: 'terracotta', label: 'Terracotta', swatch: '#9A482B' },
  { key: 'slate', label: 'Slate', swatch: '#1E293B' },
];

export default function StudioEditor({ project, onProjectUpdated }) {
  const sections = project.sections || [];
  const [selectedId, setSelectedId] = useState(sections[0]?.id || null);
  const [draftContent, setDraftContent] = useState({});
  const [regenPrompt, setRegenPrompt] = useState('');
  const [slugInput, setSlugInput] = useState(project.slug || '');
  const [viewport, setViewport] = useState('desktop');
  const [isSaving, setIsSaving] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const activeSection = sections.find((s) => s.id === selectedId) || sections[0] || null;

  useEffect(() => {
    if (activeSection) {
      setDraftContent(structuredClone(activeSection.content || {}));
    }
  }, [activeSection?.id, activeSection?.version]);

  useEffect(() => {
    setSlugInput(project.slug || '');
  }, [project.slug]);

  const notify = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2500);
  };

  const handleThemeChange = async (patch) => {
    setError('');
    const nextTheme = { ...(project.theme || { palette: 'stone', font: 'serif' }), ...patch };
    try {
      const res = await api.updateSettings(project.id, { theme: nextTheme });
      onProjectUpdated(res.project);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSlugSave = async () => {
    if (!slugInput.trim() || slugInput.trim() === project.slug) return;
    setError('');
    try {
      const res = await api.updateSettings(project.id, { slug: slugInput.trim() });
      onProjectUpdated(res.project);
      notify('Public URL updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleVisibility = async (section) => {
    setError('');
    try {
      const res = await api.updateSection(project.id, section.id, {
        is_visible: !section.is_visible,
      });
      onProjectUpdated(res.project);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSection = async () => {
    if (!activeSection) return;
    setError('');
    setIsSaving(true);
    try {
      const res = await api.updateSection(project.id, activeSection.id, {
        content: draftContent,
      });
      onProjectUpdated(res.project);
      notify(`${activeSection.title} saved.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeSection) return;
    setError('');
    setIsRegenerating(true);
    try {
      const res = await api.regenerateSection(
        project.id,
        activeSection.id,
        regenPrompt.trim() || null
      );
      onProjectUpdated(res.project);
      setRegenPrompt('');
      notify(`${activeSection.title} regenerated.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handlePublishToggle = async () => {
    setError('');
    setIsPublishing(true);
    try {
      const targetPublish = project.status !== 'published';
      const res = await api.publishWebsite(project.id, targetPublish);
      onProjectUpdated(res.project);
      notify(targetPublish ? 'Website is now live!' : 'Website unpublished.');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const publicUrl = `${window.location.origin}/site/${project.slug}`;
  const previewUrl = `/site/${project.slug}${project.status === 'published' ? '' : '?preview=1'}`;

  const copyPublicUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Create a live preview project reflecting unsaved draftContent for activeSection
  const previewProject = {
    ...project,
    sections: sections.map((s) =>
      s.id === activeSection?.id ? { ...s, content: draftContent } : s
    ),
  };

  const photos = (project.assets || []).filter((a) => a.asset_kind === 'photo');

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Studio Action Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E5E1D8] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                project.status === 'published' ? 'bg-[#15803D]' : 'bg-[#D97706]'
              }`}
            />
            <span className="text-xs font-medium text-[#18181B]">
              {project.status === 'published' ? 'Published' : 'Draft'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 border-l border-[#E5E1D8] pl-4">
            <span className="text-xs text-[#71717A]">Palette</span>
            {PALETTES.map((pal) => {
              const active = (project.theme?.palette || 'stone') === pal.key;
              return (
                <button
                  key={pal.key}
                  type="button"
                  title={pal.label}
                  onClick={() => handleThemeChange({ palette: pal.key })}
                  className={`h-5 w-5 rounded-full border transition ${
                    active ? 'ring-2 ring-[#18181B] ring-offset-1' : 'border-[#D4D0C5]'
                  }`}
                  style={{ backgroundColor: pal.swatch }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded border border-[#E5E1D8] bg-[#FAF9F6] p-0.5">
            {['serif', 'sans'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => handleThemeChange({ font: f })}
                className={`rounded px-2 py-0.5 text-xs capitalize ${
                  (project.theme?.font || 'serif') === f
                    ? 'bg-white font-medium text-[#18181B] shadow-2xs'
                    : 'text-[#71717A]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono-code text-xs text-[#71717A]">/site/</span>
            <input
              type="text"
              value={slugInput}
              onChange={(e) => setSlugInput(e.target.value)}
              onBlur={handleSlugSave}
              onKeyDown={(e) => e.key === 'Enter' && handleSlugSave()}
              className="font-mono-code w-40 rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2 py-1 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {feedback && (
            <span className="text-xs font-medium text-[#15803D]">{feedback}</span>
          )}

          <div className="flex items-center rounded border border-[#E5E1D8] bg-[#FAF9F6] p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`rounded p-1 ${viewport === 'desktop' ? 'bg-white text-[#18181B]' : 'text-[#71717A]'}`}
              title="Desktop preview"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`rounded p-1 ${viewport === 'mobile' ? 'bg-white text-[#18181B]' : 'text-[#71717A]'}`}
              title="Mobile preview"
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>

          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded border border-[#E5E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>{project.status === 'published' ? 'Open live site' : 'Preview tab'}</span>
          </a>

          {project.status === 'published' && (
            <button
              type="button"
              onClick={copyPublicUrl}
              className="inline-flex items-center gap-1.5 rounded border border-[#E5E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy URL'}</span>
            </button>
          )}

          <button
            type="button"
            disabled={isPublishing}
            onClick={handlePublishToggle}
            className={`rounded px-4 py-1.5 text-xs font-medium transition ${
              project.status === 'published'
                ? 'border border-[#E5E1D8] bg-[#FAF9F6] text-[#18181B] hover:border-[#18181B]'
                : 'bg-[#18181B] text-white hover:bg-[#27272A]'
            }`}
          >
            {isPublishing
              ? 'Updating...'
              : project.status === 'published'
                ? 'Unpublish'
                : 'Publish website'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inspector */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-lg border border-[#E5E1D8] bg-white p-3">
            <div className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
              Sections
            </div>
            <div className="space-y-1">
              {sections.map((sec) => {
                const active = activeSection?.id === sec.id;
                return (
                  <div
                    key={sec.id}
                    className={`flex items-center justify-between rounded-md px-2.5 py-2 text-sm transition ${
                      active ? 'bg-[#F4F3EE] font-medium text-[#18181B]' : 'text-[#52525B] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(sec.id)}
                      className="flex-1 text-left"
                    >
                      <span>{sec.title}</span>
                      <span className="ml-2 font-mono-code text-[10px] text-[#A1A1AA]">
                        v{sec.version}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(sec)}
                      title={sec.is_visible ? 'Hide section' : 'Show section'}
                      className="rounded p-1 text-[#71717A] hover:text-[#18181B]"
                    >
                      {sec.is_visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {activeSection && (
            <div className="rounded-lg border border-[#E5E1D8] bg-white p-4">
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#18181B]">
                    Edit {activeSection.title}
                  </h2>
                  {activeSection.source_notes?.length > 0 && (
                    <p className="mt-0.5 text-[11px] text-[#71717A]">
                      Grounded in: {activeSection.source_notes.join(', ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveSection}
                  className="rounded bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-45"
                >
                  {isSaving ? 'Saving...' : 'Save changes'}
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                <SectionFieldsEditor
                  sectionKey={activeSection.section_key}
                  content={draftContent}
                  onChange={setDraftContent}
                  photos={photos}
                />
              </div>

              {/* Regenerate Single Section */}
              <div className="mt-5 border-t border-[#EFECE6] pt-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Regenerate this section with AI
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={regenPrompt}
                    onChange={(e) => setRegenPrompt(e.target.value)}
                    placeholder="Optional: e.g. Make tone warmer / shorter"
                    className="flex-1 rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs focus:border-[#18181B] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isRegenerating}
                    onClick={handleRegenerate}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#18181B] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F6] disabled:opacity-45"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
                    <span>{isRegenerating ? 'Working...' : 'Regenerate'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* Right Live Preview */}
        <div className="lg:col-span-8">
          <SitePreviewFrame
            project={previewProject}
            selectedSectionKey={activeSection?.section_key}
            onSelectSection={(id) => setSelectedId(id)}
            viewport={viewport}
          />
        </div>
      </div>
    </div>
  );
}

function SectionFieldsEditor({ sectionKey, content, onChange, photos }) {
  const setField = (key, value) => onChange({ ...content, [key]: value });

  if (sectionKey === 'hero') {
    return (
      <>
        <Input label="Eyebrow" value={content.eyebrow || ''} onChange={(v) => setField('eyebrow', v)} />
        <Input label="Headline" value={content.headline || ''} onChange={(v) => setField('headline', v)} />
        <Textarea label="Subheadline" value={content.subheadline || ''} onChange={(v) => setField('subheadline', v)} />
        <Input label="Primary CTA label" value={content.primary_cta_label || ''} onChange={(v) => setField('primary_cta_label', v)} />
        {photos.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-[#27272A]">Hero photo</label>
            <select
              value={content.hero_image_url || ''}
              onChange={(e) => setField('hero_image_url', e.target.value || null)}
              className="mt-1 w-full rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs"
            >
              <option value="">No hero photo</option>
              {photos.map((p) => (
                <option key={p.id} value={p.public_url}>
                  {p.original_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </>
    );
  }

  if (sectionKey === 'about') {
    const paragraphs = content.story_paragraphs || [];
    return (
      <>
        <Input label="Heading" value={content.heading || ''} onChange={(v) => setField('heading', v)} />
        <Textarea
          label="Story paragraphs (blank line separates paragraphs)"
          rows={5}
          value={paragraphs.join('\n\n')}
          onChange={(v) =>
            setField(
              'story_paragraphs',
              v
                .split(/\n{2,}/)
                .map((s) => s.trim())
                .filter(Boolean)
            )
          }
        />
      </>
    );
  }

  if (sectionKey === 'offerings') {
    const categories = content.categories || [];
    const updateItem = (ci, ii, patch) => {
      const next = structuredClone(categories);
      next[ci].items[ii] = { ...next[ci].items[ii], ...patch };
      setField('categories', next);
    };
    const addItem = (ci) => {
      const next = structuredClone(categories);
      next[ci].items.push({ name: 'New item', price: '', description: '' });
      setField('categories', next);
    };
    return (
      <>
        <Input label="Heading" value={content.heading || ''} onChange={(v) => setField('heading', v)} />
        <Input label="Intro" value={content.intro || ''} onChange={(v) => setField('intro', v)} />
        <div className="space-y-3">
          {categories.map((cat, ci) => (
            <div key={ci} className="rounded border border-[#E5E1D8] bg-[#FAF9F6] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={cat.name || ''}
                  onChange={(e) => {
                    const next = structuredClone(categories);
                    next[ci].name = e.target.value;
                    setField('categories', next);
                  }}
                  className="w-full rounded border border-[#E5E1D8] bg-white px-2 py-1 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => addItem(ci)}
                  className="shrink-0 text-[11px] font-medium text-[#18181B] underline"
                >
                  + Item
                </button>
              </div>
              {(cat.items || []).map((item, ii) => (
                <div key={ii} className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={item.name || ''}
                    placeholder="Name"
                    onChange={(e) => updateItem(ci, ii, { name: e.target.value })}
                    className="col-span-2 rounded border border-[#E5E1D8] bg-white px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    value={item.price || ''}
                    placeholder="Price"
                    onChange={(e) => updateItem(ci, ii, { price: e.target.value })}
                    className="rounded border border-[#E5E1D8] bg-white px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (sectionKey === 'gallery') {
    const galleryPhotos = content.photos || [];
    return (
      <>
        <Input label="Heading" value={content.heading || ''} onChange={(v) => setField('heading', v)} />
        <div className="space-y-2">
          {galleryPhotos.map((ph, i) => (
            <div key={i} className="flex items-center gap-2 rounded border border-[#E5E1D8] p-2">
              <img src={ph.url} alt="" className="h-10 w-10 rounded object-cover" />
              <input
                type="text"
                value={ph.caption || ''}
                placeholder="Caption..."
                onChange={(e) => {
                  const next = structuredClone(galleryPhotos);
                  next[i].caption = e.target.value;
                  setField('photos', next);
                }}
                className="flex-1 rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2 py-1 text-xs"
              />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (sectionKey === 'contact') {
    return (
      <>
        <Input label="Heading" value={content.heading || ''} onChange={(v) => setField('heading', v)} />
        <Input label="Address" value={content.address || ''} onChange={(v) => setField('address', v)} />
        <Input label="Phone" value={content.phone || ''} onChange={(v) => setField('phone', v)} />
        <Input label="Email" value={content.email || ''} onChange={(v) => setField('email', v)} />
        <Textarea
          label="Opening hours (one line per entry)"
          rows={3}
          value={(content.hours || []).join('\n')}
          onChange={(v) =>
            setField(
              'hours',
              v
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
            )
          }
        />
      </>
    );
  }

  return null;
}

function Input({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#27272A]">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
      />
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 3 }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#27272A]">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
      />
    </div>
  );
}
