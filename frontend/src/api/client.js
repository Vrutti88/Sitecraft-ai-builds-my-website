const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: 'application/json',
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  listProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (formData) =>
    request('/projects', {
      method: 'POST',
      body: formData,
    }),
  deleteProject: (id) =>
    request(`/projects/${id}`, {
      method: 'DELETE',
    }),
  addAssets: (id, formData) =>
    request(`/projects/${id}/assets`, {
      method: 'POST',
      body: formData,
    }),
  updateAsset: (id, assetId, payload) =>
    request(`/projects/${id}/assets/${assetId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAsset: (id, assetId) =>
    request(`/projects/${id}/assets/${assetId}`, {
      method: 'DELETE',
    }),
  resolveClarifications: (id, payload) =>
    request(`/projects/${id}/clarifications/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addFact: (id, payload) =>
    request(`/projects/${id}/facts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateFact: (id, factId, payload) =>
    request(`/projects/${id}/facts/${factId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteFact: (id, factId) =>
    request(`/projects/${id}/facts/${factId}`, {
      method: 'DELETE',
    }),
  generateWebsite: (id) =>
    request(`/projects/${id}/generate`, {
      method: 'POST',
    }),
  updateSection: (id, sectionId, payload) =>
    request(`/projects/${id}/sections/${sectionId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  regenerateSection: (id, sectionId, instruction) =>
    request(`/projects/${id}/sections/${sectionId}/regenerate`, {
      method: 'POST',
      body: JSON.stringify({ instruction }),
    }),
  updateSettings: (id, payload) =>
    request(`/projects/${id}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  publishWebsite: (id, publish = true) =>
    request(`/projects/${id}/publish`, {
      method: 'POST',
      body: JSON.stringify({ publish }),
    }),
};
