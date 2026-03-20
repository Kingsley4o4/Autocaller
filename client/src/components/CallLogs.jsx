import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api'

const statusConfig = {
  called:    { label: 'Called',    color: '#00e5a0', bg: '#00e5a015' },
  initiated: { label: 'Initiated', color: '#ffd166', bg: '#ffd16615' },
  failed:    { label: 'Failed',    color: '#ff4d6d', bg: '#ff4d6d15' },
}

export default function CallLogs({ campaigns }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  const fetchLogs = async () => {
    try {
      const data = await api.getLogs(filter === 'all' ? null : filter)
      setLogs(data)
    } catch { toast.error('Failed to fetch logs') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchLogs() }, [filter])

  useEffect(() => {
    const interval = setInterval(fetchLogs, 8000)
    return () => clearInterval(interval)
  }, [filter])

  const handleClearLogs = async () => {
    if (!confirm('Clear all call logs?')) return
    await api.clearLogs()
    setLogs([])
    toast.success('Logs cleared')
  }

  const called = logs.filter(l => l.status === 'called').length
  const failed = logs.filter(l => l.status === 'failed').length

  return (
    <div style={{ animation: 'fadeInUp 0.4s ease' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, marginBottom: 4 }}>Call Logs</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>{logs.length} total · {called} succeeded · {failed} failed</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Campaign filter */}
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={{
              background: 'var(--surface2)', border: '1px solid var(--border)',
              color: 'var(--text)', borderRadius: 8, padding: '9px 14px',
              fontSize: 13, fontFamily: 'var(--font-body)', outline: 'none',
            }}
          >
            <option value="all">All Campaigns</option>
            {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>

          <button
            onClick={fetchLogs}
            style={{ padding: '9px 16px', borderRadius: 8, background: 'var(--surface2)', color: 'var(--muted)', border: '1px solid var(--border)', fontSize: 13 }}
          >↻ Refresh</button>

          {logs.length > 0 && (
            <button
              onClick={handleClearLogs}
              style={{ padding: '9px 16px', borderRadius: 8, background: '#ff4d6d15', color: '#ff4d6d', border: '1px solid #ff4d6d30', fontSize: 13 }}
            >🗑 Clear</button>
          )}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      ) : logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 40px', color: 'var(--muted)' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
          <p style={{ fontSize: 16 }}>No call logs yet. Start a campaign to see activity here.</p>
        </div>
      ) : (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 12, overflow: 'hidden',
        }}>
          {/* Table header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 140px 100px',
            padding: '12px 20px',
            background: 'var(--surface2)',
            borderBottom: '1px solid var(--border)',
            fontSize: 11, fontWeight: 700, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.08em',
          }}>
            <span>Time</span>
            <span>Contact</span>
            <span>Campaign</span>
            <span>Phone</span>
            <span>Status</span>
          </div>

          {/* Rows */}
          {logs.map((log, i) => {
            const cfg = statusConfig[log.status] || statusConfig.initiated
            return (
              <div
                key={log.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr 140px 100px',
                  padding: '14px 20px',
                  borderBottom: i < logs.length - 1 ? '1px solid var(--border)' : 'none',
                  fontSize: 13,
                  alignItems: 'center',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ color: 'var(--muted)', fontFamily: 'monospace', fontSize: 12 }}>
                  {new Date(log.timestamp).toLocaleTimeString()}<br />
                  <span style={{ fontSize: 11 }}>{new Date(log.timestamp).toLocaleDateString()}</span>
                </span>
                <span style={{ fontWeight: 600 }}>{log.contactName}</span>
                <span style={{ color: 'var(--muted)' }}>{log.campaignName}</span>
                <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{log.phone}</span>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '3px 10px', borderRadius: 20,
                  background: cfg.bg, color: cfg.color,
                  fontSize: 11, fontWeight: 700,
                }}>
                  {cfg.label}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
