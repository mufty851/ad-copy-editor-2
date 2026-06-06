import { useState, useEffect, useRef } from 'react';

export default function TagPicker({ taskId, onChange }) {
  const [allTags, setAllTags] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const dropdownRef = useRef(null);
  const newNameRef = useRef(null);

  useEffect(() => {
    fetchAll();
    if (taskId) fetchSelected();
  }, [taskId]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
        setCreating(false);
        setNewName('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (creating && newNameRef.current) newNameRef.current.focus();
  }, [creating]);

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

  async function saveIds(nextIds) {
    setSelectedIds(nextIds);
    if (taskId) {
      await fetch(`/api/tags/task/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tagIds: nextIds }),
      });
    }
    if (onChange) onChange(nextIds);
  }

  async function addTag(tagId) {
    if (selectedIds.includes(tagId)) return;
    await saveIds([...selectedIds, tagId]);
    setDropdownOpen(false);
  }

  async function removeTag(tagId) {
    await saveIds(selectedIds.filter(id => id !== tagId));
  }

  async function createTag() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), color: '#6366f1' }),
      });
      const tag = await res.json();
      if (!res.ok) { alert(tag.error); return; }
      const updated = [...allTags, tag].sort((a, b) => a.name.localeCompare(b.name));
      setAllTags(updated);
      setNewName('');
      setCreating(false);
      setDropdownOpen(false);
      await saveIds([...selectedIds, tag.id]);
    } finally {
      setSaving(false);
    }
  }

  const selectedTags = allTags.filter(t => selectedIds.includes(t.id));
  const availableTags = allTags.filter(t => !selectedIds.includes(t.id));

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {/* Applied tags as neutral pills with × */}
      {selectedTags.map(tag => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200"
        >
          {tag.name}
          <button
            type="button"
            onClick={() => removeTag(tag.id)}
            className="opacity-50 hover:opacity-100 transition-opacity leading-none font-bold"
            title={`Remove ${tag.name}`}
          >
            ×
          </button>
        </span>
      ))}

      {/* Add tag dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => { setDropdownOpen(o => !o); setCreating(false); setNewName(''); }}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium text-gray-400 border border-dashed border-gray-300 hover:border-brand-400 hover:text-brand-600 transition-colors"
        >
          + Add tag
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-lg min-w-[180px] py-1 text-sm">
            {availableTags.length > 0 ? (
              availableTags.map(tag => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => addTag(tag.id)}
                  className="w-full text-left px-3 py-1.5 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                >
                  <span className="text-gray-700">{tag.name}</span>
                </button>
              ))
            ) : (
              !creating && (
                <p className="px-3 py-2 text-xs text-gray-400">No more tags available</p>
              )
            )}

            <div className="border-t border-gray-100 mt-1 pt-1">
              {!creating ? (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-brand-600 flex items-center gap-1.5 transition-colors"
                >
                  <span className="font-medium">+</span> New tag
                </button>
              ) : (
                <div className="px-3 py-2 space-y-2">
                  <input
                    ref={newNameRef}
                    className="input text-xs py-1"
                    placeholder="Tag name"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') createTag();
                      if (e.key === 'Escape') { setCreating(false); setNewName(''); }
                    }}
                  />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={createTag}
                      disabled={saving || !newName.trim()}
                      className="btn-primary text-xs px-2 py-1 disabled:opacity-50 flex-1"
                    >
                      {saving ? '…' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setCreating(false); setNewName(''); }}
                      className="btn-secondary text-xs px-2 py-1"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
