import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatLocalTime } from '../utils/formatTime';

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
  const [dateFilter, setDateFilter] = useState('all'); // all, today, week, month
  const [typeFilter, setTypeFilter] = useState('all'); // all, matchcraft, manual
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/history')
      .then(r => r.json())
      .then(data => { setTasks(data); setLoading(false); applyFilters(data); })
      .catch(() => setLoading(false));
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

    setFilteredTasks(filtered);
  }

  useEffect(() => {
    applyFilters(tasks);
  }, [dateFilter, typeFilter, tasks]);

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm('Delete this task?')) return;
    await fetch(`/api/history/${id}`, { method: 'DELETE' });
    setTasks(t => t.filter(x => x.id !== id));
  }

  async function handleClearAll() {
    if (!confirm('Are you sure you want to delete ALL tasks? This action cannot be undone.')) return;
    if (!confirm('Really delete all tasks? This will permanently remove your entire history.')) return;

    try {
      await fetch('/api/history/clear-all', { method: 'DELETE' });
      setTasks([]);
      setFilteredTasks([]);
    } catch (e) {
      alert('Failed to clear history');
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
          <h1 className="text-2xl font-bold text-gray-900">Task History</h1>
          <p className="text-sm text-gray-500 mt-0.5">All your generated ad copy sessions</p>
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
          </div>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">✍️</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">No tasks yet</h2>
          <p className="text-sm text-gray-500 mb-6">Start by creating a new task to generate Google Search Ad copy.</p>
          <Link to="/new" className="btn-primary">Create Your First Task</Link>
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
                </div>
              </div>
              <div className="flex items-center gap-4">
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
