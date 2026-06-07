import { useState } from 'react';

export default function AdCopyItem({
  type, // 'headline', 'description', 'sitelink', 'callout'
  text,
  violations = [],
  ignored = false,
  edited = false,
  limit,
  onEdit,
  onIgnore,
  onEdit: onEditCallback,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(text);

  const hasViolations = violations.length > 0;
  const isViolated = !ignored && hasViolations;

  // Determine background color based on state
  let bgColor = 'bg-gray-50';
  if (isViolated) {
    bgColor = 'bg-red-50 border-red-200';
  } else if (edited || ignored) {
    bgColor = 'bg-brand-50 border-brand-200';
  }

  const handleSaveEdit = () => {
    setIsEditing(false);
    onEditCallback?.(editText);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditText(text);
  };

  return (
    <div className={`border rounded px-3 py-2 mb-2 ${bgColor}`}>
      {/* Main content */}
      {isEditing ? (
        <div className="flex gap-2 items-center">
          <input
            autoFocus
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="flex-1 px-2 py-1 border border-brand-300 rounded text-sm font-mono focus:outline-none focus:ring-1 focus:ring-brand-400"
          />
          <button
            onClick={handleSaveEdit}
            className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded"
          >
            ✓
          </button>
          <button
            onClick={handleCancelEdit}
            className="text-xs px-2 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <span className="font-mono text-sm text-gray-800">{text}</span>
            {limit && (
              <span className="text-xs text-gray-500 ml-2 tabular-nums">
                {text.length}/{limit}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 ml-3">
            <button
              onClick={() => setIsEditing(true)}
              className="text-xs px-1.5 py-0.5 text-brand-700 hover:bg-brand-50 rounded"
              title="Edit"
            >
              ✎
            </button>
          </div>
        </div>
      )}

      {/* Violations section */}
      {hasViolations && !ignored && (
        <div className="mt-2 space-y-2">
          {violations.map((violation, idx) => (
            <div key={idx} className="text-xs bg-red-100 border border-red-300 p-2 rounded">
              <div className="font-semibold text-red-700 mb-1 flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/></svg>
                {violation.rule}
              </div>
              <div className="text-red-600 mb-2">{violation.message}</div>
              {violation.suggestion && (
                <div className="text-red-600 mb-2">
                  <span className="font-semibold">Fix:</span> {violation.suggestion}
                </div>
              )}
              <div className="flex gap-1.5">
                <button
                  onClick={() => onIgnore?.()}
                  className="text-xs px-2 py-1 bg-gray-200 text-gray-700 hover:bg-gray-300 rounded"
                >
                  ✕ Ignore
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="text-xs px-2 py-1 bg-brand-100 text-brand-700 hover:bg-brand-200 rounded"
                >
                  ✎ Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Status indicator */}
      {(ignored || edited) && (
        <div className="mt-2 text-xs text-brand-700 font-semibold">
          {edited ? '✓ Edited' : '✓ Ignored'}
        </div>
      )}
    </div>
  );
}
