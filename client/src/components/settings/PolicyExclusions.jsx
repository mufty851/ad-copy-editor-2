import { useState, useEffect } from 'react';

export default function PolicyExclusions() {
  const [exclusions, setExclusions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    rule: '',
    message: '',
    exclusionText: '',
    reason: ''
  });
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadExclusions();
  }, []);

  function loadExclusions() {
    setLoading(true);
    fetch('/api/policy-exclusions')
      .then(r => r.json())
      .then(data => {
        setExclusions(Array.isArray(data) ? data : []);
        setStatus(null);
      })
      .catch(e => {
        console.error('Load exclusions error:', e);
        setStatus({ type: 'error', msg: `Failed to load exclusions: ${e.message}` });
      })
      .finally(() => setLoading(false));
  }

  function handleFormChange(e) {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  }

  async function handleAddExclusion(e) {
    e.preventDefault();

    if (!form.rule.trim() || !form.exclusionText.trim()) {
      setStatus({ type: 'error', msg: 'Rule and Exclusion Text are required.' });
      return;
    }

    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/policy-exclusions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add exclusion');

      setStatus({ type: 'success', msg: 'Exclusion added successfully.' });
      setForm({ rule: '', message: '', exclusionText: '', reason: '' });
      setShowForm(false);
      loadExclusions();
    } catch (e) {
      console.error('Add exclusion error:', e);
      setStatus({ type: 'error', msg: e.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteExclusion(id) {
    if (!confirm('Delete this exclusion? This cannot be undone.')) return;

    try {
      const res = await fetch(`/api/policy-exclusions/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete');
      setStatus({ type: 'success', msg: 'Exclusion deleted.' });
      loadExclusions();
    } catch (e) {
      console.error('Delete exclusion error:', e);
      setStatus({ type: 'error', msg: e.message });
    }
  }

  function handleExportCSV() {
    if (exclusions.length === 0) {
      setStatus({ type: 'error', msg: 'No exclusions to export.' });
      return;
    }

    const headers = ['Rule', 'Exclusion Text', 'Message', 'Reason', 'Created At'];
    const rows = exclusions.map(ex => [
      `"${(ex.rule || '').replace(/"/g, '""')}"`,
      `"${(ex.exclusion_text || '').replace(/"/g, '""')}"`,
      `"${(ex.message || '').replace(/"/g, '""')}"`,
      `"${(ex.reason || '').replace(/"/g, '""')}"`,
      ex.created_at || ''
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `policy-exclusions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setStatus({ type: 'success', msg: 'Exclusions exported successfully.' });
    setTimeout(() => setStatus(null), 3000);
  }

  function handleImportCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result;
        const lines = text.split('\n').filter(l => l.trim());
        if (lines.length < 2) throw new Error('CSV file must have headers and data rows');

        const rows = lines.slice(1).map(line => {
          // Simple CSV parsing (handles quoted fields)
          const matches = line.match(/("(?:\\.|[^"]*)*"|[^,]*)/g) || [];
          return matches.map(m => m.replace(/^"|"$/g, '').replace(/""/g, '"'));
        });

        let successCount = 0;
        let errorCount = 0;

        for (const row of rows) {
          if (row.length < 2 || !row[0]?.trim() || !row[1]?.trim()) continue;

          try {
            const res = await fetch('/api/policy-exclusions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                rule: row[0].trim(),
                exclusionText: row[1].trim(),
                message: row[2]?.trim() || '',
                reason: row[3]?.trim() || ''
              })
            });

            if (res.ok) successCount++;
            else errorCount++;
          } catch {
            errorCount++;
          }
        }

        setStatus({
          type: 'success',
          msg: `Import complete: ${successCount} added${errorCount > 0 ? `, ${errorCount} failed` : ''}`
        });
        loadExclusions();
        e.target.value = '';
      } catch (err) {
        setStatus({ type: 'error', msg: `Import error: ${err.message}` });
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Policy Exclusions</h3>
          <p className="text-sm text-gray-600 mt-1">
            Mark false positives to prevent Gemini from re-flagging them
          </p>
        </div>
        <div className="flex gap-2">
          {exclusions.length > 0 && (
            <button onClick={handleExportCSV} className="btn-secondary text-sm">
              ⬇ Export CSV
            </button>
          )}
          <label className="btn-secondary text-sm cursor-pointer">
            ⬆ Import CSV
            <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" />
          </label>
          {!showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary text-sm">
              + Add Exclusion
            </button>
          )}
        </div>
      </div>

      {status && (
        <div className={`p-3 rounded-lg text-sm ${status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {status.msg}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAddExclusion} className="card p-5 bg-blue-50 border-blue-200 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Rule *</label>
              <input
                type="text"
                name="rule"
                className="input"
                value={form.rule}
                onChange={handleFormChange}
                placeholder="e.g., Excessive Capitalization"
                required
              />
            </div>
            <div>
              <label className="label">Exclusion Text *</label>
              <input
                type="text"
                name="exclusionText"
                className="input"
                value={form.exclusionText}
                onChange={handleFormChange}
                placeholder="e.g., Google Search"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Message (optional)</label>
            <input
              type="text"
              name="message"
              className="input"
              value={form.message}
              onChange={handleFormChange}
              placeholder="e.g., Legitimate brand name"
            />
          </div>

          <div>
            <label className="label">Reason (optional)</label>
            <textarea
              name="reason"
              className="input"
              value={form.reason}
              onChange={handleFormChange}
              placeholder="e.g., This is our actual product name, not a misleading claim"
              rows="2"
            />
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn-primary text-sm flex-1" disabled={submitting || !form.rule.trim() || !form.exclusionText.trim()}>
              {submitting ? 'Adding…' : 'Add Exclusion'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm flex-1">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-400">Loading exclusions…</div>
      ) : exclusions.length === 0 ? (
        <div className="card p-6 text-center text-gray-500">
          <p>No exclusions yet. Add one to mark false positives.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Rule</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Exclusion Text</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Message</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Reason</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Added</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody>
                {exclusions.map((ex, idx) => (
                  <tr key={ex.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-3 text-gray-900">{ex.rule}</td>
                    <td className="px-4 py-3 text-gray-700 font-mono text-xs bg-gray-100 rounded py-1 px-2 w-fit">{ex.exclusion_text}</td>
                    <td className="px-4 py-3 text-gray-600">{ex.message || '—'}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate" title={ex.reason || ''}>{ex.reason || '—'}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(ex.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDeleteExclusion(ex.id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-600">
            {exclusions.length} exclusion{exclusions.length !== 1 ? 's' : ''} total
          </div>
        </div>
      )}
    </div>
  );
}
