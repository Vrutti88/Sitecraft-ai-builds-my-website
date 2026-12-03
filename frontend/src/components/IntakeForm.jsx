import { FileText, Image as ImageIcon, Link2, Plus, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';

export default function IntakeForm({ onSubmit, isSubmitting, error }) {
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [googleListingUrl, setGoogleListingUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [socialLinks, setSocialLinks] = useState(['']);
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]); // { file, kind: 'auto' | 'price_list' }
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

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

  const updateSocial = (index, value) => {
    setSocialLinks((prev) => prev.map((v, idx) => (idx === index ? value : v)));
  };

  const addSocialField = () => setSocialLinks((prev) => [...prev, '']);

  const removeSocialField = (index) => {
    setSocialLinks((prev) => (prev.length === 1 ? [''] : prev.filter((_, idx) => idx !== index)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    if (businessName.trim()) formData.append('business_name', businessName.trim());
    if (city.trim()) formData.append('city', city.trim());
    if (googleListingUrl.trim()) formData.append('google_listing_url', googleListingUrl.trim());
    if (websiteUrl.trim()) formData.append('website_url', websiteUrl.trim());
    if (notes.trim()) formData.append('notes', notes.trim());

    const cleanSocials = socialLinks.map((s) => s.trim()).filter(Boolean);
    if (cleanSocials.length > 0) {
      formData.append('social_links', JSON.stringify(cleanSocials));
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
    googleListingUrl.trim() ||
    websiteUrl.trim() ||
    notes.trim() ||
    socialLinks.some((s) => s.trim()) ||
    files.length > 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8">
        <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#71717A]">
          Step 01 · Business Intake
        </p>
        <h1 className="font-serif-display mt-2 text-4xl tracking-tight text-[#18181B] sm:text-5xl">
          Share whatever you have.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#52525B]">
          Enter any mix of details below—your business name, links, PDFs, price lists, or photos.
          We gather what is public, flag disagreements, and ask before publishing anything uncertain.
        </p>
      </div>

      {error && (
        <div className="mb-6 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-lg border border-[#E5E1D8] bg-white p-5 sm:p-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Identity & Location
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#27272A]">
                Business name
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Kayani Bakery"
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#27272A]">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune"
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#E5E1D8] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Links & Profiles
            </h2>
            <span className="text-[11px] text-[#71717A]">Optional</span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#27272A]">
                Google Business listing URL
              </label>
              <input
                type="url"
                value={googleListingUrl}
                onChange={(e) => setGoogleListingUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#27272A]">
                Existing website URL
              </label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-[#27272A]">
                Social media links
              </label>
              <button
                type="button"
                onClick={addSocialField}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
              >
                <Plus className="h-3 w-3" /> Add link
              </button>
            </div>
            <div className="mt-1.5 space-y-2">
              {socialLinks.map((link, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Link2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#A1A1AA]" />
                    <input
                      type="url"
                      value={link}
                      onChange={(e) => updateSocial(index, e.target.value)}
                      placeholder="https://instagram.com/yourbusiness"
                      className="w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] py-2 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
                    />
                  </div>
                  {socialLinks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSocialField(index)}
                      className="rounded p-2 text-[#71717A] hover:bg-[#F4F3EE] hover:text-[#18181B]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#E5E1D8] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Files: PDFs, Price Lists & Photos
            </h2>
            <span className="text-[11px] text-[#71717A]">Up to 15 MB each</span>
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
            className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-6 py-8 text-center transition ${
              isDragging
                ? 'border-[#18181B] bg-[#F4F3EE]'
                : 'border-[#D4D0C5] bg-[#FAF9F6] hover:border-[#18181B]'
            }`}
          >
            <Upload className="h-5 w-5 text-[#71717A]" />
            <p className="mt-2 text-sm font-medium text-[#18181B]">
              Drop brochures, menus, price lists, or photos here
            </p>
            <p className="mt-1 text-xs text-[#71717A]">
              Supports PDF, CSV, TXT, JPG, PNG, WebP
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
            <ul className="mt-4 divide-y divide-[#EFECE6] rounded-md border border-[#E5E1D8]">
              {files.map(({ file, kind }, idx) => {
                const isImage = file.type.startsWith('image/');
                return (
                  <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isImage ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#71717A]" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-[#71717A]" />
                      )}
                      <span className="truncate font-medium text-[#18181B]">{file.name}</span>
                      <span className="shrink-0 text-xs text-[#71717A]">
                        ({Math.max(1, Math.round(file.size / 1024))} KB)
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {isImage && (
                        <button
                          type="button"
                          onClick={() => toggleFileKind(idx)}
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium transition ${
                            kind === 'price_list'
                              ? 'border-[#18181B] bg-[#18181B] text-white'
                              : 'border-[#E5E1D8] bg-[#FAF9F6] text-[#52525B] hover:border-[#18181B]'
                          }`}
                        >
                          {kind === 'price_list' ? 'Price List / Menu' : 'Mark as Price List'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="rounded p-1 text-[#71717A] hover:text-[#B91C1C]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-5">
            <label className="block text-xs font-medium text-[#27272A]">
              Extra notes or pasted details (optional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your WhatsApp bio, opening hours, address, or any details you want included..."
              className="mt-1.5 w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <p className="text-xs text-[#71717A]">
            Golden Rule: we never guess phone numbers, prices, or hours.
          </p>
          <button
            type="submit"
            disabled={!hasAnyInput || isSubmitting}
            className="inline-flex items-center gap-2 rounded-md bg-[#18181B] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isSubmitting ? 'Reading sources & searching web...' : 'Analyze sources & check facts'}
          </button>
        </div>
      </form>
    </div>
  );
}
