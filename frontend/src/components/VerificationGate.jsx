import { AlertTriangle, CheckCircle2, Globe, Lock, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function VerificationGate({ project, onProjectUpdated, onProceedToStudio }) {
  const [draftAnswers, setDraftAnswers] = useState({});
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState('');
  const [newFact, setNewFact] = useState({ fact_key: 'phone', fact_label: 'Phone', fact_value: '' });
  const [showAddFact, setShowAddFact] = useState(false);

  useEffect(() => {
    const initial = {};
    (project.clarifications || []).forEach((c) => {
      initial[c.id] = {
        selected_option_id: c.selected_option_id || '',
        user_answer: c.user_answer || '',
      };
    });
    setDraftAnswers(initial);
  }, [project.id, project.clarifications]);

  const clarifications = project.clarifications || [];
  const pendingClarifications = clarifications.filter((c) => c.resolution_status === 'pending');

  const setDraft = (id, patch) => {
    setDraftAnswers((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const resolveSingle = async (clarification, status) => {
    setError('');
    setIsWorking(true);
    try {
      const draft = draftAnswers[clarification.id] || {};
      const res = await api.resolveClarifications(project.id, {
        resolutions: [
          {
            id: clarification.id,
            status,
            selected_option_id: draft.selected_option_id || null,
            user_answer: draft.user_answer || null,
          },
        ],
        generate_site: false,
      });
      onProjectUpdated(res.project);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsWorking(false);
    }
  };

  const handleBuildWebsite = async () => {
    setError('');
    setIsWorking(true);
    try {
      const pendingResolutions = pendingClarifications.map((c) => {
        const draft = draftAnswers[c.id] || {};
        const hasInput = Boolean(draft.selected_option_id || (draft.user_answer && draft.user_answer.trim()));
        return {
          id: c.id,
          status: hasInput ? 'resolved' : 'skipped',
          selected_option_id: draft.selected_option_id || null,
          user_answer: draft.user_answer?.trim() || null,
        };
      });

      if (pendingResolutions.length > 0) {
        const resolvedRes = await api.resolveClarifications(project.id, {
          resolutions: pendingResolutions,
          generate_site: true,
        });
        onProjectUpdated(resolvedRes.project);
        onProceedToStudio();
      } else {
        const genRes = await api.generateWebsite(project.id);
        onProjectUpdated(genRes.project);
        onProceedToStudio();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsWorking(false);
    }
  };

  const handleAddFact = async (e) => {
    e.preventDefault();
    if (!newFact.fact_value.trim()) return;
    setError('');
    setIsWorking(true);
    try {
      const res = await api.addFact(project.id, newFact);
      onProjectUpdated(res.project);
      setNewFact({ fact_key: 'phone', fact_label: 'Phone', fact_value: '' });
      setShowAddFact(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsWorking(false);
    }
  };

  const handleDeleteFact = async (factId) => {
    setError('');
    try {
      await api.deleteFact(project.id, factId);
      const refreshed = await api.getProject(project.id);
      onProjectUpdated(refreshed.project);
    } catch (err) {
      setError(err.message);
    }
  };

  const kindBadge = (kind) => {
    switch (kind) {
      case 'disambiguation':
        return { text: 'Multiple Matches Found', cls: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]' };
      case 'conflict':
        return { text: 'Sources Disagree', cls: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]' };
      case 'blocked_source':
        return { text: 'Scraping Blocked', cls: 'border-[#E5E1D8] bg-[#F4F3EE] text-[#52525B]' };
      default:
        return { text: 'Missing Detail', cls: 'border-[#E5E1D8] bg-[#FAF9F6] text-[#52525B]' };
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E1D8] pb-6">
        <div>
          <p className="font-mono-code text-[11px] uppercase tracking-widest text-[#71717A]">
            Step 02 · Fact Verification
          </p>
          <h1 className="font-serif-display mt-1.5 text-3xl text-[#18181B] sm:text-4xl">
            {project.business_name || 'Review extracted facts'}
            {project.city ? <span className="text-[#71717A]">, {project.city}</span> : null}
          </h1>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Confirm ambiguities or conflicts below before we assemble your website.
          </p>
        </div>

        <button
          type="button"
          onClick={handleBuildWebsite}
          disabled={isWorking}
          className="rounded-md bg-[#18181B] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition hover:bg-[#27272A] disabled:opacity-45"
        >
          {isWorking
            ? 'Generating website...'
            : project.sections?.length > 0
              ? 'Regenerate website'
              : 'Build grounded website'}
        </button>
      </div>

      {error && (
        <div className="mt-5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Sources Scanned */}
      <div className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
          Sources Checked ({project.sources?.length || 0})
        </h2>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          {(project.sources || []).map((source) => (
            <div
              key={source.id}
              className="flex items-start justify-between gap-3 rounded-md border border-[#E5E1D8] bg-white px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {source.status === 'blocked' ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                  ) : source.status === 'parsed' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                  )}
                  <span className="truncate text-sm font-medium text-[#18181B]">
                    {source.label}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#71717A]">
                  {source.status_message}
                </p>
                {source.source_url && (
                  <a
                    href={source.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex items-center gap-1 font-mono-code text-[11px] text-[#52525B] underline decoration-[#D4D0C5] hover:text-[#18181B]"
                  >
                    <Globe className="h-3 w-3" />
                    <span className="max-w-[230px] truncate">{source.source_url}</span>
                  </a>
                )}
              </div>
              <span
                className={`shrink-0 rounded px-2 py-0.5 font-mono-code text-[10px] uppercase ${
                  source.status === 'parsed'
                    ? 'bg-[#DCFCE7] text-[#166534]'
                    : source.status === 'blocked'
                      ? 'bg-[#FEF3C7] text-[#92400E]'
                      : 'bg-[#F4F3EE] text-[#52525B]'
                }`}
              >
                {source.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Clarifications / Edge Cases */}
      {clarifications.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Questions & Disagreements ({pendingClarifications.length} pending)
            </h2>
          </div>

          <div className="mt-3 space-y-4">
            {clarifications.map((c) => {
              const badge = kindBadge(c.kind);
              const draft = draftAnswers[c.id] || {};
              const isDone = c.resolution_status !== 'pending';

              return (
                <div
                  key={c.id}
                  className={`rounded-lg border p-5 transition ${
                    isDone
                      ? 'border-[#E5E1D8] bg-[#F6F5F0]/70 opacity-85'
                      : 'border-[#D4D0C5] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                      {badge.text}
                    </span>
                    {isDone && (
                      <span className="font-mono-code text-[11px] uppercase text-[#15803D]">
                        {c.resolution_status === 'skipped' ? 'Skipped' : 'Confirmed'}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-base font-medium text-[#18181B]">{c.question}</p>
                  {c.context && (
                    <p className="mt-1 text-xs leading-relaxed text-[#71717A]">{c.context}</p>
                  )}

                  {Array.isArray(c.options) && c.options.length > 0 && (
                    <div className="mt-3.5 grid gap-2">
                      {c.options.map((opt) => {
                        const selected = draft.selected_option_id === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-2.5 text-sm transition ${
                              selected
                                ? 'border-[#18181B] bg-[#FAF9F6]'
                                : 'border-[#E5E1D8] bg-white hover:border-[#A1A1AA]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`clarification-${c.id}`}
                              checked={selected}
                              onChange={() =>
                                setDraft(c.id, {
                                  selected_option_id: opt.id,
                                  user_answer: opt.value || opt.label,
                                })
                              }
                              className="mt-1 accent-[#18181B]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-[#18181B]">{opt.label}</div>
                              {opt.details && (
                                <div className="mt-0.5 text-xs text-[#71717A]">{opt.details}</div>
                              )}
                              {opt.source_label && (
                                <div className="mt-1 font-mono-code text-[10px] text-[#71717A]">
                                  Source: {opt.source_label}
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {c.kind !== 'disambiguation' && (
                    <div className="mt-3">
                      {c.kind === 'blocked_source' ? (
                        <textarea
                          rows={3}
                          value={draft.user_answer || ''}
                          onChange={(e) => setDraft(c.id, { user_answer: e.target.value })}
                          placeholder="Paste bio, services, pricing, or opening hours from this profile..."
                          className="w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                        />
                      ) : (
                        <input
                          type="text"
                          value={draft.user_answer || ''}
                          onChange={(e) =>
                            setDraft(c.id, {
                              user_answer: e.target.value,
                              selected_option_id: '',
                            })
                          }
                          placeholder={
                            c.kind === 'conflict'
                              ? 'Or type the correct value manually...'
                              : 'Enter verified detail...'
                          }
                          className="w-full rounded-md border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                        />
                      )}
                    </div>
                  )}

                  <div className="mt-3.5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isWorking}
                      onClick={() => resolveSingle(c, 'skipped')}
                      className="rounded border border-[#E5E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                    >
                      {c.kind === 'blocked_source' ? 'Skip (keep link only)' : 'Skip / leave off site'}
                    </button>
                    <button
                      type="button"
                      disabled={
                        isWorking ||
                        (!draft.selected_option_id && !(draft.user_answer || '').trim())
                      }
                      onClick={() => resolveSingle(c, 'resolved')}
                      className="rounded bg-[#18181B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-40"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grounded Facts Ledger */}
      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Verified Facts Ledger ({project.facts?.length || 0})
          </h2>
          <button
            type="button"
            onClick={() => setShowAddFact((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#18181B] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add fact
          </button>
        </div>

        {showAddFact && (
          <form
            onSubmit={handleAddFact}
            className="mt-3 grid gap-2 rounded-md border border-[#E5E1D8] bg-white p-3 sm:grid-cols-4"
          >
            <select
              value={newFact.fact_key}
              onChange={(e) => {
                const key = e.target.value;
                const labelMap = {
                  phone: 'Phone',
                  email: 'Email',
                  address: 'Address',
                  hours: 'Hours',
                  service_item: 'Service / Item',
                  about_point: 'About Point',
                };
                setNewFact({ ...newFact, fact_key: key, fact_label: labelMap[key] || key });
              }}
              className="rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs"
            >
              <option value="phone">Phone</option>
              <option value="email">Email</option>
              <option value="address">Address</option>
              <option value="hours">Opening Hours</option>
              <option value="service_item">Service / Menu Item</option>
              <option value="about_point">About Detail</option>
            </select>
            <input
              type="text"
              value={newFact.fact_value}
              onChange={(e) => setNewFact({ ...newFact, fact_value: e.target.value })}
              placeholder="Verified value..."
              className="rounded border border-[#E5E1D8] bg-[#FAF9F6] px-2.5 py-1.5 text-xs sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white"
            >
              Save fact
            </button>
          </form>
        )}

        <div className="mt-3 overflow-hidden rounded-lg border border-[#E5E1D8] bg-white">
          {(project.facts || []).length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-[#71717A]">
              No extracted facts yet. Answer the prompts above or add facts manually.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E1D8] bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#71717A]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Field</th>
                  <th className="px-4 py-2.5 font-medium">Value</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="w-10 px-2 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {project.facts.map((fact) => (
                  <tr key={fact.id} className="align-top">
                    <td className="px-4 py-2.5 text-xs font-medium text-[#52525B]">
                      {fact.fact_label}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-[#18181B]">{fact.fact_value}</td>
                    <td className="px-4 py-2.5 font-mono-code text-[11px] text-[#71717A]">
                      {fact.source_label}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteFact(fact.id)}
                        className="rounded p-1 text-[#A1A1AA] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
