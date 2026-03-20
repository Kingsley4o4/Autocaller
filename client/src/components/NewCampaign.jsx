import { useState } from 'react'
import toast from 'react-hot-toast'
import { api } from '../api'

const inputStyle = {
  background: 'var(--surface2)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  padding: '11px 14px',
  fontSize: 14,
  color: 'var(--text)',
  outline: 'none',
  width: '100%',
  fontFamily: 'var(--font-body)',
}

export default function NewCampaign({ onCreated }) {
  const [name, setName] = useState('')
  const [intervalMinutes, setIntervalMinutes] = useState(5)
  const [deadline, setDeadline] = useState('')
  const [contacts, setContacts] = useState([{ name: '', phone: '' }])
  const [loading, setLoading] = useState(false)

  const addContact = () => setContacts(c => [...c, { name: '', phone: '' }])
  const removeContact = (i) => setContacts(c => c.filter((_, idx) => idx !== i))
  const updateContact = (i, field, val) => {
    setContacts(c => c.map((ct, idx) => idx === i ? { ...ct, [field]: val } : ct))
  }

  const handleSubmit = async () => {
    if (!name.trim()) return toast.error('Campaign name is required')
    if (!deadline) return toast.error('Please set a deadline')
    if (new Date(deadline) <= new Date()) return toast.error('Deadline must be in the future')
    const validContacts = contacts.filter(c => c.name.trim() && c.phone.trim())
    if (!validContacts.length) return toast.error('Add at least one contact with name and phone')

    setLoading(true)
    try {
      const result = await api.createCampaign({ name, contacts: validContacts, intervalMinutes: Number(intervalMinutes), deadline })
      if (result.error) throw new Error(result.error)
      toast.success(`Campaign "${name}" launched! 🚀`)
      onCreated()
    } catch (e) {
      toast.error(e.message || 'Failed to create campaign')
    } finally {
      setLoading(false)
    }
  }

  // Set min datetime to now
  const minDeadline = new Date(Date.now() + 60000).toISOString().slice(0, 16)

  return (
    <div style={{ maxWidth: 700, animation: 'fadeInUp 0.4s ease' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, marginBottom: 8 }}>
        New Campaign
      </h1>
      <p style={{ color: 'var(--muted)', marginBottom: 40 }}>
        Set up auto-calling for multiple contacts at a defined interval until a deadline.
      </p>

      {/* Campaign Name */}
      <Section label="Campaign Name">
        <input
          style={inputStyle}
          placeholder="e.g. Weekly Check-ins, Emergency Alert..."
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </Section>

      {/* Schedule settings */}
      <Section label="Schedule Settings">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>
              Call Interval (minutes)
            </label>
            <input
              style={inputStyle}
              type="number"
              min={1}
              max={1440}
              value={intervalMinutes}
              onChange={e => setIntervalMinutes(e.target.value)}
            />
            <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
              Calls every {intervalMinutes} minute{intervalMinutes != 1 ? 's' : ''}
            </p>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>
              Stop Calling At (Deadline)
            </label>
            <input
              style={{ ...inputStyle, colorScheme: 'dark' }}
              type="datetime-local"
              min={minDeadline}
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
            />
          </div>
        </div>

        {deadline && intervalMinutes && (
          <div style={{
            marginTop: 14, padding: '12px 16px',
            background: '#00e5a010', border: '1px solid #00e5a030',
            borderRadius: 8, fontSize: 13, color: 'var(--accent)',
          }}>
            📞 Calls will be placed every <strong>{intervalMinutes} min</strong> until{' '}
            <strong>{new Date(deadline).toLocaleString()}</strong>
          </div>
        )}
      </Section>

      {/* Contacts */}
      <Section label={`Contacts (${contacts.filter(c => c.name && c.phone).length} valid)`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {contacts.map((contact, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <input
                  style={inputStyle}
                  placeholder="Full name"
                  value={contact.name}
                  onChange={e => updateContact(i, 'name', e.target.value)}
                />
              </div>
              <div style={{ flex: 1 }}>
                <input
                  style={inputStyle}
                  placeholder="+1234567890"
                  value={contact.phone}
                  onChange={e => updateContact(i, 'phone', e.target.value)}
                />
              </div>
              {contacts.length > 1 && (
                <button
                  onClick={() => removeContact(i)}
                  style={{
                    padding: '10px 12px', borderRadius: 8,
                    background: '#ff4d6d15', color: '#ff4d6d',
                    border: '1px solid #ff4d6d30', fontSize: 16,
                    flexShrink: 0,
                  }}
                >×</button>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={addContact}
          style={{
            marginTop: 12, padding: '10px 18px',
            borderRadius: 8, background: 'var(--surface2)',
            color: 'var(--accent)', border: '1px dashed #00e5a050',
            fontSize: 14, fontWeight: 500, width: '100%',
          }}
        >+ Add Contact</button>
      </Section>

      {/* Launch button */}
      <button
        onClick={handleSubmit}
        disabled={loading}
        style={{
          width: '100%', padding: '16px',
          borderRadius: 10, fontSize: 16, fontWeight: 700,
          background: loading ? 'var(--surface2)' : 'var(--accent)',
          color: loading ? 'var(--muted)' : '#0a0a0f',
          border: 'none', marginTop: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
        }}
      >
        {loading ? (
          <>
            <span style={{ width: 18, height: 18, border: '2px solid #444', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
            Launching...
          </>
        ) : '🚀 Launch Campaign'}
      </button>
    </div>
  )
}

function Section({ label, children }) {
  return (
    <div style={{ marginBottom: 32 }}>
      <h3 style={{
        fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700,
        color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em',
        marginBottom: 14,
      }}>{label}</h3>
      {children}
    </div>
  )
}
