import { Database, Plus, Sparkles, Trash2 } from 'lucide-react';

const STEPS = [
  { key: 'intake', label: '1. Input' },
  { key: 'verify', label: '2. Verify Facts' },
  { key: 'studio', label: '3. Studio' },
];

export default function TopNav({
  projects,
  activeProject,
  currentStep,
  onSelectStep,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  onOpenProjectsList,
}) {
  const canVisitVerify = Boolean(activeProject);
  const canVisitStudio = Boolean(activeProject?.sections?.length > 0);

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNewProject}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-zinc-950">
              Sitecraft
            </span>
          </button>

          {projects.length > 0 && (
            <div className="hidden items-center gap-1.5 border-l border-zinc-200 pl-3 sm:flex">
              <select
                aria-label="Switch business project"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id) onSelectProject(id);
                }}
                className="max-w-[220px] rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none"
              >
                <option value="">Recent sites ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.business_name || `Untitled #${p.id}`}
                    {p.city ? ` — ${p.city}` : ''}
                    {p.status === 'published' ? ' • Live' : ''}
                  </option>
                ))}
              </select>

              {activeProject && (
                <button
                  type="button"
                  title="Delete current project"
                  onClick={() => onDeleteProject(activeProject.id)}
                  className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <nav className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
          {STEPS.map((step) => {
            const disabled =
              (step.key === 'verify' && !canVisitVerify) ||
              (step.key === 'studio' && !canVisitStudio);
            const active = currentStep === step.key;

            return (
              <button
                key={step.key}
                type="button"
                disabled={disabled}
                onClick={() => onSelectStep(step.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-zinc-950 ring-1 ring-zinc-200'
                    : disabled
                      ? 'cursor-not-allowed text-zinc-400'
                      : 'text-zinc-500 hover:text-zinc-950'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenProjectsList}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:text-zinc-950"
          >
            <Database className="h-3.5 w-3.5 text-zinc-500" />
            <span>Projects ({projects.length})</span>
          </button>

          <button
            type="button"
            onClick={onNewProject}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:border-zinc-300 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5 text-zinc-500" />
            <span>New site</span>
          </button>
        </div>
      </div>
    </header>
  );
}
