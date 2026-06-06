import { useState, useEffect } from 'react';

const PRESET_COLORS = [
  '#6366f1', '#0ea5e9', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#8b5cf6', '#64748b',
];

export default function TagPicker({ taskId, onChange }) {
  const [allTags, setAllTags] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
    if (taskId) fetchSelected();
  }, [taskId]);

  async function fetchAll() {
    const data = await fetch('/api/tags').then(r => r.json());
    setAllTags(Array.isArray(data) ? data : []);
  }

  async function fetchSelected() {
    const data = await fetch(`/api/tags/task/${taskId}`).then(r => r.json());
    const ids = Array.isArray(data) ? data.map(t => t.id) : [];
    setSelectedIds(ids);
    if (onChange) onChange(ids);
  }

  async function toggleTag(tagId) {
    const next = selectedIds.includes(tagId)
      ? selectedIds.filter(id => id !== tagId)
      : [...selectedIds, tagId];
    setSelectedIds(next);
    if (taskId) {
      await fetch(`/api/tags/task/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tagIds: next }),
      });
    }
    if (onChange) onChange(next);
  }

  async function createTag() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), color: newColor }),
      });
      const tag = await res.json();
      if (!res.ok) { alert(tag.error); return; }
      setAllTags(prev => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName('');
      setCreating(false);
      await toggleTag(tag.id);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {allTags.map(tag => {
          const selected = selectedIds.includes(tag.id);
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
                selected ? 'text-white border-transparent shadow-sm' : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
              style={selected ? { backgroundColor: tag.color, borderColor: tag.color } : {}}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: selected ? 'rgba(255,255,255,0.6)' : tag.color }}
              />
              {tag.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setCreating(c => !c)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-gray-500 border border-dashed border-gray-300 hover:border-brand-400 hover:text-brand-600 transition-colors"
        >
          + New Tag
        </button>
      </div>

      {creating && (
        <div className="flex items-center gap-2 mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <input
            autoFocus
            className="input text-sm flex-1"
            placeholder="Tag name (e.g. Gray TV, Client ABC)"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && createTag()}
          />
          <div className="flex gap-1">
            {PRESET_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setNewColor(c)}
                className={`w-5 h-5 rounded-full border-2 transition-all ${newColor === c ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={createTag}
            disabled={saving || !newName.trim()}
            className="btn-primary text-xs px-3 py-1.5 disabled:opacity-50"
          >
            {saving ? '…' : 'Add'}
          </button>
          <button
            type="button"
            onClick={() => { setCreating(false); setNewName(''); }}
            className="text-gray-400 hover:text-gray-600 text-lg leading-none"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
