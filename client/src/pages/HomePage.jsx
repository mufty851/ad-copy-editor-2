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

export default function HomePage() {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState(null); // tag id or null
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

    // Apply date filter
    if (dateFilter === 'today') {
      filtered = filtered.filter(t => {
        const taskDate = new Date(t.created_at);
        return taskDate >= today;
      });
    } else if (dateFilter === 'week') {
      filtered = filtered.filter(t => {
        const taskDate = new Date(t.created_at);
        return taskDate >= weekAgo;
      });
    } else if (dateFilter === 'month') {
      filtered = filtered.filter(t => {
        const taskDate = new Date(t.created_at);
        return taskDate >= monthAgo;
      });
    }

    // Apply type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(t => t.workflow_type === typeFilter);
    }

    // Apply tag filter
    if (tagFilter !== null) {
      filtered = filtered.filter(t => t.tags && t.tags.some(tag => tag.id === tagFilter));
    }

    setFilteredTasks(filtered);
  }

  useEffect(() => {
    applyFilters(tasks);
  }, [dateFilter, typeFilter, tagFilter, tasks]);

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm('Delete this task?')) return;
    await fetch(`/api/history/${id}`, { method: 'DELETE' });
    setTasks(t => t.filter(x => x.id !== id));
  }

  async function handleClearAll() {
    if (!confirm('Are you sure you want to delete ALL entries? This action cannot be undone.')) return;
    if (!confirm('Really delete everything? This will permanently remove your entire Copy Library.')) return;

    try {
      await fetch('/api/history/clear-all', { method: 'DELETE' });
      setTasks([]);
      setFilteredTasks([]);
    } catch (e) {
      alert('Failed to clear library');
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400">Loading…</div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Copy Library</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your saved ad copy</p>
        </div>
        <div className="flex items-center gap-2">
          {tasks.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-sm px-3 py-2 rounded border border-red-300 text-red-700 hover:bg-red-50 transition-colors"
              title="Delete all tasks"
            >
              Clear All
            </button>
          )}
          <Link to="/new" className="btn-primary">+ New Task</Link>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="card p-4 mb-6 bg-gray-50 border-gray-200">
          <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-3">Filters</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-600 mb-2 font-medium">By Date</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'today', label: 'Today' },
                  { value: 'week', label: 'This Week' },
                  { value: 'month', label: 'This Month' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setDateFilter(opt.value)}
                    className={`text-xs px-2.5 py-1.5 rounded transition-colors ${
                      dateFilter === opt.value
                        ? 'bg-brand-600 text-white border border-brand-600'
                        : 'bg-white text-gray-700 border border-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-2 font-medium">By Type</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All Workflows' },
                  { value: 'matchcraft', label: 'Matchcraft' },
                  { value: 'manual', label: 'Manual' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setTypeFilter(opt.value)}
                    className={`text-xs px-2.5 py-1.5 rounded transition-colors ${
                      typeFilter === opt.value
                        ? 'bg-brand-600 text-white border border-brand-600'
                        : 'bg-white text-gray-700 border border-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          {allTags.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-600 mb-2 font-medium">By Tag</p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setTagFilter(null)}
                  className={`text-xs px-2.5 py-1.5 rounded transition-colors ${
                    tagFilter === null
                      ? 'bg-brand-600 text-white border border-brand-600'
                      : 'bg-white text-gray-700 border border-gray-300 hover:border-brand-400'
                  }`}
                >
                  All Tags
                </button>
                {allTags.map(tag => (
                  <button
                    key={tag.id}
                    onClick={() => setTagFilter(tagFilter === tag.id ? null : tag.id)}
                    className={`text-xs px-2.5 py-1.5 rounded-full transition-all border font-medium ${
                      tagFilter === tag.id ? 'text-white border-transparent' : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                    }`}
                    style={tagFilter === tag.id ? { backgroundColor: tag.color, borderColor: tag.color } : {}}
                  >
                    {tag.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">✍️</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">Your Copy Library is empty</h2>
          <p className="text-sm text-gray-500 mb-6">Generate your first ad copy to start building your library.</p>
          <Link to="/new" className="btn-primary">Create Your First Entry</Link>
        </div>
      ) : (
        <div>
          {filteredTasks.length === 0 ? (
            <div className="card p-8 text-center">
              <p className="text-gray-500">No tasks found with the selected filters.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map(task => (
            <div
              key={task.id}
              onClick={() => navigate(`/output/${task.id}`)}
              className="card p-4 flex items-center justify-between cursor-pointer hover:border-brand-300 hover:shadow-md transition-all group"
            >
              <div className="flex items-center gap-4">
                <WorkflowBadge type={task.workflow_type} />
                <div>
                  <p className="font-medium text-gray-900 group-hover:text-brand-700">
                    {task.segment_name || task.order_id || 'Manual Entry'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatLocalTime(task.created_at)}
                  </p>
                  {task.notes && (
                    <p className="text-xs text-yellow-700 mt-0.5 truncate max-w-xs" title={task.notes}>
                      📝 {task.notes}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {task.tags && task.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap">
                    {task.tags.map(tag => <TagBadge key={tag.id} tag={tag} />)}
                  </div>
                )}
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {task.num_variants} variant{task.num_variants !== 1 ? 's' : ''}
                </span>
                <button
                  onClick={e => handleDelete(e, task.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors text-lg leading-none"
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
      )}
    </div>
  );
}
