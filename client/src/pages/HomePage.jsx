import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatLocalTime } from '../utils/formatTime';

function TagBadge({ tag }) {
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white"
      style={{ backgroundColor: tag.color }}
    >
      {tag.name}
    </span>
  );
}

function WorkflowBadge({ type }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
      type === 'matchcraft' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
    }`}>
      {type === 'matchcraft' ? '🔗 Matchcraft' : '✏️ Manual'}
    </span>
  );
}

const selectCls = 'text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-300 cursor-pointer';

export default function HomePage() {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('');
  const [allTags, setAllTags] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/history')
      .then(r => r.json())
      .then(data => { setTasks(data); setLoading(false); applyFilters(data); })
      .catch(() => setLoading(false));
    fetch('/api/tags')
      .then(r => r.json())
      .then(data => setAllTags(Array.isArray(data) ? data : []));
  }, []);

  function applyFilters(tasksToFilter = tasks) {
    let filtered = tasksToFilter;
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

    setFilteredTasks(filtered);
  }

  useEffect(() => { applyFilters(tasks); }, [dateFilter, typeFilter, tagFilter, tasks]);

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
      setFilteredTasks([]);
    } catch (e) {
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
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Copy Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your saved ad copy</p>
        </div>
        <div className="flex items-center gap-2">
          {tasks.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-sm px-3 py-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
            >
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

      {/* Library list */}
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
        <div className="space-y-2">
          {filteredTasks.map(task => (
            <div
              key={task.id}
              onClick={() => navigate(`/output/${task.id}`)}
              className="card p-4 flex items-center justify-between cursor-pointer hover:border-brand-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <WorkflowBadge type={task.workflow_type} />
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 group-hover:text-brand-700 truncate">
                    {task.segment_name || task.order_id || 'Manual Entry'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatLocalTime(task.created_at)}</p>
                  {task.notes && (
                    <p className="text-xs text-gray-400 mt-0.5 truncate max-w-sm italic" title={task.notes}>
                      {task.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                {task.tags && task.tags.length > 0 && (
                  <div className="flex gap-1">
                    {task.tags.map(tag => <TagBadge key={tag.id} tag={tag} />)}
                  </div>
                )}
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                  {task.num_variants}v
                </span>
                <button
                  onClick={e => handleDelete(e, task.id)}
                  className="text-gray-300 hover:text-red-400 transition-colors text-lg leading-none ml-1"
                  title="Delete"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
