import { motion } from 'framer-motion';
import {
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';

function classifyLink(rawUrl) {
  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const lower = normalized.toLowerCase();

  if (
    lower.includes('google.com/maps') ||
    lower.includes('maps.app.goo.gl') ||
    lower.includes('g.page') ||
    lower.includes('business.site')
  ) {
    return {
      url: normalized,
      kind: 'google_listing',
      label: 'Google Business',
      pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    };
  }

  if (lower.includes('instagram.com')) {
    return {
      url: normalized,
      kind: 'social',
      label: 'Instagram',
      pillClass: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800',
    };
  }

  if (lower.includes('facebook.com') || lower.includes('fb.com')) {
    return {
      url: normalized,
      kind: 'social',
      label: 'Facebook',
      pillClass: 'border-sky-200 bg-sky-50 text-sky-800',
    };
  }

  if (lower.includes('linkedin.com')) {
    return {
      url: normalized,
      kind: 'social',
      label: 'LinkedIn',
      pillClass: 'border-blue-200 bg-blue-50 text-blue-800',
    };
  }

  if (lower.includes('x.com') || lower.includes('twitter.com') || lower.includes('tiktok.com')) {
    return {
      url: normalized,
      kind: 'social',
      label: 'Social',
      pillClass: 'border-violet-200 bg-violet-50 text-violet-800',
    };
  }

  return {
    url: normalized,
    kind: 'website',
    label: 'Website',
    pillClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  };
}

function formatShortUrl(url) {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

function getFileBadge(file, kind) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type.includes('pdf')) {
    return { text: 'PDF', cls: 'border-rose-200 bg-rose-50 text-rose-700' };
  }
  if (kind === 'price_list' || name.endsWith('.csv') || name.endsWith('.txt') || name.endsWith('.md')) {
    return { text: 'PRICE LIST', cls: 'border-amber-200 bg-amber-50 text-amber-800' };
  }
  if (file.type.startsWith('image/')) {
    return { text: 'PHOTO', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700' };
  }
  return { text: 'FILE', cls: 'border-zinc-200 bg-zinc-100 text-zinc-700' };
}

export default function IntakeForm({ onSubmit, isSubmitting, error }) {
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [linkInput, setLinkInput] = useState('');
  const [linkChips, setLinkChips] = useState([]);
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]); // { file, kind: 'auto' | 'price_list' }
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  const addLinksFromText = (rawText) => {
    const tokens = rawText
      .split(/[\r\n,\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 3 && s.includes('.'));

    if (tokens.length === 0) return false;

    setLinkChips((prev) => {
      const existingUrls = new Set(prev.map((c) => c.url.toLowerCase()));
      const next = [...prev];
      tokens.forEach((tok) => {
        const chip = classifyLink(tok);
        if (!existingUrls.has(chip.url.toLowerCase())) {
          existingUrls.add(chip.url.toLowerCase());
          next.push(chip);
        }
      });
      return next;
    });

    return true;
  };

  const handleLinkKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === 'Tab') {
      if (linkInput.trim()) {
        e.preventDefault();
        if (addLinksFromText(linkInput)) {
          setLinkInput('');
        }
      }
    } else if (e.key === 'Backspace' && linkInput === '' && linkChips.length > 0) {
      setLinkChips((prev) => prev.slice(0, -1));
    }
  };

  const handleLinkPaste = (e) => {
    const text = e.clipboardData?.getData('text') || '';
    if (text && (text.includes('.') || text.includes('http'))) {
      e.preventDefault();
      if (addLinksFromText(text)) {
        setLinkInput('');
      }
    }
  };

  const commitPendingLink = () => {
    if (linkInput.trim() && addLinksFromText(linkInput)) {
      setLinkInput('');
    }
  };

  const removeChip = (url) => {
    setLinkChips((prev) => prev.filter((c) => c.url !== url));
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []).map((file) => {
      const lower = file.name.toLowerCase();
      const looksLikePriceList =
        lower.includes('menu') ||
        lower.includes('price') ||
        lower.includes('rate') ||
        lower.endsWith('.csv') ||
        lower.endsWith('.txt');
      return {
        file,
        kind: looksLikePriceList ? 'price_list' : 'auto',
      };
    });
    setFiles((prev) => [...prev, ...incoming]);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleFileKind = (index) => {
    setFiles((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? { ...item, kind: item.kind === 'price_list' ? 'auto' : 'price_list' }
          : item
      )
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Include any URL still sitting in the text box when user clicks submit
    let allChips = [...linkChips];
    if (linkInput.trim() && linkInput.includes('.')) {
      const extra = linkInput
        .split(/[\r\n,\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 3 && s.includes('.'))
        .map(classifyLink);
      const seen = new Set(allChips.map((c) => c.url.toLowerCase()));
      extra.forEach((c) => {
        if (!seen.has(c.url.toLowerCase())) {
          seen.add(c.url.toLowerCase());
          allChips.push(c);
        }
      });
    }

    const formData = new FormData();
    if (businessName.trim()) formData.append('business_name', businessName.trim());
    if (city.trim()) formData.append('city', city.trim());
    if (notes.trim()) formData.append('notes', notes.trim());

    const googleChip = allChips.find((c) => c.kind === 'google_listing');
    const websiteChip = allChips.find((c) => c.kind === 'website');
    const socialList = allChips
      .filter((c) => c !== googleChip && c !== websiteChip)
      .map((c) => c.url);

    if (googleChip) formData.append('google_listing_url', googleChip.url);
    if (websiteChip) formData.append('website_url', websiteChip.url);
    if (socialList.length > 0) {
      formData.append('social_links', JSON.stringify(socialList));
    }

    files.forEach(({ file, kind }) => {
      if (kind === 'price_list') {
        formData.append('price_list_files[]', file);
      } else {
        formData.append('files[]', file);
      }
    });

    onSubmit(formData);
  };

  const hasAnyInput =
    businessName.trim() ||
    notes.trim() ||
    linkChips.length > 0 ||
    (linkInput.trim().length > 3 && linkInput.includes('.')) ||
    files.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="mb-7 text-center sm:text-left">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
          <span>STAGE 01 · DROP & TELL</span>
        </div>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">
          Turn what you have into a live website.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-500">
          Drop any mix of your business name, Google Business or social links, PDFs, price lists, and photos.
          We verify every detail with you and never invent missing facts.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-7"
      >
        <div className="space-y-6">
          {/* Business Name & City */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Business Name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Kayani Bakery"
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700">
                City
              </label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Pune"
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Smart Link Pills Input */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-zinc-700">
                Links (Google Business, Instagram, Facebook, Website)
              </label>
              <span className="font-mono text-[11px] text-zinc-400">
                Paste & press Enter
              </span>
            </div>

            <div className="mt-1.5 rounded-lg border border-zinc-200 bg-zinc-50 p-2 transition focus-within:border-zinc-900 focus-within:bg-white">
              {linkChips.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {linkChips.map((chip) => (
                    <span
                      key={chip.url}
                      className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${chip.pillClass}`}
                    >
                      <span className="font-mono text-[10px] uppercase tracking-tight opacity-80">
                        {chip.label}
                      </span>
                      <span className="max-w-[200px] truncate font-mono text-[11px]">
                        {formatShortUrl(chip.url)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeChip(chip.url)}
                        aria-label={`Remove ${chip.url}`}
                        className="rounded p-0.5 opacity-70 transition hover:bg-black/5 hover:opacity-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Link2 className="ml-1 h-4 w-4 shrink-0 text-zinc-400" />
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={handleLinkKeyDown}
                  onPaste={handleLinkPaste}
                  onBlur={commitPendingLink}
                  placeholder="Paste https://instagram.com/... or Google Maps URL"
                  className="w-full bg-transparent py-1 font-mono text-xs text-zinc-950 placeholder:font-sans placeholder:text-sm placeholder:text-zinc-400 focus:outline-none"
                />
                {linkInput.trim().length > 3 && (
                  <button
                    type="button"
                    onClick={commitPendingLink}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Dashed File Drop Zone */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-zinc-700">
                Files: PDFs, Price Lists & Photos
              </label>
              <span className="font-mono text-[11px] text-zinc-400">
                MAX 15MB / FILE
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-7 text-center transition ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/50'
                  : 'border-zinc-300 bg-zinc-50/60 hover:border-zinc-400 hover:bg-zinc-50'
              }`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600">
                <Upload className="h-4 w-4" />
              </div>
              <p className="mt-2.5 text-sm font-medium text-zinc-900">
                Drop brochures, menus, price lists, or photos
              </p>
              <p className="mt-1 font-mono text-[11px] text-zinc-500">
                PDF · CSV · TXT · JPG · PNG · WEBP
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.csv,.txt,.md,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>

            {files.length > 0 && (
              <ul className="mt-3 divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white">
                {files.map(({ file, kind }, idx) => {
                  const isImage = file.type.startsWith('image/');
                  const badge = getFileBadge(file, kind);
                  return (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {isImage ? (
                          <ImageIcon className="h-4 w-4 shrink-0 text-zinc-400" />
                        ) : (
                          <FileText className="h-4 w-4 shrink-0 text-zinc-400" />
                        )}
                        <span className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${badge.cls}`}>
                          {badge.text}
                        </span>
                        <span className="truncate text-xs font-medium text-zinc-900">
                          {file.name}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                          {Math.max(1, Math.round(file.size / 1024))}KB
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {isImage && (
                          <button
                            type="button"
                            onClick={() => toggleFileKind(idx)}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                              kind === 'price_list'
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-300'
                            }`}
                          >
                            {kind === 'price_list' ? 'Reading as Menu/Price List' : 'Use as Price List'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="rounded p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Extra Notes */}
          <div>
            <label className="block text-xs font-medium text-zinc-700">
              Notes, Bio, or Pasted Details <span className="text-zinc-400">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your WhatsApp bio, phone number, hours, or special dishes/services..."
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col items-stretch justify-between gap-3 border-t border-zinc-100 pt-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Golden Rule: we ask instead of guessing missing details.</span>
          </div>

          <button
            type="submit"
            disabled={!hasAnyInput || isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-4 w-4 text-indigo-300" />
            <span>{isSubmitting ? 'Analyzing...' : 'Generate Website'}</span>
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 font-mono text-[11px] text-zinc-400">
        <span className="inline-flex items-center gap-1">
          <Globe className="h-3 w-3" /> Live web search
        </span>
        <span>·</span>
        <span>PDF & image price-list OCR</span>
        <span>·</span>
        <span>MySQL-backed studio</span>
      </div>
    </motion.div>
  );
}
