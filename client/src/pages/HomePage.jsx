import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatLocalTime } from '../utils/formatTime';

function TagBadge({ tag }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white whitespace-nowrap"
      style={{ backgroundColor: tag.color }}
    >
      {tag.name}
    </span>
  );
}

const selectCls =
  'text-sm border border-gray-200 rounded-lg px-3 pr-8 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-300 cursor-pointer';

const CAMPAIGN_LABELS = {
  GOOGLE_CONNECT_SEARCH: 'Search',
  GOOGLE_CONNECT_PERFORMANCE_MAX: 'PMax',
  GOOGLE_CONNECT_DISPLAY: 'Display',
};

export default function HomePage() {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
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

    if (typeFilter !== 'all') filtered = filtered.filter(t => t.workflow_type === typeFilter);

    if (tagFilter) {
      const id = parseInt(tagFilter);
      filtered = filtered.filter(t => t.tags && t.tags.some(tag => tag.id === id));
    }

    filtered.sort((a, b) => {
      let av, bv;
      if (sortKey === 'date') { av = new Date(a.created_at); bv = new Date(b.created_at); }
      else if (sortKey === 'name') { av = (a.segment_name || '').toLowerCase(); bv = (b.segment_name || '').toLowerCase(); }
      else if (sortKey === 'sets') { av = a.num_variants || 0; bv = b.num_variants || 0; }
      if (av < bv) return sortAsc ? -1 : 1;
      if (av > bv) return sortAsc ? 1 : -1;
      return 0;
    });

    setFilteredTasks(filtered);
  }, [tasks, dateFilter, typeFilter, tagFilter, sortKey, sortAsc]);

  function toggleSort(key) {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortIcon({ col }) {
    if (sortKey !== col) return <span className="text-gray-300 ml-1">↕</span>;
    return <span className="text-brand-500 ml-1">{sortAsc ? '↑' : '↓'}</span>;
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm('Delete this entry?')) return;
    await fetch(`/api/history/${id}`, { method: 'DELETE' });
    setTasks(t => t.filter(x => x.id !== id));
  }

  async function handleClearAll() {
    if (!confirm('Delete ALL entries? This cannot be undone.')) return;
    if (!confirm('Really delete everything from your Copy Library?')) return;
    try {
      await fetch('/api/history/clear-all', { method: 'DELETE' });
      setTasks([]);
    } catch {
      alert('Failed to clear library');
    }
  }

  const isFiltered = dateFilter !== 'all' || typeFilter !== 'all' || tagFilter !== '';

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400">Loading…</div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Copy Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your saved ad copy</p>
        </div>
        <div className="flex items-center gap-2">
          {tasks.length > 0 && (
            <button onClick={handleClearAll} className="text-sm px-3 py-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 transition-colors">
              Clear All
            </button>
          )}
          <Link to="/new" className="btn-primary">+ New</Link>
        </div>
      </div>

      {/* Filter bar */}
      {tasks.length > 0 && (
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <select value={dateFilter} onChange={e => setDateFilter(e.target.value)} className={selectCls}>
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>

          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={selectCls}>
            <option value="all">All Types</option>
            <option value="matchcraft">Matchcraft</option>
            <option value="manual">Manual</option>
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
              onClick={() => { setDateFilter('all'); setTypeFilter('all'); setTagFilter(''); }}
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
          <div className="text-5xl mb-4">✍️</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Your Copy Library is empty</h2>
          <p className="text-sm text-gray-500 mb-6">Generate your first ad copy to start building your library.</p>
          <Link to="/new" className="btn-primary">Create Your First Entry</Link>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-gray-500 text-sm">No entries match the selected filters.</p>
        </div>
      ) : (

        /* ── Table ──────────────────────────────────────────────── */
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left">
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide w-8"></th>
                <th
                  className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => toggleSort('name')}
                >
                  Name <SortIcon col="name" />
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Tags
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">
                  Campaign
                </th>
                <th
                  className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none hidden sm:table-cell"
                  onClick={() => toggleSort('date')}
                >
                  Date <SortIcon col="date" />
                </th>
                <th
                  className="px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer hover:text-gray-700 select-none text-center"
                  onClick={() => toggleSort('sets')}
                >
                  Sets <SortIcon col="sets" />
                </th>
                <th className="px-4 py-2.5 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredTasks.map(task => (
                <tr
                  key={task.id}
                  onClick={() => navigate(`/output/${task.id}`)}
                  className="cursor-pointer hover:bg-brand-50 transition-colors group"
                >
                  {/* Workflow type dot */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block w-2 h-2 rounded-full ${
                        task.workflow_type === 'matchcraft' ? 'bg-blue-400' : 'bg-purple-400'
                      }`}
                      title={task.workflow_type === 'matchcraft' ? 'Matchcraft' : 'Manual'}
                    />
                  </td>

                  {/* Name + notes preview */}
                  <td className="px-4 py-3 max-w-xs">
                    <p className="font-medium text-gray-900 group-hover:text-brand-700 truncate">
                      {task.segment_name || task.order_id || 'Manual Entry'}
                    </p>
                    {task.notes && (
                      <p className="text-xs text-gray-400 truncate mt-0.5 italic" title={task.notes}>
                        {task.notes}
                      </p>
                    )}
                  </td>

                  {/* Tags */}
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {task.tags && task.tags.length > 0
                        ? task.tags.map(tag => <TagBadge key={tag.id} tag={tag} />)
                        : <span className="text-gray-300 text-xs">—</span>
                      }
                    </div>
                  </td>

                  {/* Campaign type */}
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-xs text-gray-500">
                      {CAMPAIGN_LABELS[task.campaign_type] || '—'}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap hidden sm:table-cell">
                    {formatLocalTime(task.created_at)}
                  </td>

                  {/* Sets count */}
                  <td className="px-4 py-3 text-center">
                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                      {task.num_variants}
                    </span>
                  </td>

                  {/* Delete */}
                  <td className="px-4 py-3 text-right">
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
