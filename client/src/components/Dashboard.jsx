import { useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api'

function StatusBadge({ campaign }) {
  const expired = campaign.isExpired
  const active = campaign.active && !expired

  const cfg = active
    ? { label: 'Running', bg: '#00e5a015', color: '#00e5a0', dot: true }
    : expired
    ? { label: 'Expired', bg: '#6b6b8520', color: '#6b6b85', dot: false }
    : { label: 'Stopped', bg: '#ff4d6d15', color: '#ff4d6d', dot: false }

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 12px', borderRadius: 20,
      background: cfg.bg, color: cfg.color,
      fontSize: 12, fontWeight: 600,
    }}>
      {cfg.dot && (
        <span style={{
          width: 6, height: 6, borderRadius: '50%',
          background: cfg.color,
          animation: 'blink 1.5s infinite',
          display: 'inline-block',
        }} />
      )}
      {cfg.label}
    </span>
  )
}

function TimeRemaining({ deadline }) {
  const now = new Date()
  const end = new Date(deadline)
  const diff = end - now

  if (diff <= 0) return <span style={{ color: 'var(--muted)', fontSize: 13 }}>Deadline passed</span>

  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)

  return (
    <span style={{ fontSize: 13, color: 'var(--accent3)', fontFamily: 'monospace' }}>
      {h > 0 ? `${h}h ` : ''}{m}m {s}s remaining
    </span>
  )
}

export default function Dashboard({ campaigns, loading, onRefresh, onSwitchTab }) {
  const [acting, setActing] = useState(null)

  const handleStop = async (id) => {
    setActing(id)
    try {
      await api.stopCampaign(id)
      toast.success('Campaign stopped')
      onRefresh()
    } catch { toast.error('Failed to stop campaign') }
    finally { setActing(null) }
  }

  const handleRestart = async (id) => {
    setActing(id)
    try {
      const res = await api.restartCampaign(id)
      if (res.error) throw new Error(res.error)
      toast.success('Campaign restarted!')
      onRefresh()
    } catch (e) { toast.error(e.message || 'Failed to restart') }
    finally { setActing(null) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this campaign?')) return
    setActing(id)
    try {
      await api.deleteCampaign(id)
      toast.success('Campaign deleted')
      onRefresh()
    } catch { toast.error('Failed to delete') }
    finally { setActing(null) }
  }

  const active = campaigns.filter(c => c.active && !c.isExpired)
  const inactive = campaigns.filter(c => !c.active || c.isExpired)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
      <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
    </div>
  )

  if (!campaigns.length) return (
    <div style={{ textAlign: 'center', padding: '80px 40px', animation: 'fadeInUp 0.4s ease' }}>
      <div style={{ fontSize: 64, marginBottom: 24 }}>📞</div>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, marginBottom: 12 }}>No campaigns yet</h2>
      <p style={{ color: 'var(--muted)', marginBottom: 32 }}>Create your first campaign to start auto-calling contacts.</p>
      <button
        onClick={() => onSwitchTab('New Campaign')}
        style={{
          background: 'var(--accent)', color: '#0a0a0f',
          padding: '12px 28px', borderRadius: 10,
          fontWeight: 700, fontSize: 15,
        }}
      >+ New Campaign</button>
    </div>
  )

  const statCard = (label, value, color) => (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 12, padding: '20px 24px',
      flex: 1, minWidth: 140,
    }}>
      <p style={{ color: 'var(--muted)', fontSize: 12, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>{label}</p>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, color: color || 'var(--text)' }}>{value}</p>
    </div>
  )

  const totalContacts = campaigns.reduce((s, c) => s + c.contacts.length, 0)

  return (
    <div style={{ animation: 'fadeInUp 0.4s ease' }}>
      {/* Stats row */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 40, flexWrap: 'wrap' }}>
        {statCard('Total Campaigns', campaigns.length)}
        {statCard('Running', active.length, 'var(--accent)')}
        {statCard('Stopped / Expired', inactive.length, 'var(--muted)')}
        {statCard('Total Contacts', totalContacts, 'var(--accent3)')}
      </div>

      {/* Active campaigns */}
      {active.length > 0 && (
        <>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, marginBottom: 16, color: 'var(--accent)' }}>
            🟢 Active Campaigns
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 40 }}>
            {active.map(c => (
              <CampaignCard key={c.id} campaign={c} acting={acting} onStop={handleStop} onRestart={handleRestart} onDelete={handleDelete} />
            ))}
          </div>
        </>
      )}

      {/* Inactive campaigns */}
      {inactive.length > 0 && (
        <>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, marginBottom: 16, color: 'var(--muted)' }}>
            ⏹ Inactive Campaigns
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {inactive.map(c => (
              <CampaignCard key={c.id} campaign={c} acting={acting} onStop={handleStop} onRestart={handleRestart} onDelete={handleDelete} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function CampaignCard({ campaign, acting, onStop, onRestart, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const isActing = acting === campaign.id
  const canRestart = !campaign.active && !campaign.isExpired

  return (
    <div style={{
      background: 'var(--surface)',
      border: `1px solid ${campaign.active && !campaign.isExpired ? '#00e5a030' : 'var(--border)'}`,
      borderRadius: 'var(--radius)',
      padding: '20px 24px',
      transition: 'border-color 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: 'var(--surface2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, border: '1px solid var(--border)',
          }}>📞</div>
          <div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, marginBottom: 4 }}>{campaign.name}</h3>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <StatusBadge campaign={campaign} />
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                Every {campaign.intervalMinutes} min
              </span>
              <span style={{ color: 'var(--muted)', fontSize: 13 }}>
                {campaign.contacts.length} contact{campaign.contacts.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {campaign.active && !campaign.isExpired && <TimeRemaining deadline={campaign.deadline} />}

          <button
            onClick={() => setExpanded(e => !e)}
            style={{ padding: '7px 14px', borderRadius: 8, background: 'var(--surface2)', color: 'var(--muted)', fontSize: 13, border: '1px solid var(--border)' }}
          >{expanded ? 'Hide' : 'Details'}</button>

          {campaign.active && !campaign.isExpired && (
            <button
              onClick={() => onStop(campaign.id)}
              disabled={isActing}
              style={{ padding: '7px 14px', borderRadius: 8, background: '#ff4d6d20', color: '#ff4d6d', fontSize: 13, border: '1px solid #ff4d6d40', fontWeight: 600 }}
            >⏹ Stop</button>
          )}
          {canRestart && (
            <button
              onClick={() => onRestart(campaign.id)}
              disabled={isActing}
              style={{ padding: '7px 14px', borderRadius: 8, background: '#00e5a020', color: 'var(--accent)', fontSize: 13, border: '1px solid #00e5a040', fontWeight: 600 }}
            >▶ Restart</button>
          )}
          <button
            onClick={() => onDelete(campaign.id)}
            disabled={isActing}
            style={{ padding: '7px 12px', borderRadius: 8, background: 'transparent', color: 'var(--muted)', fontSize: 13, border: '1px solid var(--border)' }}
          >🗑</button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', animation: 'fadeInUp 0.2s ease' }}>
          <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap', marginBottom: 16 }}>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Deadline</p>
              <p style={{ fontSize: 14 }}>{new Date(campaign.deadline).toLocaleString()}</p>
            </div>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Created</p>
              <p style={{ fontSize: 14 }}>{new Date(campaign.createdAt).toLocaleString()}</p>
            </div>
            <div>
              <p style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Interval</p>
              <p style={{ fontSize: 14 }}>Every {campaign.intervalMinutes} minute{campaign.intervalMinutes !== 1 ? 's' : ''}</p>
            </div>
          </div>

          <p style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Contacts</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {campaign.contacts.map((c, i) => (
              <div key={i} style={{
                background: 'var(--surface2)', border: '1px solid var(--border)',
                borderRadius: 8, padding: '6px 14px', fontSize: 13,
              }}>
                <span style={{ fontWeight: 600 }}>{c.name}</span>
                <span style={{ color: 'var(--muted)', marginLeft: 8 }}>{c.phone}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
