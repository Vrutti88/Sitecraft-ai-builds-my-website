import { Plus, Trash2 } from 'lucide-react';

const STEPS = [
  { key: 'intake', label: '1. Intake' },
  { key: 'verify', label: '2. Verify Facts' },
  { key: 'studio', label: '3. Studio & Publish' },
];

export default function TopNav({
  projects,
  activeProject,
  currentStep,
  onSelectStep,
  onSelectProject,
  onNewProject,
  onDeleteProject,
}) {
  const canVisitVerify = Boolean(activeProject);
  const canVisitStudio = Boolean(activeProject?.sections?.length > 0);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E1D8] bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNewProject}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded border border-[#18181B] bg-[#18181B] text-[11px] font-semibold text-[#FAF9F6]">
              S
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#18181B]">
              Sitecraft
            </span>
          </button>

          {projects.length > 0 && (
            <div className="hidden items-center gap-1.5 border-l border-[#E5E1D8] pl-3 sm:flex">
              <select
                aria-label="Switch business project"
                value={activeProject?.id || ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  if (id) onSelectProject(id);
                }}
                className="max-w-[210px] rounded border border-[#E5E1D8] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] focus:border-[#18181B] focus:outline-none"
              >
                <option value="">Recent sites ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.business_name || `Untitled #${p.id}`}
                    {p.city ? ` — ${p.city}` : ''}
                    {p.status === 'published' ? ' (Live)' : ''}
                  </option>
                ))}
              </select>

              {activeProject && (
                <button
                  type="button"
                  title="Delete current project"
                  onClick={() => onDeleteProject(activeProject.id)}
                  className="rounded p-1 text-[#71717A] transition hover:bg-[#EFECE6] hover:text-[#B91C1C]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <nav className="flex items-center gap-1 rounded-md border border-[#E5E1D8] bg-[#F3F1EC] p-0.5">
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
                className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : disabled
                      ? 'cursor-not-allowed text-[#A1A1AA]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                }`}
              >
                {step.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex items-center gap-1.5 rounded border border-[#E5E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#18181B]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New site</span>
        </button>
      </div>
    </header>
  );
}
