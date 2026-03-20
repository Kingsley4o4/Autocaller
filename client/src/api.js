const BASE = '/api'

export const api = {
  getCampaigns: () => fetch(`${BASE}/campaigns`).then(r => r.json()),
  createCampaign: (data) => fetch(`${BASE}/campaigns`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(r => r.json()),
  stopCampaign: (id) => fetch(`${BASE}/campaigns/${id}/stop`, { method: 'PATCH' }).then(r => r.json()),
  restartCampaign: (id) => fetch(`${BASE}/campaigns/${id}/restart`, { method: 'PATCH' }).then(r => r.json()),
  deleteCampaign: (id) => fetch(`${BASE}/campaigns/${id}`, { method: 'DELETE' }).then(r => r.json()),
  getLogs: (campaignId) => fetch(`${BASE}/logs${campaignId ? `?campaignId=${campaignId}` : ''}`).then(r => r.json()),
  clearLogs: () => fetch(`${BASE}/logs`, { method: 'DELETE' }).then(r => r.json()),
}