export default function ViolationBadge({ violation, onDismiss }) {
  const severityColor = violation.severity === 'error'
    ? 'bg-red-100 text-red-700 border-red-200'
    : 'bg-yellow-100 text-yellow-700 border-yellow-200';

  const icon = violation.severity === 'error' ? '⚠️' : '⚡';

  return (
    <div className={`mt-1 p-2 rounded border text-xs ${severityColor} flex items-start gap-2`}>
      <span className="flex-shrink-0">{icon}</span>
      <div className="flex-1">
        <p className="font-semibold">{violation.rule}</p>
        <p className="text-xs mt-0.5">{violation.message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600"
          title="Dismiss this violation"
        >
          ✕
        </button>
      )}
    </div>
  );
}
