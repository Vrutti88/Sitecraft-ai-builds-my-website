import { Database, ExternalLink, Trash2, X } from 'lucide-react';

export default function ProjectsModal({
  isOpen,
  projects,
  activeProjectId,
  onClose,
  onSelectProject,
  onDeleteProject,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-4xl overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700">
              <Database className="h-3.5 w-3.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
                Saved Projects (MySQL Backend)
              </h2>
              <p className="font-mono text-[11px] text-zinc-500">
                GET /api/projects · {projects.length} record{projects.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-200/60 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-x-auto overflow-y-auto">
          {projects.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-zinc-500">
              No projects saved in MySQL yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50/70 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">ID</th>
                  <th className="px-4 py-2.5 font-medium">Business</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Counts</th>
                  <th className="px-4 py-2.5 font-medium">Public URL</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {projects.map((p) => {
                  const isActive = p.id === activeProjectId;
                  return (
                    <tr
                      key={p.id}
                      className={isActive ? 'bg-indigo-50/40' : 'hover:bg-zinc-50/70'}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-zinc-500">
                        #{p.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-950">
                          {p.business_name || `Untitled #${p.id}`}
                        </div>
                        {p.city && (
                          <div className="text-xs text-zinc-500">{p.city}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            p.status === 'published'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : p.status === 'needs_verification'
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-zinc-600">
                        {p.sources_count ?? 0} src · {p.assets_count ?? 0} assets ·{' '}
                        {p.clarifications_count ?? 0} checks
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-600">
                        {p.slug ? `/site/${p.slug}` : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(p.id);
                              onClose();
                            }}
                            className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-900 hover:border-zinc-300"
                          >
                            Open
                          </button>
                          {p.slug && p.status === 'published' && (
                            <a
                              href={`/site/${p.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              <span>Live</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            title="Delete project"
                            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
