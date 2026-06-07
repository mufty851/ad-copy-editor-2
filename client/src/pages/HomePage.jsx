import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatLocalTime } from '../utils/formatTime';

const ROW_COLORS = [
  { label: 'Indigo',  value: '#6366f1' },
  { label: 'Sky',     value: '#0ea5e9' },
  { label: 'Green',   value: '#10b981' },
  { label: 'Amber',   value: '#f59e0b' },
  { label: 'Red',     value: '#ef4444' },
  { label: 'Pink',    value: '#ec4899' },
  { label: 'Purple',  value: '#8b5cf6' },
  { label: 'Slate',   value: '#64748b' },
];

const CAMPAIGN_LABELS = {
  GOOGLE_CONNECT_SEARCH: 'Search',
  GOOGLE_CONNECT_PERFORMANCE_MAX: 'PMax',
  GOOGLE_CONNECT_DISPLAY: 'Display',
  META_SINGLE_IMAGE: 'Meta · Single',
  META_CAROUSEL: 'Meta · Carousel',
  META_STORY: 'Meta · Story',
};

const selectCls =
  'text-sm border border-gray-200 rounded-lg px-3 pr-8 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-300 cursor-pointer';

function TagBadge({ tag }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap bg-gray-100 text-gray-500 border border-gray-200">
      {tag.name}
    </span>
  );
}

/* Inline editable name cell */
function InlineName({ taskId, initial, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initial || '');
  const inputRef = useRef(null);

  useEffect(() => { if (editing && inputRef.current) inputRef.current.select(); }, [editing]);

  async function save() {
    setEditing(false);
    const trimmed = value.trim();
    if (trimmed === (initial || '')) return;
    await fetch(`/api/history/${taskId}/name`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed || null }),
    });
    onSaved(trimmed || null);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="w-full text-sm font-medium text-gray-900 border border-brand-300 rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-brand-400"
        value={value}
        onChange={e => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setValue(initial || ''); setEditing(false); } }}
        onClick={e => e.stopPropagation()}
      />
    );
  }

  return (
    <span
      className="font-medium text-gray-900 group-hover:text-brand-700 cursor-text"
      title="Click to rename"
      onClick={e => { e.stopPropagation(); setEditing(true); }}
    >
      {value || <span className="text-gray-400 italic">Untitled</span>}
    </span>
  );
}

/* Row color dot + picker */
function ColorPicker({ taskId, initial, onSaved }) {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(initial || null);
  const ref = useRef(null);

  useEffect(() => {
    function outside(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener('mousedown', outside);
    return () => document.removeEventListener('mousedown', outside);
  }, []);

  async function pick(val) {
    setColor(val);
    setOpen(false);
    await fetch(`/api/history/${taskId}/color`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ color: val }),
    });
    onSaved(val);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={e => { e.stopPropagation(); setOpen(o => !o); }}
        className="w-4 h-4 rounded-full border border-gray-200 flex-shrink-0 transition-transform hover:scale-125"
        style={{ backgroundColor: color || '#e5e7eb' }}
        title="Set row color"
      />
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-lg p-2 flex flex-col gap-1.5 min-w-[110px]"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex flex-wrap gap-1.5">
            {ROW_COLORS.map(c => (
              <button
                key={c.value}
                type="button"
                onClick={() => pick(c.value)}
                className={`w-5 h-5 rounded-full border-2 transition-all hover:scale-110 ${color === c.value ? 'border-gray-700' : 'border-transparent'}`}
                style={{ backgroundColor: c.value }}
                title={c.label}
              />
            ))}
          </div>
          {color && (
            <button
              type="button"
              onClick={() => pick(null)}
              className="text-xs text-gray-400 hover:text-gray-600 text-left transition-colors"
            >
              × Remove color
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  const [allTags, setAllTags] = useState([]);
  const [sortKey, setSortKey] = useState('date');
  const [sortAsc, setSortAsc] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/history')
      .then(r => r.json())
      .then(data => { setTasks(data); setLoading(false); })
      .catch(() => setLoading(false));
    fetch('/api/tags')
      .then(r => r.json())
      .then(data => setAllTags(Array.isArray(data) ? data : []));
  }, []);

  useEffect(() => {
    let filtered = [...tasks];
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());

    if (dateFilter === 'today') filtered = filtered.filter(t => new Date(t.created_at) >= today);
    else if (dateFilter === 'week') filtered = filtered.filter(t => new Date(t.created_at) >= weekAgo);
    else if (dateFilter === 'month') filtered = filtered.filter(t => new Date(t.created_at) >= monthAgo);
    else if (dateFilter === 'custom') {
      if (customFrom) filtered = filtered.filter(t => new Date(t.created_at) >= new Date(customFrom));
      if (customTo) {
        const end = new Date(customTo);
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter(t => new Date(t.created_at) <= end);
      }
    }
    if (typeFilter !== 'all') filtered = filtered.filter(t => t.workflow_type === typeFilter);
    if (campaignFilter !== 'all') filtered = filtered.filter(t => t.campaign_type === campaignFilter);
    if (tagFilter) {
      const id = parseInt(tagFilter);
      filtered = filtered.filter(t => t.tags && t.tags.some(tag => tag.id === id));
    }

    filtered.sort((a, b) => {
      if (sortKey === 'color') {
        const ac = a.color || 'zzz';
        const bc = b.color || 'zzz';
        if (ac < bc) return sortAsc ? -1 : 1;
        if (ac > bc) return sortAsc ? 1 : -1;
        return 0;
      }
      let av, bv;
      if (sortKey === 'date') { av = new Date(a.created_at); bv = new Date(b.created_at); }
      else if (sortKey === 'name') { av = (a.segment_name || '').toLowerCase(); bv = (b.segment_name || '').toLowerCase(); }
      else if (sortKey === 'sets') { av = a.num_variants || 0; bv = b.num_variants || 0; }
      if (av < bv) return sortAsc ? -1 : 1;
      if (av > bv) return sortAsc ? 1 : -1;
      return 0;
    });

    setFilteredTasks(filtered);
  }, [tasks, dateFilter, customFrom, customTo, typeFilter, campaignFilter, tagFilter, sortKey, sortAsc]);

  function toggleSort(key) {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortIcon({ col }) {
    if (sortKey !== col) return <span className="text-gray-300 ml-0.5 text-xs">↕</span>;
    return <span className="text-brand-500 ml-0.5 text-xs">{sortAsc ? '↑' : '↓'}</span>;
  }

  function updateTask(id, patch) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...patch } : t));
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm('Delete this entry?')) return;
    await fetch(`/api/history/${id}`, { method: 'DELETE' });
    setTasks(t => t.filter(x => x.id !== id));
  }

  const isFiltered = dateFilter !== 'all' || typeFilter !== 'all' || campaignFilter !== 'all' || tagFilter !== '';

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400">Loading…</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Copy Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your saved ad copy</p>
        </div>
      </div>

      {/* Filter bar */}
      {tasks.length > 0 && (
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <select value={dateFilter} onChange={e => { setDateFilter(e.target.value); setCustomFrom(''); setCustomTo(''); }} className={selectCls}>
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Range…</option>
          </select>

          {dateFilter === 'custom' && (
            <>
              <input
                type="date"
                value={customFrom}
                onChange={e => setCustomFrom(e.target.value)}
                className={selectCls}
                title="From"
              />
              <span className="text-xs text-gray-400">–</span>
              <input
                type="date"
                value={customTo}
                onChange={e => setCustomTo(e.target.value)}
                className={selectCls}
                title="To"
              />
            </>
          )}

          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={selectCls}>
            <option value="all">All Types</option>
            <option value="matchcraft">Matchcraft</option>
            <option value="manual">Manual</option>
          </select>

          <select value={campaignFilter} onChange={e => setCampaignFilter(e.target.value)} className={selectCls}>
            <option value="all">All Campaigns</option>
            <optgroup label="Google Ads">
              <option value="GOOGLE_CONNECT_SEARCH">Search</option>
              <option value="GOOGLE_CONNECT_PERFORMANCE_MAX">Performance Max</option>
              <option value="GOOGLE_CONNECT_DISPLAY">Display</option>
            </optgroup>
            <optgroup label="Meta Ads">
              <option value="META_SINGLE_IMAGE">Single Image / Video</option>
              <option value="META_CAROUSEL">Carousel</option>
              <option value="META_STORY">Story &amp; Reels</option>
            </optgroup>
          </select>

          {allTags.length > 0 && (
            <select value={tagFilter} onChange={e => setTagFilter(e.target.value)} className={selectCls}>
              <option value="">All Tags</option>
              {allTags.map(tag => (
                <option key={tag.id} value={tag.id}>{tag.name}</option>
              ))}
            </select>
          )}
          {isFiltered && (
            <button
              onClick={() => { setDateFilter('all'); setCustomFrom(''); setCustomTo(''); setTypeFilter('all'); setCampaignFilter('all'); setTagFilter(''); }}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              × Clear
            </button>
          )}
          <span className="text-xs text-gray-400 ml-auto">
            {filteredTasks.length} {filteredTasks.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
      )}

      {/* Empty states */}
      {tasks.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="flex justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-brand-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Your Copy Library is empty</h2>
          <p className="text-sm text-gray-500 mb-6">Generate your first ad copy to start building your library.</p>
          <Link to="/new" className="btn-primary">Create Your First Entry</Link>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-500 text-sm">No entries match the selected filters.</p>
        </div>
      ) : (

        /* ── Table ─────────────────────────────────────────────── */
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-brand-100 bg-brand-50 text-left">
                {/* Color sort column */}
                <th
                  className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-8 cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => toggleSort('color')}
                  title="Sort by color"
                >
                  <SortIcon col="color" />
                </th>
                <th
                  className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => toggleSort('name')}
                >
                  Name <SortIcon col="name" />
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Tags
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">
                  Notes
                </th>
                <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">
                  Campaign
                </th>
                <th
                  className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none hidden sm:table-cell"
                  onClick={() => toggleSort('date')}
                >
                  Date <SortIcon col="date" />
                </th>
                <th
                  className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none text-center"
                  onClick={() => toggleSort('sets')}
                >
                  Sets <SortIcon col="sets" />
                </th>
                <th className="px-3 py-2.5 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-100">
              {filteredTasks.map(task => (
                <tr
                  key={task.id}
                  onClick={() => navigate(`/output/${task.id}`)}
                  className="cursor-pointer hover:bg-brand-50 transition-colors group"
                  style={task.color ? { borderLeft: `3px solid ${task.color}` } : { borderLeft: '3px solid transparent' }}
                >
                  {/* Color picker */}
                  <td className="px-3 py-3">
                    <ColorPicker
                      taskId={task.id}
                      initial={task.color}
                      onSaved={val => updateTask(task.id, { color: val })}
                    />
                  </td>

                  {/* Name (inline edit) */}
                  <td className="px-3 py-3 max-w-[180px]">
                    <InlineName
                      taskId={task.id}
                      initial={task.segment_name || task.order_id || ''}
                      onSaved={name => updateTask(task.id, { segment_name: name })}
                    />
                    <p className="text-xs text-gray-400 mt-0.5">
                      {task.campaign_type?.startsWith('META_')
                        ? 'Meta'
                        : task.workflow_type === 'matchcraft' ? 'Matchcraft' : 'Manual'}
                    </p>
                  </td>

                  {/* Tags */}
                  <td className="px-3 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {task.tags && task.tags.length > 0
                        ? task.tags.map(tag => <TagBadge key={tag.id} tag={tag} />)
                        : <span className="text-gray-300 text-xs">—</span>
                      }
                    </div>
                  </td>

                  {/* Notes */}
                  <td className="px-3 py-3 hidden lg:table-cell max-w-[200px]">
                    {task.notes
                      ? <span className="text-xs text-gray-500 italic line-clamp-2">{task.notes}</span>
                      : <span className="text-gray-300 text-xs">—</span>
                    }
                  </td>

                  {/* Campaign type */}
                  <td className="px-3 py-3 hidden md:table-cell">
                    <span className="text-xs text-gray-500">
                      {CAMPAIGN_LABELS[task.campaign_type] || '—'}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="px-3 py-3 text-xs text-gray-400 whitespace-nowrap hidden sm:table-cell">
                    {formatLocalTime(task.created_at)}
                  </td>

                  {/* Sets */}
                  <td className="px-3 py-3 text-center">
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                      {task.num_variants}
                    </span>
                  </td>

                  {/* Delete */}
                  <td className="px-3 py-3 text-right">
                    <button
                      onClick={e => handleDelete(e, task.id)}
                      className="text-gray-200 hover:text-red-400 transition-colors text-lg leading-none opacity-0 group-hover:opacity-100"
                      title="Delete"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
