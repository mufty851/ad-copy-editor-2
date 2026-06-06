import { useState, useEffect } from 'react';
import GeminiConfig from '../components/settings/GeminiConfig';
import PolicyExclusions from '../components/settings/PolicyExclusions';

function DataTransferTab() {
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [clearStatus, setClearStatus] = useState(null);

  function handleExport() {
    window.location.href = '/api/data/export';
  }

  async function handleClearAll() {
    if (!confirm('Delete ALL entries from your Copy Library? This cannot be undone.')) return;
    if (!confirm('Are you sure? Every saved ad copy will be permanently deleted.')) return;
    try {
      const res = await fetch('/api/history/clear-all', { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to clear library');
      setClearStatus({ type: 'success', msg: 'Copy Library cleared. All entries have been deleted.' });
    } catch (e) {
      setClearStatus({ type: 'error', msg: e.message });
    }
  }

  async function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    setImporting(true);
    setImportStatus(null);
    try {
      const text = await file.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('Invalid file — must be a JSON export from this app.'); }
      if (!data.version || !Array.isArray(data.tasks)) throw new Error('Unrecognised format. Please use an export file from this app.');
      const res = await fetch('/api/data/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Import failed');
      setImportStatus({ type: 'success', msg: `Imported successfully. ${data.tasks.length} entries merged.` });
    } catch (err) {
      setImportStatus({ type: 'error', msg: err.message });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Library Management</h2>
        <p className="text-sm text-gray-500">Manage, back up, and transfer your Copy Library.</p>
      </div>

      {importStatus && (
        <div className={`p-3 rounded-lg text-sm border ${importStatus.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
          {importStatus.msg}
        </div>
      )}

      {clearStatus && (
        <div className={`p-3 rounded-lg text-sm border ${clearStatus.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
          {clearStatus.msg}
        </div>
      )}

      <div className="card p-5 space-y-3">
        <h3 className="font-semibold text-gray-900">Export</h3>
        <p className="text-sm text-gray-500">
          Downloads all your ad copy, tags, and policy exclusions as a single JSON file.
          Use it to back up your library or move it to another machine.
        </p>
        <button onClick={handleExport} className="btn-primary">
          Download Export File
        </button>
      </div>

      <div className="card p-5 space-y-3">
        <h3 className="font-semibold text-gray-900">Import</h3>
        <p className="text-sm text-gray-500">
          Upload an export file to merge its contents into this device's library.
          Existing entries are kept — duplicates are skipped automatically.
        </p>
        <label className={`btn-secondary cursor-pointer inline-flex items-center gap-2 ${importing ? 'opacity-50 pointer-events-none' : ''}`}>
          {importing ? 'Importing…' : 'Choose Export File'}
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImport}
            disabled={importing}
          />
        </label>
      </div>

      <div className="card p-5 space-y-3 border-red-100">
        <h3 className="font-semibold text-gray-900">Clear Library</h3>
        <p className="text-sm text-gray-500">
          Permanently delete all entries from your Copy Library. This cannot be undone.
          Export a backup first if you want to keep your data.
        </p>
        <button onClick={handleClearAll} className="btn-danger">
          Delete All Entries
        </button>
      </div>
    </div>
  );
}

function CredentialForm({ credential, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(credential || {
    name: '',
    description: '',
    roar_client_id: '',
    roar_username: '',
    roar_password: '',
    roar_environment: 'production',
    roar_custom_endpoint: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 bg-gray-50 border-blue-200">
      <h3 className="text-lg font-semibold mb-4">{credential ? 'Edit Credential' : 'Add New Credential'}</h3>
      <div className="space-y-4">
        <div>
          <label className="label">Credential Name *</label>
          <input
            className="input"
            value={form.name}
            onChange={e => set('name', e.target.value)}
            placeholder="e.g., Vendasta-Production, Gray-TV-Sandbox"
            required
          />
          <p className="text-xs text-gray-500 mt-1">Give this credential a unique, descriptive name</p>
        </div>

        <div>
          <label className="label">Description</label>
          <input
            className="input"
            value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="e.g., Main account for Vendasta team"
          />
        </div>

        <div className="border-t border-gray-200 pt-4">
          <p className="text-sm font-semibold text-gray-700 mb-3">Matchcraft API Credentials</p>
          <div className="space-y-4">
            <div>
              <label className="label">Client ID</label>
              <input className="input" value={form.roar_client_id} onChange={e => set('roar_client_id', e.target.value)} placeholder="e.g. 1354" />
            </div>
            <div>
              <label className="label">Username (email)</label>
              <input className="input" type="email" value={form.roar_username} onChange={e => set('roar_username', e.target.value)} placeholder="you@company.com" />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                type="password"
                value={form.roar_password}
                onChange={e => set('roar_password', e.target.value)}
                placeholder={credential ? 'Leave blank to keep existing' : 'Your Matchcraft password'}
              />
            </div>
            <div>
              <label className="label">Environment</label>
              <div className="flex gap-3">
                {['production', 'sandbox'].map(env => (
                  <label key={env} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="env"
                      value={env}
                      checked={form.roar_environment === env}
                      onChange={() => set('roar_environment', env)}
                      className="accent-brand-600"
                    />
                    <span className="text-sm capitalize">{env}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Custom API Endpoint <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                className="input font-mono text-sm"
                value={form.roar_custom_endpoint}
                onChange={e => set('roar_custom_endpoint', e.target.value)}
                placeholder="e.g. your-instance.advertiserreports.com"
              />
            </div>
          </div>
        </div>


        <div className="flex gap-2 pt-4">
          <button type="submit" className="btn-primary flex-1" disabled={submitting || !form.name}>
            {submitting ? 'Saving…' : credential ? 'Update Credential' : 'Add Credential'}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('gemini');
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    loadCredentials();
  }, []);

  function loadCredentials() {
    setLoading(true);
    setStatus(null);
    fetch('/api/credentials')
      .then(async r => {
        if (!r.ok) throw new Error(`Server error: ${r.status}`);
        try {
          return await r.json();
        } catch (e) {
          throw new Error('Invalid server response');
        }
      })
      .then(data => {
        setCredentials(Array.isArray(data) ? data : []);
      })
      .catch(e => {
        console.error('Load credentials error:', e);
        setStatus({ type: 'error', msg: `Failed to load credentials: ${e.message}` });
      })
      .finally(() => setLoading(false));
  }

  async function handleSaveCredential(form) {
    setSubmitting(true);
    setStatus(null);
    try {
      const url = editingId ? `/api/credentials/${editingId}` : '/api/credentials';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      let data;
      try {
        data = await res.json();
      } catch (parseErr) {
        throw new Error(`Server error (invalid response). Status: ${res.status}`);
      }

      if (!res.ok) {
        throw new Error(data.error || `Server error: ${res.status}`);
      }

      setStatus({ type: 'success', msg: editingId ? 'Credential updated.' : 'Credential added.' });
      setShowForm(false);
      setEditingId(null);
      loadCredentials();
    } catch (e) {
      console.error('Credential save error:', e);
      setStatus({ type: 'error', msg: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this credential? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/credentials/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      setStatus({ type: 'success', msg: 'Credential deleted.' });
      loadCredentials();
    } catch (e) {
      setStatus({ type: 'error', msg: e.message });
    }
  }

  async function handleSetDefault(id) {
    try {
      const res = await fetch(`/api/credentials/${id}/set-default`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to set default');
      setStatus({ type: 'success', msg: 'Default credential updated.' });
      loadCredentials();
    } catch (e) {
      setStatus({ type: 'error', msg: e.message });
    }
  }

  const editingCred = editingId ? credentials.find(c => c.id === editingId) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
      </div>

      {status && (
        <div className={`mb-6 p-3 rounded-lg text-sm ${status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {status.msg}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-gray-200">
        <div className="flex gap-4">
          {[
            { id: 'gemini', label: 'Gemini Config' },
            { id: 'exclusions', label: 'Policy Exclusions' },
            { id: 'credentials', label: 'API Credentials' },
            { id: 'data', label: 'Library Management' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-brand-500 text-brand-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'gemini' && (
        <div className="mb-8">
          <GeminiConfig />
        </div>
      )}

      {activeTab === 'exclusions' && (
        <div className="mb-8">
          <PolicyExclusions />
        </div>
      )}

      {activeTab === 'data' && (
        <DataTransferTab />
      )}

      {activeTab === 'credentials' && (
        <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">API Credentials</h2>
          {!showForm && !editingId && (
            <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
              + Add New Credential
            </button>
          )}
        </div>

        {showForm || editingId ? (
          <CredentialForm
            credential={editingCred}
            onSubmit={handleSaveCredential}
            onCancel={() => { setShowForm(false); setEditingId(null); }}
            submitting={submitting}
          />
        ) : loading ? (
          <div className="text-center py-8 text-gray-400">Loading credentials…</div>
        ) : credentials.length === 0 ? (
          <div className="card p-6 text-center text-gray-500">
            <p className="mb-4">No credentials saved yet. Add one to get started.</p>
            <button onClick={() => setShowForm(true)} className="btn-primary">
              Add Your First Credential
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {credentials.map(cred => (
              <div key={cred.id} className={`card p-5 border-2 ${cred.is_default ? 'border-brand-300 bg-brand-50' : 'border-gray-200'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{cred.name}</h3>
                      {cred.is_default && <span className="text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">Default</span>}
                    </div>
                    {cred.description && <p className="text-sm text-gray-600 mb-2">{cred.description}</p>}
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Client:</span> {cred.roar_client_id || '–'} ·
                      <span className="font-medium ml-2">Environment:</span> {cred.roar_environment}
                    </p>
                    {cred.updated_at && (
                      <p className="text-xs text-gray-400 mt-1">
                        Updated: {new Date(cred.updated_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button onClick={() => setEditingId(cred.id)} className="btn-secondary text-xs">
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cred.id)}
                      disabled={cred.is_default}
                      className="btn-secondary text-xs disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Delete
                    </button>
                    {!cred.is_default && (
                      <button
                        onClick={() => handleSetDefault(cred.id)}
                        className="btn-secondary text-xs"
                      >
                        Set Default
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
