import { useState, useEffect } from 'react';

export default function PolicyChecker({ sets, sitelinks, callouts, onClose, onViolationsFound }) {
  const [violations, setViolations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [addingExclusion, setAddingExclusion] = useState(null);
  const [exclusionStatus, setExclusionStatus] = useState(null);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [exclusions, setExclusions] = useState([]);

  async function fetchExclusions() {
    try {
      const response = await fetch('/api/policy-exclusions');
      const data = await response.json();
      setExclusions(data || []);
    } catch (e) {
      console.error('Failed to fetch exclusions:', e);
    }
  }

  useEffect(() => {
    if (violations) {
      fetchExclusions();
    }
  }, [violations]);

  async function handleCheck() {
    setLoading(true);
    setError(null);
    setExclusionStatus(null);
    try {
      const response = await fetch('/api/policy-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sets,
          sitelinks,
          callouts
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Policy check failed');
      }

      setViolations({
        errors: data.violations.filter(v => v.severity === 'error'),
        warnings: data.violations.filter(v => v.severity === 'warning'),
        compliant: data.compliant,
        summary: data.summary
      });

      // Notify parent component of violations for inline display
      if (onViolationsFound) {
        onViolationsFound(data.violations || []);
      }
    } catch (e) {
      console.error('Policy check error:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function isExcluded(rule) {
    return exclusions.some(ex => ex.rule === rule);
  }

  async function handleAddExclusion(violation) {
    setAddingExclusion(violation.rule);
    setExclusionStatus(null);
    try {
      const response = await fetch('/api/policy-exclusions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule: violation.rule,
          message: violation.message,
          exclusionText: violation.location || 'See policy check results',
          reason: `False positive from ${new Date().toLocaleDateString()}`
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to add exclusion');
      }

      setExclusionStatus({ type: 'success', msg: 'Exclusion added! Future checks will reference this.' });
      await fetchExclusions();
      setTimeout(() => setExclusionStatus(null), 3000);
    } catch (e) {
      console.error('Add exclusion error:', e);
      setExclusionStatus({ type: 'error', msg: e.message });
    } finally {
      setAddingExclusion(null);
    }
  }

  if (!violations) {
    return (
      <div className="p-4 border border-brand-200 rounded-lg bg-brand-50">
        <p className="text-sm text-gray-700 mb-3">
          Check your generated ad copy against Google Ads policies using AI compliance review.
        </p>
        {error && (
          <div className="mb-3 p-2 bg-red-100 border border-red-300 text-red-700 text-sm rounded">
            {error}
          </div>
        )}
        <button
          onClick={handleCheck}
          disabled={loading}
          className="btn-primary text-sm"
          title="Check policies using AI"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="inline-flex gap-1">
                <span className="inline-block w-1 h-1 rounded-full bg-white animate-pulse" style={{ animationDelay: '0s' }}></span>
                <span className="inline-block w-1 h-1 rounded-full bg-white animate-pulse" style={{ animationDelay: '0.2s' }}></span>
                <span className="inline-block w-1 h-1 rounded-full bg-white animate-pulse" style={{ animationDelay: '0.4s' }}></span>
              </span>
              Analyzing...
            </span>
          ) : (
            '✓ Check Policies'
          )}
        </button>
        {loading && (
          <div className="mt-4">
            <div className="w-full bg-brand-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-brand-500 h-full rounded-full"
                style={{
                  width: '100%',
                  animation: 'progress 2s ease-in-out infinite',
                }}
              ></div>
            </div>
            <p className="text-xs text-brand-700 mt-2 text-center">Scanning ad copy for policy violations...</p>
          </div>
        )}
        <style>{`
          @keyframes progress {
            0% { transform: translateX(-100%); }
            50% { transform: translateX(100%); }
            100% { transform: translateX(100%); }
          }
        `}</style>
      </div>
    );
  }

  const errorCount = violations.errors.length;
  const warningCount = violations.warnings.length;
  const hasViolations = errorCount > 0 || warningCount > 0;

  return (
    <div className={`p-4 rounded-lg border ${violations.compliant ? 'bg-green-50 border-green-200' : (hasViolations ? 'bg-yellow-50 border-yellow-200' : 'bg-brand-50 border-brand-200')}`}>
      {/* Brief Summary */}
      <div className="mb-4 p-3 rounded bg-white border border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            {violations.compliant ? (
              <p className="text-sm font-medium text-green-700 flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
                Compliant — your ad copy meets Google Ads standards.
              </p>
            ) : (
              <p className="text-sm font-medium text-gray-700">
                {errorCount > 0 && <span className="text-red-700">{errorCount} error{errorCount !== 1 ? 's' : ''}</span>}
                {errorCount > 0 && warningCount > 0 && <span className="text-gray-700">, </span>}
                {warningCount > 0 && <span className="text-yellow-700">{warningCount} warning{warningCount !== 1 ? 's' : ''}</span>}
                {errorCount === 0 && warningCount === 0 && <span>No violations found</span>}
              </p>
            )}
          </div>
          <button onClick={() => setViolations(null)} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
      </div>

      {/* Collapsible Details */}
      {!violations.compliant && hasViolations && (
        <details className="mb-4 group">
          <summary className="text-sm font-medium text-gray-700 cursor-pointer select-none hover:text-gray-900 py-2 px-3 bg-white rounded border border-gray-200 hover:bg-gray-50 flex items-center gap-2">
            <span className="inline-block w-5 h-5 flex items-center justify-center group-open:rotate-90 transition-transform">▶</span>
            Full Details
          </summary>

          <div className="space-y-4 mt-4 pt-3 border-t border-gray-200">
          {errorCount > 0 && (
            <div>
              <p className="text-sm font-medium text-red-700 mb-3 flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-red-500"></span>
                Critical Errors ({errorCount})
              </p>
              <div className="space-y-2">
                {violations.errors.map((v, i) => (
                  <div key={i} className="text-xs bg-red-100 border border-red-200 text-red-700 p-3 rounded">
                    <div className="font-semibold">{v.rule}</div>
                    <div className="text-xs text-red-600 mt-1">{v.pillar}</div>
                    <div className="mt-2">{v.message}</div>
                    {v.location && <div className="text-xs text-red-600 mt-1 font-mono">Location: {v.location}</div>}
                    {v.suggestion && <div className="mt-2 p-2 bg-red-50 rounded text-red-700"><strong>Fix:</strong> {v.suggestion}</div>}
                    <div className="mt-3 flex gap-2">
                      {isExcluded(v.rule) ? (
                        <div className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-300">
                          ✓ This policy is excluded
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAddExclusion(v)}
                          disabled={addingExclusion === v.rule}
                          className="text-xs px-2 py-1 rounded bg-red-200 hover:bg-red-300 text-red-800 disabled:opacity-50"
                        >
                          {addingExclusion === v.rule ? 'Adding...' : '+ Add to Exclusions'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {warningCount > 0 && (
            <div>
              <p className="text-sm font-medium text-yellow-700 mb-3 flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-yellow-500"></span>
                Warnings ({warningCount})
              </p>
              <div className="space-y-2">
                {violations.warnings.map((v, i) => (
                  <div key={i} className="text-xs bg-yellow-100 border border-yellow-200 text-yellow-700 p-3 rounded">
                    <div className="font-semibold">{v.rule}</div>
                    <div className="text-xs text-yellow-600 mt-1">{v.pillar}</div>
                    <div className="mt-2">{v.message}</div>
                    {v.location && <div className="text-xs text-yellow-600 mt-1 font-mono">Location: {v.location}</div>}
                    {v.suggestion && <div className="mt-2 p-2 bg-yellow-50 rounded text-yellow-700"><strong>Suggestion:</strong> {v.suggestion}</div>}
                    <div className="mt-3 flex gap-2">
                      {isExcluded(v.rule) ? (
                        <div className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-300">
                          ✓ This policy is excluded
                        </div>
                      ) : (
                        <button
                          onClick={() => handleAddExclusion(v)}
                          disabled={addingExclusion === v.rule}
                          className="text-xs px-2 py-1 rounded bg-yellow-200 hover:bg-yellow-300 text-yellow-800 disabled:opacity-50"
                        >
                          {addingExclusion === v.rule ? 'Adding...' : '+ Add to Exclusions'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        </details>
      )}

      {exclusionStatus && (
        <div className={`mt-3 p-3 rounded-lg text-sm ${exclusionStatus.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {exclusionStatus.msg}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button onClick={handleCheck} disabled={loading} className="btn-secondary text-xs">
          {loading ? 'Analyzing...' : 'Re-check'}
        </button>
        <button onClick={() => setViolations(null)} className="btn-secondary text-xs ml-auto">
          Close
        </button>
      </div>
    </div>
  );
}
