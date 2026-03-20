import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import Dashboard from './components/Dashboard'
import NewCampaign from './components/NewCampaign'
import CallLogs from './components/CallLogs'
import { api } from './api'

const tabs = ['Dashboard', 'New Campaign', 'Call Logs']

export default function App() {
  const [tab, setTab] = useState('Dashboard')
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchCampaigns = async () => {
    try {
      const data = await api.getCampaigns()
      setCampaigns(data)
    } catch (e) {
      console.error('Failed to fetch campaigns', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCampaigns()
    const interval = setInterval(fetchCampaigns, 10000) // refresh every 10s
    return () => clearInterval(interval)
  }, [])

  const activeCampaigns = campaigns.filter(c => c.active && !c.isExpired)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1c1c26', color: '#f0f0f8', border: '1px solid #2a2a38' }
        }}
      />

      {/* Header */}
      <header style={{
        padding: '0 40px',
        borderBottom: '1px solid #2a2a38',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 64,
        background: '#0a0a0f',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            position: 'relative',
          }}>
            <span style={{ fontSize: 16 }}>📞</span>
            {activeCampaigns.length > 0 && (
              <span style={{
                position: 'absolute', top: -3, right: -3,
                background: 'var(--accent2)', borderRadius: '50%',
                width: 14, height: 14, fontSize: 9, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff',
              }}>{activeCampaigns.length}</span>
            )}
          </div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, letterSpacing: '-0.5px' }}>
            AutoCaller
          </span>
        </div>

        {/* Tabs */}
        <nav style={{ display: 'flex', gap: 4 }}>
          {tabs.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 20px',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 500,
                background: tab === t ? 'var(--surface2)' : 'transparent',
                color: tab === t ? 'var(--accent)' : 'var(--muted)',
                border: tab === t ? '1px solid var(--border)' : '1px solid transparent',
              }}
            >{t}</button>
          ))}
        </nav>

        {/* Status indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--muted)' }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: activeCampaigns.length > 0 ? 'var(--accent)' : 'var(--muted)',
            display: 'inline-block',
            animation: activeCampaigns.length > 0 ? 'blink 1.5s infinite' : 'none',
          }} />
          {activeCampaigns.length > 0
            ? `${activeCampaigns.length} campaign${activeCampaigns.length > 1 ? 's' : ''} running`
            : 'No active campaigns'}
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, padding: '40px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        {tab === 'Dashboard' && (
          <Dashboard
            campaigns={campaigns}
            loading={loading}
            onRefresh={fetchCampaigns}
            onSwitchTab={setTab}
          />
        )}
        {tab === 'New Campaign' && (
          <NewCampaign
            onCreated={() => { fetchCampaigns(); setTab('Dashboard') }}
          />
        )}
        {tab === 'Call Logs' && (
          <CallLogs campaigns={campaigns} />
        )}
      </main>
    </div>
  )
}
