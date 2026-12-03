import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Monitor,
  Play,
  Plus,
  Rocket,
  Save,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import { detectSiteMood, SITE_MOODS } from '../utils/siteMood';
import SitePreviewFrame from './SitePreviewFrame';

const PALETTES = [
  { key: 'stone', label: 'Stone', swatch: '#FAF9F6' },
  { key: 'forest', label: 'Forest', swatch: '#1F4D36' },
  { key: 'terracotta', label: 'Terracotta', swatch: '#9A482B' },
  { key: 'slate', label: 'Slate', swatch: '#1E293B' },
];

export default function StudioEditor({
  project,
  onProjectUpdated,
  onBackToVerify,
  onNewProject,
}) {
  const sections = project.sections || [];
  const [selectedId, setSelectedId] = useState(sections[0]?.id || null);
  const [draftsBySectionId, setDraftsBySectionId] = useState({});
  const [regenPrompts, setRegenPrompts] = useState({});
  const [slugInput, setSlugInput] = useState(project.slug || '');
  const [viewport, setViewport] = useState('desktop');
  const [motionSeed, setMotionSeed] = useState(0);
  const [savingSectionId, setSavingSectionId] = useState(null);
  const [regeneratingSectionId, setRegeneratingSectionId] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const activeSection =
    sections.find((s) => s.id === selectedId) || sections[0] || null;

  const getSectionContent = (sec) =>
    draftsBySectionId[sec.id] ?? sec.content ?? {};

  const setSectionContent = (secId, nextContent) => {
    setDraftsBySectionId((prev) => ({ ...prev, [secId]: nextContent }));
  };

  const notify = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2500);
  };

  const handleThemeChange = async (patch) => {
    setError('');
    const nextTheme = {
      ...(project.theme || { palette: 'stone', font: 'serif' }),
      ...patch,
    };
    try {
      const res = await api.updateSettings(project.id, { theme: nextTheme });
      onProjectUpdated(res.project);
      if (patch.mood) {
        setMotionSeed((n) => n + 1);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSlugSave = async () => {
    if (!slugInput.trim() || slugInput.trim() === project.slug) return;
    setError('');
    try {
      const res = await api.updateSettings(project.id, {
        slug: slugInput.trim(),
      });
      onProjectUpdated(res.project);
      setSlugInput(res.project.slug || '');
      notify('URL slug updated.');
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

  const handleSaveSection = async (section) => {
    setError('');
    setSavingSectionId(section.id);
    try {
      const res = await api.updateSection(project.id, section.id, {
        content: getSectionContent(section),
      });
      setDraftsBySectionId((prev) => {
        const next = { ...prev };
        delete next[section.id];
        return next;
      });
      onProjectUpdated(res.project);
      notify(`${section.title} saved.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSectionId(null);
    }
  };

  const handleRegenerate = async (section) => {
    setError('');
    setSelectedId(section.id);
    setRegeneratingSectionId(section.id);
    try {
      const instruction = (regenPrompts[section.id] || '').trim() || null;
      const res = await api.regenerateSection(
        project.id,
        section.id,
        instruction
      );
      setDraftsBySectionId((prev) => {
        const next = { ...prev };
        delete next[section.id];
        return next;
      });
      setRegenPrompts((prev) => ({ ...prev, [section.id]: '' }));
      onProjectUpdated(res.project);
      notify(`${section.title} regenerated.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setRegeneratingSectionId(null);
    }
  };

  const handlePublishToggle = async (targetPublish) => {
    setError('');
    setIsPublishing(true);
    try {
      const res = await api.publishWebsite(project.id, targetPublish);
      onProjectUpdated(res.project);
      if (targetPublish) {
        confetti({
          particleCount: 60,
          spread: 65,
          origin: { x: 0.88, y: 0.08 },
        });
        notify('Published live!');
      } else {
        notify('Moved back to Draft.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const liveSitePath = `/site/${project.slug}${project.status === 'published' ? '' : '?preview=1'}`;
  const realPublicUrl = `${window.location.origin}/site/${project.slug}`;

  const copyPublicUrl = () => {
    navigator.clipboard.writeText(realPublicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Reflect unsaved sidebar edits live in the right-hand browser canvas
  const previewProject = {
    ...project,
    sections: sections.map((s) => ({
      ...s,
      content: getSectionContent(s),
    })),
  };

  const photos = (project.assets || []).filter((a) => a.asset_kind === 'photo');
  const activeMood = detectSiteMood(project);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-zinc-50 text-zinc-950">
      {/* Studio Top Bar (h-14) */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 sm:px-5">
        {/* Left: Back + Business Name + Draft/Live Badge */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackToVerify}
            title="Back to Fact Verification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <span className="truncate text-sm font-semibold tracking-tight text-zinc-950">
              {project.business_name || 'Untitled Business'}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${
                project.status === 'published'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-600'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  project.status === 'published' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {project.status === 'published' ? 'Live' : 'Draft'}
            </span>
          </div>
        </div>

        {/* Center: Desktop / Mobile Viewport Toggle */}
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewport === 'desktop'
                ? 'bg-white text-zinc-950 ring-1 ring-zinc-200'
                : 'text-zinc-500 hover:text-zinc-950'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewport === 'mobile'
                ? 'bg-white text-zinc-950 ring-1 ring-zinc-200'
                : 'text-zinc-500 hover:text-zinc-950'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>

        {/* Right: Theme + Publish Live / Copyable Public URL Pill */}
        <div className="flex items-center gap-2.5">
          {feedback && (
            <span className="hidden font-mono text-[11px] font-medium text-emerald-700 md:inline">
              {feedback}
            </span>
          )}

          {/* Theme Palette, Font & Motion Style */}
          <div className="hidden items-center gap-1.5 border-r border-zinc-200 pr-2.5 lg:flex">
            {PALETTES.map((pal) => {
              const active = (project.theme?.palette || 'stone') === pal.key;
              return (
                <button
                  key={pal.key}
                  type="button"
                  title={`${pal.label} palette`}
                  onClick={() => handleThemeChange({ palette: pal.key })}
                  className={`h-4 w-4 rounded-full border transition ${
                    active
                      ? 'ring-2 ring-zinc-900 ring-offset-1'
                      : 'border-zinc-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: pal.swatch }}
                />
              );
            })}
            <button
              type="button"
              onClick={() =>
                handleThemeChange({
                  font: (project.theme?.font || 'serif') === 'serif' ? 'sans' : 'serif',
                })
              }
              title="Toggle heading typography"
              className="ml-1 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-600 hover:border-zinc-300"
            >
              {project.theme?.font || 'serif'}
            </button>
            <select
              aria-label="Website style and animation mood"
              value={project.theme?.mood || 'auto'}
              onChange={(e) => handleThemeChange({ mood: e.target.value })}
              className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 focus:border-zinc-400 focus:outline-none"
            >
              <option value="auto">Auto ({activeMood.label})</option>
              {Object.values(SITE_MOODS).map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMotionSeed((n) => n + 1)}
              title="Replay entrance animations"
              className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 hover:border-zinc-300 hover:text-zinc-950"
            >
              <Play className="h-2.5 w-2.5" />
              <span>Motion</span>
            </button>
          </div>

          <a
            href={liveSitePath}
            target="_blank"
            rel="noreferrer"
            title={project.status === 'published' ? 'Open live public page' : 'Open draft preview'}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:text-zinc-950"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {project.status === 'published' ? 'Open' : 'Preview'}
            </span>
          </a>

          {project.status === 'published' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyPublicUrl}
                title={`Click to copy live URL (${realPublicUrl})`}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="max-w-[190px] truncate">
                  websites.co.in/{project.slug}
                </span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-emerald-700" />
                )}
              </button>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => handlePublishToggle(false)}
                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-950"
              >
                Unpublish
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isPublishing}
              onClick={() => handlePublishToggle(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>{isPublishing ? 'Publishing...' : 'Publish Live'}</span>
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="shrink-0 border-b border-red-200 bg-red-50 px-5 py-2 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Split-Screen Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar (w-[380px]) */}
        <aside className="flex w-full shrink-0 flex-col border-r border-zinc-200 bg-white md:w-[380px]">
          <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Website Sections ({sections.length})
            </span>
            <button
              type="button"
              onClick={onNewProject}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-950"
            >
              + New site
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {sections.map((sec) => {
              const isExpanded = activeSection?.id === sec.id;
              const isDirty = Boolean(draftsBySectionId[sec.id]);
              const isRegen = regeneratingSectionId === sec.id;
              const isSave = savingSectionId === sec.id;
              const sectionContent = getSectionContent(sec);

              return (
                <div
                  key={sec.id}
                  className={`rounded-xl border transition ${
                    isExpanded
                      ? 'border-zinc-300 bg-white'
                      : 'border-zinc-200 bg-zinc-50/50 hover:border-zinc-300'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedId(sec.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      )}
                      <span className="truncate text-sm font-semibold tracking-tight text-zinc-950">
                        {sec.title}
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">
                        v{sec.version}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={isRegen}
                        onClick={() => handleRegenerate(sec)}
                        title="Regenerate this section with AI"
                        className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-600 transition hover:bg-indigo-100 disabled:opacity-50"
                      >
                        <Sparkles
                          className={`h-3 w-3 ${isRegen ? 'animate-spin' : ''}`}
                        />
                        <span>{isRegen ? 'Working' : '✨ Regenerate'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(sec)}
                        title={sec.is_visible ? 'Hide section' : 'Show section'}
                        className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-950"
                      >
                        {sec.is_visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Verified Source Attribution */}
                  {sec.source_notes?.length > 0 && (
                    <div className="border-t border-zinc-100 px-3.5 py-1.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                        <ShieldCheck className="h-3 w-3 text-emerald-600" />
                        Verified via: {sec.source_notes.join(', ')}
                      </span>
                    </div>
                  )}

                  {/* Expanded Section Fields */}
                  {isExpanded && (
                    <div className="space-y-3 border-t border-zinc-100 p-3.5">
                      <SectionFieldsEditor
                        sectionKey={sec.section_key}
                        content={sectionContent}
                        onChange={(next) => setSectionContent(sec.id, next)}
                        photos={photos}
                      />

                      {/* AI Prompt Refinement Input */}
                      <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-2.5">
                        <label className="block font-mono text-[10px] uppercase tracking-wider text-indigo-600">
                          AI Section Instruction
                        </label>
                        <div className="mt-1.5 flex gap-1.5">
                          <input
                            type="text"
                            value={regenPrompts[sec.id] || ''}
                            onChange={(e) =>
                              setRegenPrompts((prev) => ({
                                ...prev,
                                [sec.id]: e.target.value,
                              }))
                            }
                            placeholder="e.g. Shorter, warmer tone..."
                            className="flex-1 rounded-md border border-indigo-200 bg-white px-2.5 py-1 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={isRegen}
                            onClick={() => handleRegenerate(sec)}
                            className="shrink-0 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {isRegen ? '...' : 'Apply'}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-end pt-1">
                        <button
                          type="button"
                          disabled={isSave}
                          onClick={() => handleSaveSection(sec)}
                          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                            isDirty
                              ? 'bg-zinc-900 text-white hover:bg-zinc-800'
                              : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                          }`}
                        >
                          <Save className="h-3 w-3" />
                          <span>{isSave ? 'Saving...' : 'Save changes'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Slug / URL Settings Footer */}
          <div className="border-t border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] text-zinc-500">
                Slug:
              </span>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                onBlur={handleSlugSave}
                onKeyDown={(e) => e.key === 'Enter' && handleSlugSave()}
                className="min-w-0 flex-1 rounded border border-zinc-200 bg-white px-2 py-1 font-mono text-[11px] text-zinc-900 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>
        </aside>

        {/* Right Live Preview Canvas */}
        <main className="flex-1 overflow-y-auto bg-zinc-50 p-4 sm:p-6 lg:p-8">
          <SitePreviewFrame
            project={previewProject}
            selectedSectionKey={activeSection?.section_key}
            onSelectSection={(id) => setSelectedId(id)}
            viewport={viewport}
            regeneratingSectionId={regeneratingSectionId}
            motionSeed={motionSeed}
          />
        </main>
      </div>
    </div>
  );
}

function SectionFieldsEditor({ sectionKey, content, onChange, photos }) {
  const setField = (key, value) => onChange({ ...content, [key]: value });

  if (sectionKey === 'hero') {
    return (
      <>
        <Input
          label="Eyebrow"
          value={content.eyebrow || ''}
          onChange={(v) => setField('eyebrow', v)}
        />
        <Input
          label="Headline"
          value={content.headline || ''}
          onChange={(v) => setField('headline', v)}
        />
        <Textarea
          label="Subheadline"
          value={content.subheadline || ''}
          onChange={(v) => setField('subheadline', v)}
        />
        <Input
          label="Primary CTA Label"
          value={content.primary_cta_label || ''}
          onChange={(v) => setField('primary_cta_label', v)}
        />
        {photos.length > 0 && (
          <div>
            <label className="block text-[11px] font-medium text-zinc-600">
              Hero Photo
            </label>
            <select
              value={content.hero_image_url || ''}
              onChange={(e) => setField('hero_image_url', e.target.value || null)}
              className="mt-1 w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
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
        <Input
          label="Heading"
          value={content.heading || ''}
          onChange={(v) => setField('heading', v)}
        />
        <Textarea
          label="Story Paragraphs (blank line separates paragraphs)"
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
    const removeItem = (ci, ii) => {
      const next = structuredClone(categories);
      next[ci].items.splice(ii, 1);
      setField('categories', next);
    };
    return (
      <>
        <Input
          label="Heading"
          value={content.heading || ''}
          onChange={(v) => setField('heading', v)}
        />
        <Input
          label="Intro"
          value={content.intro || ''}
          onChange={(v) => setField('intro', v)}
        />
        <div className="space-y-3">
          {categories.map((cat, ci) => (
            <div
              key={ci}
              className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={cat.name || ''}
                  onChange={(e) => {
                    const next = structuredClone(categories);
                    next[ci].name = e.target.value;
                    setField('categories', next);
                  }}
                  className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold text-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => addItem(ci)}
                  className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Plus className="h-3 w-3" /> Item
                </button>
              </div>
              {(cat.items || []).map((item, ii) => (
                <div
                  key={ii}
                  className="space-y-1.5 rounded border border-zinc-200 bg-white p-2"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={item.name || ''}
                      placeholder="Item name"
                      onChange={(e) => updateItem(ci, ii, { name: e.target.value })}
                      className="min-w-0 flex-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-900"
                    />
                    <input
                      type="text"
                      value={item.price || ''}
                      placeholder="Price"
                      onChange={(e) => updateItem(ci, ii, { price: e.target.value })}
                      className="w-20 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-xs text-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(ci, ii)}
                      title="Remove item"
                      className="rounded p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.description || ''}
                    placeholder="Short factual description (optional)"
                    onChange={(e) =>
                      updateItem(ci, ii, { description: e.target.value })
                    }
                    className="w-full rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] text-zinc-700"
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
        <Input
          label="Heading"
          value={content.heading || ''}
          onChange={(v) => setField('heading', v)}
        />
        <div className="space-y-2">
          {galleryPhotos.map((ph, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 p-2"
            >
              <img
                src={ph.url}
                alt=""
                className="h-10 w-10 rounded object-cover"
              />
              <input
                type="text"
                value={ph.caption || ''}
                placeholder="Caption..."
                onChange={(e) => {
                  const next = structuredClone(galleryPhotos);
                  next[i].caption = e.target.value;
                  setField('photos', next);
                }}
                className="flex-1 rounded border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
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
        <Input
          label="Heading"
          value={content.heading || ''}
          onChange={(v) => setField('heading', v)}
        />
        <Input
          label="Address"
          value={content.address || ''}
          onChange={(v) => setField('address', v)}
        />
        <Input
          label="Phone"
          value={content.phone || ''}
          onChange={(v) => setField('phone', v)}
        />
        <Input
          label="Email"
          value={content.email || ''}
          onChange={(v) => setField('email', v)}
        />
        <Textarea
          label="Opening Hours (one line per entry)"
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
      <label className="block text-[11px] font-medium text-zinc-600">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-950 focus:border-zinc-900 focus:bg-white focus:outline-none"
      />
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 3 }) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-zinc-600">
        {label}
      </label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-950 focus:border-zinc-900 focus:bg-white focus:outline-none"
      />
    </div>
  );
}
