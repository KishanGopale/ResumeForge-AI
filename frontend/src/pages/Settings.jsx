import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { getApiKeys, addApiKey, deleteApiKey, activateApiKey } from '../services/api';
import { FiKey, FiPlus, FiTrash2, FiCheck, FiExternalLink, FiZap, FiChevronDown, FiChevronUp, FiInfo } from 'react-icons/fi';
import toast from 'react-hot-toast';

const PROVIDERS = [
  {
    id: 'groq', name: 'Groq', type: 'Free', limit: '30 req/min, 14,400 req/day',
    placeholder: 'gsk_...', url: 'https://console.groq.com/keys', color: '#16a34a', recommended: true,
    steps: [
      'Go to console.groq.com/keys',
      'Sign up with Google or GitHub (free, no credit card)',
      'Click "Create API Key"',
      'Give it any name (e.g. "Resume Builder")',
      'Copy the key (starts with gsk_...)',
      'Paste it below'
    ]
  },
  {
    id: 'cerebras', name: 'Cerebras', type: 'Free', limit: '30 req/min, unlimited',
    placeholder: 'csk-...', url: 'https://cloud.cerebras.ai', color: '#16a34a',
    steps: [
      'Go to cloud.cerebras.ai',
      'Sign up with Google or email (free)',
      'Go to "API Keys" section in dashboard',
      'Click "Create new API Key"',
      'Copy the key (starts with csk-...)',
      'Paste it below'
    ]
  },
  {
    id: 'openrouter', name: 'OpenRouter', type: 'Free + Paid', limit: 'Free models available',
    placeholder: 'sk-or-...', url: 'https://openrouter.ai/keys', color: '#0ea5e9',
    steps: [
      'Go to openrouter.ai/keys',
      'Sign up with Google (free)',
      'Click "Create Key"',
      'Copy the key (starts with sk-or-...)',
      'Paste it below',
      'Note: Some models are free, some cost credits'
    ]
  },
  {
    id: 'gemini', name: 'Google Gemini', type: 'Free', limit: '15 req/min, 1,500 req/day',
    placeholder: 'AIza...', url: 'https://aistudio.google.com/apikey', color: '#16a34a',
    steps: [
      'Go to aistudio.google.com/apikey',
      'Sign in with your Google account',
      'Click "Create API Key"',
      'Select any Google Cloud project (or create one)',
      'Copy the key (starts with AIza...)',
      'Paste it below'
    ]
  },
  {
    id: 'cohere', name: 'Cohere', type: 'Free', limit: '20 req/min, free tier',
    placeholder: '...', url: 'https://dashboard.cohere.com/api-keys', color: '#16a34a',
    steps: [
      'Go to dashboard.cohere.com',
      'Sign up with Google or email (free)',
      'Go to "API Keys" in left sidebar',
      'You will see a Trial key already created',
      'Copy that key',
      'Paste it below'
    ]
  },
  {
    id: 'mistral', name: 'Mistral', type: 'Free + Paid', limit: 'Free tier with limits',
    placeholder: '...', url: 'https://console.mistral.ai/api-keys', color: '#0ea5e9',
    steps: [
      'Go to console.mistral.ai',
      'Sign up with email (free tier available)',
      'Go to "API Keys" section',
      'Click "Create new key"',
      'Copy the key',
      'Paste it below'
    ]
  },
  {
    id: 'openai', name: 'OpenAI (GPT-4o)', type: 'Paid', limit: 'Pay per use (~$0.01/resume)',
    placeholder: 'sk-...', url: 'https://platform.openai.com/api-keys', color: '#f59e0b',
    steps: [
      'Go to platform.openai.com/api-keys',
      'Sign up or login to OpenAI',
      'Add payment method (required for API access)',
      'Click "Create new secret key"',
      'Copy the key (starts with sk-...)',
      'Paste it below',
      'Cost: ~$0.01 per resume generation'
    ]
  },
  {
    id: 'anthropic', name: 'Anthropic (Claude)', type: 'Paid', limit: 'Pay per use (~$0.01/resume)',
    placeholder: 'sk-ant-...', url: 'https://console.anthropic.com/settings/keys', color: '#f59e0b',
    steps: [
      'Go to console.anthropic.com',
      'Sign up and add payment method',
      'Go to Settings > API Keys',
      'Click "Create Key"',
      'Copy the key (starts with sk-ant-...)',
      'Paste it below',
      'Cost: ~$0.01 per resume generation'
    ]
  },
];

export default function Settings() {
  const [keys, setKeys] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ keyName: '', apiKey: '', provider: 'groq' });
  const [loading, setLoading] = useState(false);
  const [showGuide, setShowGuide] = useState(null);

  useEffect(() => { fetchKeys(); }, []);

  async function fetchKeys() {
    try { const res = await getApiKeys(); setKeys(res.data); } catch { }
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.apiKey.trim()) { toast.error('Please enter an API key'); return; }
    setLoading(true);
    try {
      const providerName = PROVIDERS.find(p => p.id === form.provider)?.name || form.provider;
      await addApiKey({ keyName: form.keyName || providerName, apiKey: form.apiKey, provider: form.provider });
      toast.success('API key added & activated');
      setForm({ keyName: '', apiKey: '', provider: 'groq' });
      setShowForm(false);
      fetchKeys();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add key');
    } finally { setLoading(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this API key?')) return;
    try { await deleteApiKey(id); toast.success('Deleted'); fetchKeys(); }
    catch { toast.error('Failed'); }
  }

  async function handleActivate(id) {
    try { await activateApiKey(id); toast.success('Activated'); fetchKeys(); }
    catch { toast.error('Failed'); }
  }

  const selectedProvider = PROVIDERS.find(p => p.id === form.provider);
  const activeKey = keys.find(k => k.is_active);

  return (
    <Layout>
      <div className="page-header">
        <h1>Settings</h1>
        <p>Configure your AI provider for resume generation</p>
      </div>

      {/* Active Provider Status */}
      <div className="card" style={{ marginBottom: '20px', background: activeKey ? '#f0fdf4' : '#fef2f2', border: `1px solid ${activeKey ? '#bbf7d0' : '#fecaca'}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <FiZap style={{ fontSize: '24px', color: activeKey ? '#16a34a' : '#dc2626' }} />
          <div>
            <strong style={{ fontSize: '15px' }}>{activeKey ? `Active: ${activeKey.key_name} (${activeKey.provider?.toUpperCase()})` : 'No API key configured'}</strong>
            <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
              {activeKey ? `Using ${activeKey.masked_key} for all AI operations` : 'You need an API key to upload resumes, parse JDs, and generate resumes'}
            </p>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FiKey /> API Keys</h2>
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><FiPlus /> Add Key</button>
        </div>

        {/* How to get a key - expandable guide */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <FiInfo style={{ color: 'var(--primary)' }} />
            <strong style={{ fontSize: '14px' }}>How to get a free API key (step-by-step)</strong>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
            {PROVIDERS.map(p => (
              <div key={p.id} style={{
                border: `1px solid ${showGuide === p.id ? p.color : '#e2e8f0'}`,
                borderRadius: '8px', overflow: 'hidden',
                background: keys.some(k => k.provider === p.id && k.is_active) ? `${p.color}08` : '#fff',
              }}>
                {/* Header */}
                <div
                  onClick={() => setShowGuide(showGuide === p.id ? null : p.id)}
                  style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <div>
                    <strong style={{ fontSize: '13px' }}>{p.name}</strong>
                    {p.recommended && <span style={{ background: '#dcfce7', color: '#166534', padding: '1px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 600, marginLeft: '6px' }}>Best</span>}
                    <span style={{
                      background: p.type === 'Free' ? '#dcfce7' : p.type === 'Paid' ? '#fef3c7' : '#dbeafe',
                      color: p.type === 'Free' ? '#166534' : p.type === 'Paid' ? '#92400e' : '#1e40af',
                      padding: '1px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 600, marginLeft: '6px'
                    }}>{p.type}</span>
                    <div style={{ color: '#64748b', fontSize: '11px', marginTop: '2px' }}>{p.limit}</div>
                  </div>
                  {showGuide === p.id ? <FiChevronUp /> : <FiChevronDown />}
                </div>

                {/* Steps */}
                {showGuide === p.id && (
                  <div style={{ padding: '0 14px 14px', borderTop: '1px solid #e2e8f0' }}>
                    <ol style={{ margin: '10px 0 0 0', paddingLeft: '18px', lineHeight: '2', fontSize: '13px' }}>
                      {p.steps.map((step, i) => (
                        <li key={i}>
                          {step.includes(p.url.replace('https://', '')) ? (
                            <span>Go to <a href={p.url} target="_blank" rel="noopener" style={{ color: 'var(--primary)', fontWeight: 600 }}>{p.url.replace('https://', '')} <FiExternalLink style={{ fontSize: '10px' }} /></a></span>
                          ) : (
                            step
                          )}
                        </li>
                      ))}
                    </ol>
                    <a href={p.url} target="_blank" rel="noopener"
                      style={{ display: 'inline-block', marginTop: '8px', background: p.color, color: '#fff', padding: '6px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}>
                      Open {p.name} <FiExternalLink style={{ fontSize: '10px' }} />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Key Form */}
        {showForm && (
          <form onSubmit={handleAdd} style={{ border: '2px solid var(--primary)', borderRadius: 'var(--radius)', padding: '20px', marginBottom: '16px', background: '#f8fafc' }}>
            <h3 style={{ marginBottom: '14px', fontSize: '15px' }}>Add New API Key</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Select Provider</label>
                <select value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })}>
                  <optgroup label="Free (No credit card needed)">
                    <option value="groq">Groq - Recommended (Llama 3.3 70B)</option>
                    <option value="cerebras">Cerebras (Llama 3.3 70B, fastest)</option>
                    <option value="openrouter">OpenRouter (multiple free models)</option>
                    <option value="gemini">Google Gemini (Gemini 2.0 Flash)</option>
                    <option value="cohere">Cohere (Command R+)</option>
                    <option value="mistral">Mistral (Mistral Small)</option>
                  </optgroup>
                  <optgroup label="Paid (credit card required)">
                    <option value="openai">OpenAI (GPT-4o-mini, ~$0.01/resume)</option>
                    <option value="anthropic">Anthropic (Claude Sonnet, ~$0.01/resume)</option>
                  </optgroup>
                </select>
              </div>
              <div className="form-group">
                <label>Key Name (optional)</label>
                <input value={form.keyName} onChange={(e) => setForm({ ...form, keyName: e.target.value })} placeholder={`My ${selectedProvider?.name || ''} Key`} />
              </div>
            </div>
            <div className="form-group">
              <label>
                API Key
                <a href={selectedProvider?.url} target="_blank" rel="noopener" style={{ fontSize: '12px', marginLeft: '8px', color: 'var(--primary)' }}>
                  Don't have one? Click here to get it free <FiExternalLink style={{ fontSize: '10px' }} />
                </a>
              </label>
              <input value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                placeholder={selectedProvider?.placeholder || 'Paste your API key here'} type="password" required
                style={{ fontFamily: 'monospace' }} />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Adding...' : 'Save & Activate'}</button>
              <button className="btn btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        )}

        {/* Keys Table */}
        {keys.length > 0 && (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Name</th><th>Key</th><th>Provider</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {keys.map((k) => {
                  const pInfo = PROVIDERS.find(p => p.id === k.provider);
                  return (
                    <tr key={k.id}>
                      <td><strong>{k.key_name}</strong></td>
                      <td style={{ fontFamily: 'monospace', color: 'var(--text-light)', fontSize: '13px' }}>{k.masked_key}</td>
                      <td>
                        <span style={{
                          background: pInfo?.type === 'Free' ? '#dcfce7' : pInfo?.type === 'Paid' ? '#fef3c7' : '#dbeafe',
                          color: pInfo?.type === 'Free' ? '#166534' : pInfo?.type === 'Paid' ? '#92400e' : '#1e40af',
                          padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 600
                        }}>{(pInfo?.name || k.provider || '').toUpperCase()}</span>
                      </td>
                      <td>
                        {k.is_active ? (
                          <span style={{ color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}><FiCheck /> Active</span>
                        ) : (
                          <span style={{ color: 'var(--text-light)' }}>Inactive</span>
                        )}
                      </td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        {!k.is_active && (
                          <button className="btn btn-secondary" onClick={() => handleActivate(k.id)} style={{ padding: '4px 10px', fontSize: '11px' }}>Use This</button>
                        )}
                        <button className="btn btn-danger" onClick={() => handleDelete(k.id)} style={{ padding: '4px 10px', fontSize: '11px' }}><FiTrash2 /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
