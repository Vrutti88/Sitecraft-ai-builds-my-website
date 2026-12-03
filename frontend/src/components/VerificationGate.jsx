import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Globe,
  Lock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import AiThinkingStepper from './AiThinkingStepper';
import ConflictResolverCard from './ConflictResolverCard';

export default function VerificationGate({
  project,
  onProjectUpdated,
  onProceedToStudio,
}) {
  const [draftOverrides, setDraftOverrides] = useState({});
  const [isWorking, setIsWorking] = useState(false);
  const [isBuildingSite, setIsBuildingSite] = useState(false);
  const [error, setError] = useState('');
  const [newFact, setNewFact] = useState({
    fact_key: 'phone',
    fact_label: 'Phone',
    fact_value: '',
  });
  const [showAddFact, setShowAddFact] = useState(false);

  const clarifications = project.clarifications || [];
  const pendingClarifications = clarifications.filter(
    (c) => c.resolution_status === 'pending'
  );

  const getDraft = (c) => ({
    selected_option_id: c.selected_option_id || '',
    user_answer: c.user_answer || '',
    ...(draftOverrides[c.id] || {}),
  });

  const setDraft = (c, patch) => {
    setDraftOverrides((prev) => ({
      ...prev,
      [c.id]: {
        selected_option_id: c.selected_option_id || '',
        user_answer: c.user_answer || '',
        ...(prev[c.id] || {}),
        ...patch,
      },
    }));
  };

  const resolveSingle = async (clarification, status) => {
    setError('');
    setIsWorking(true);
    try {
      const draft = getDraft(clarification);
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
    setIsBuildingSite(true);
    try {
      const pendingResolutions = pendingClarifications.map((c) => {
        const draft = getDraft(c);
        const hasInput = Boolean(
          draft.selected_option_id || (draft.user_answer && draft.user_answer.trim())
        );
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
      setIsBuildingSite(false);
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

  if (isBuildingSite) {
    return (
      <AiThinkingStepper
        mode="build"
        businessLabel={project.business_name || 'your website'}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="mx-auto max-w-4xl px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-500">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
            <span>STAGE 02 · FACT VERIFICATION</span>
          </div>
          <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-zinc-950">
            {project.business_name || 'Review extracted facts'}
            {project.city ? (
              <span className="font-normal text-zinc-500">, {project.city}</span>
            ) : null}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Resolve any ambiguities or conflicting sources below before assembling your website.
          </p>
        </div>

        <button
          type="button"
          onClick={handleBuildWebsite}
          disabled={isWorking}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-45"
        >
          <Sparkles className="h-4 w-4 text-indigo-300" />
          <span>
            {project.sections?.length > 0
              ? 'Regenerate Website'
              : 'Build Verified Website'}
          </span>
        </button>
      </div>

      {error && (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Sources Scanned */}
      <div className="mt-6">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Sources Checked ({project.sources?.length || 0})
        </h2>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          {(project.sources || []).map((source) => (
            <div
              key={source.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {source.status === 'blocked' ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  ) : source.status === 'parsed' ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  )}
                  <span className="truncate text-sm font-medium text-zinc-950">
                    {source.label}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  {source.status_message}
                </p>
                {source.source_url && (
                  <a
                    href={source.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 underline decoration-zinc-300 hover:text-zinc-950"
                  >
                    <Globe className="h-3 w-3" />
                    <span className="max-w-[230px] truncate">{source.source_url}</span>
                  </a>
                )}
              </div>
              <span
                className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                  source.status === 'parsed'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : source.status === 'blocked'
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                }`}
              >
                {source.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Golden Rule Conflict & Disambiguation Cards */}
      {clarifications.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Conflicts & Missing Info ({pendingClarifications.length} pending)
            </h2>
          </div>

          <div className="mt-3 space-y-4">
            {clarifications.map((c) => (
              <ConflictResolverCard
                key={c.id}
                clarification={c}
                draft={getDraft(c)}
                onChangeDraft={(patch) => setDraft(c, patch)}
                onResolve={(status) => resolveSingle(c, status)}
                isWorking={isWorking}
              />
            ))}
          </div>
        </div>
      )}

      {/* Grounded Facts Ledger */}
      <div className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Verified Facts Ledger ({project.facts?.length || 0})
          </h2>
          <button
            type="button"
            onClick={() => setShowAddFact((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add fact
          </button>
        </div>

        {showAddFact && (
          <form
            onSubmit={handleAddFact}
            className="mt-3 grid gap-2 rounded-lg border border-zinc-200 bg-white p-3 sm:grid-cols-4"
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
                setNewFact({
                  ...newFact,
                  fact_key: key,
                  fact_label: labelMap[key] || key,
                });
              }}
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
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
              className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none sm:col-span-2"
            />
            <button
              type="submit"
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              Save fact
            </button>
          </form>
        )}

        <div className="mt-3 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {(project.facts || []).length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-zinc-500">
              No extracted facts yet. Answer the prompts above or add facts manually.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Field</th>
                  <th className="px-4 py-2.5 font-medium">Verified Value</th>
                  <th className="px-4 py-2.5 font-medium">Source</th>
                  <th className="w-10 px-2 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {project.facts.map((fact) => (
                  <tr key={fact.id} className="align-top">
                    <td className="px-4 py-2.5 text-xs font-medium text-zinc-500">
                      {fact.fact_label}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-zinc-950">
                      {fact.fact_value}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-block rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600">
                        {fact.source_label}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteFact(fact.id)}
                        className="rounded p-1 text-zinc-400 transition hover:text-red-600"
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
    </motion.div>
  );
}
