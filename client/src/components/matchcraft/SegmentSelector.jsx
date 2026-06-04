export default function SegmentSelector({ segments, selected, onSelect }) {
  if (!segments || segments.length === 0) return (
    <p className="text-sm text-gray-500">No active Google segments found for this order.</p>
  );

  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-500 mb-3">{segments.length} Google segment{segments.length !== 1 ? 's' : ''} found — select one to generate copy for:</p>
      {segments.map(seg => (
        <button
          key={seg.id}
          onClick={() => onSelect(seg)}
          className={`w-full text-left px-4 py-3 rounded-lg border transition-all ${
            selected?.id === seg.id
              ? 'border-brand-500 bg-brand-50 text-brand-800'
              : 'border-gray-200 bg-white hover:border-brand-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{seg.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                ID: {seg.id} · {seg.type?.replace('GOOGLE_CONNECT_', '') || 'SEARCH'} ·{' '}
                <span className={`capitalize ${
                  (seg.userStatus || seg.status || '').toLowerCase() === 'active' ? 'text-green-600' : 'text-amber-600'
                }`}>
                  {seg.userStatus || seg.status || 'unknown'}
                </span>
              </p>
            </div>
            {selected?.id === seg.id && <span className="text-brand-600 text-lg">✓</span>}
          </div>
        </button>
      ))}
    </div>
  );
}
