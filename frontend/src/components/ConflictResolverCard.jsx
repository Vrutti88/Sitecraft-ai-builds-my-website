import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';

export default function ConflictResolverCard({
  clarification,
  draft,
  onChangeDraft,
  onResolve,
  isWorking,
}) {
  const isDone = clarification.resolution_status !== 'pending';

  const kindLabel = {
    disambiguation: 'Duplicate Business Match',
    conflict: 'Conflicting Sources',
    blocked_source: 'Social Scraping Blocked',
    missing_fact: 'Missing Essential Detail',
  }[clarification.kind] || 'Verification Needed';

  const canConfirm = Boolean(
    draft?.selected_option_id || (draft?.user_answer || '').trim()
  );

  return (
    <div
      className={`rounded-xl border p-5 transition ${
        isDone
          ? 'border-zinc-200 bg-white/80 opacity-85'
          : 'border-amber-200 bg-amber-50/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-100/70 px-2.5 py-1 text-[11px] font-medium text-amber-800">
          {clarification.kind === 'blocked_source' ? (
            <Lock className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>Verification Needed • Never Inventing Facts</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-zinc-500">
            {kindLabel}
          </span>
          {isDone && (
            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] uppercase text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              {clarification.resolution_status === 'skipped' ? 'Skipped' : 'Confirmed'}
            </span>
          )}
        </div>
      </div>

      <p className="mt-3 text-base font-semibold tracking-tight text-zinc-950">
        {clarification.question}
      </p>
      {clarification.context && (
        <p className="mt-1 text-xs leading-relaxed text-zinc-600">
          {clarification.context}
        </p>
      )}

      {Array.isArray(clarification.options) && clarification.options.length > 0 && (
        <div className="mt-3.5 grid gap-2">
          {clarification.options.map((opt) => {
            const selected = draft?.selected_option_id === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                  selected
                    ? 'border-zinc-900 bg-white ring-1 ring-zinc-900'
                    : 'border-amber-200/80 bg-white/90 hover:border-zinc-400'
                }`}
              >
                <input
                  type="radio"
                  name={`clarification-${clarification.id}`}
                  checked={selected}
                  onChange={() =>
                    onChangeDraft({
                      selected_option_id: opt.id,
                      user_answer: opt.value || opt.label,
                    })
                  }
                  className="mt-1 accent-zinc-900"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-zinc-950">
                    {opt.label}
                  </div>
                  {opt.details && (
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {opt.details}
                    </div>
                  )}
                  {opt.source_label && (
                    <div className="mt-1.5 inline-block rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600">
                      Source: {opt.source_label}
                    </div>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      )}

      {clarification.kind !== 'disambiguation' && (
        <div className="mt-3">
          {clarification.kind === 'blocked_source' ? (
            <textarea
              rows={3}
              value={draft?.user_answer || ''}
              onChange={(e) => onChangeDraft({ user_answer: e.target.value })}
              placeholder="Paste bio, services, pricing, or opening hours from this profile..."
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          ) : (
            <input
              type="text"
              value={draft?.user_answer || ''}
              onChange={(e) =>
                onChangeDraft({
                  user_answer: e.target.value,
                  selected_option_id: '',
                })
              }
              placeholder={
                clarification.kind === 'conflict'
                  ? 'Or enter the exact correct value manually...'
                  : 'Enter verified detail...'
              }
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={isWorking}
          onClick={() => onResolve('skipped')}
          className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-950"
        >
          {clarification.kind === 'blocked_source'
            ? 'Skip (keep outbound link)'
            : 'Skip / leave off site'}
        </button>
        <button
          type="button"
          disabled={isWorking || !canConfirm}
          onClick={() => onResolve('resolved')}
          className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-40"
        >
          Confirm
        </button>
      </div>
    </div>
  );
}
