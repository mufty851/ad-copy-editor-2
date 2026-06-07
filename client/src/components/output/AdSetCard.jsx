import { useState } from 'react';
import { LIMITS, charColor } from '../../utils/charLimit';
import { setToClipboardText } from '../../utils/csvExport';
import AdCopyItem from './AdCopyItem';

function CharCount({ text, limit }) {
  const len = (text || '').length;
  return <span className={`text-xs tabular-nums ${charColor(text, limit)}`}>{len}/{limit}</span>;
}

function stripPipe(text) {
  return text ? text.split('|')[0] : text;
}

export default function AdSetCard({
  set,
  editedSets = {},
  updateEditedSet = () => {},
  getDisplayValue = (s, f, i, orig) => orig,
  onRewriteSet = () => {},
  rewritingLabel = null,
  violations = [],
  ignoredViolations = {},
  onIgnoreViolation = () => {},
  onAddExclusion = () => {},
  exclusions = [],
  onGenerateMoreVariations = () => {},
  generatingLabel = null,
}) {
  const [copied, setCopied] = useState(false);
  const [editingField, setEditingField] = useState(null);

  // Helper to extract violations for a specific item
  function getViolationsForItem(type, index) {
    const location = `Set ${set.label} ${type.charAt(0).toUpperCase() + type.slice(1)} ${index + 1}`;
    return violations.filter(v => v.location.includes(location));
  }

  // Helper to check if a violation rule is excluded
  function isExcluded(rule) {
    return exclusions.some(ex => ex.rule === rule);
  }

  // Helper to check if violation is ignored
  function isViolationIgnored(type, index) {
    const key = `${set.label}-${type}-${index}`;
    return ignoredViolations[key];
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(setToClipboardText(set, getDisplayValue));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleRewrite() {
    onRewriteSet(set.label);
  }

  function handleIgnoreViolation(type, index) {
    const key = `${set.label}-${type}-${index}`;
    onIgnoreViolation(key);
  }

  const headlineIssues = set.headlines.filter(h => stripPipe(h.text).length > LIMITS.headline).length;
  const longHeadlineIssues = (set.longHeadlines || []).filter(h => stripPipe(h.text).length > 90).length;
  const descIssues = set.descriptions.filter(d => stripPipe(d.text).length > LIMITS.description).length;

  return (
    <div className="card overflow-hidden">
      {/* Card header */}
      <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-gray-900 text-lg">Set {set.label}</h3>
          {set.isNew && (
            <span className="text-xs bg-green-100 text-green-700 border border-green-300 px-2 py-0.5 rounded-full font-semibold">
              NEW
            </span>
          )}
          {(headlineIssues > 0 || longHeadlineIssues > 0 || descIssues > 0) && (
            <span className="text-xs text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
              {headlineIssues + longHeadlineIssues + descIssues} over limit
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {violations.some(v => {
            const isInThisSet = v.location && v.location.includes(`Set ${set.label}`);
            return isInThisSet && !ignoredViolations[`Set-${set.label}`];
          }) && (
            <button
              onClick={() => {
                violations.forEach(v => {
                  if (v.location && v.location.includes(`Set ${set.label}`)) {
                    const key = v.location.replace(`Set ${set.label} `, '').replace(/( \d+)/, (m) => m.toLowerCase());
                    onIgnoreViolation(key);
                  }
                });
                onIgnoreViolation(`Set-${set.label}`);
              }}
              className="btn-secondary text-xs flex items-center gap-1.5"
              title="Ignore all violations in this set"
            >
              Ignore All Violations
            </button>
          )}
          <button onClick={handleCopy} className={`btn-secondary text-xs flex items-center gap-1.5 ${copied ? 'text-green-600 border-green-300' : ''}`} title="Copy this set">
            {copied ? (
              <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>Copied!</>
            ) : (
              <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>Copy Set</>
            )}
          </button>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Headlines */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Headlines ({set.headlines.length}/{set.headlines.length < 15 ? '15' : '15'})</p>
            <p className="text-xs text-gray-400">Max 30 chars</p>
          </div>
          <div className="space-y-2">
            {set.headlines.map((h, i) => {
              const displayText = getDisplayValue(set, 'headlines', i, h.text);
              const itemViolations = getViolationsForItem('Headline', i);
              const isIgnored = isViolationIgnored('headline', i);

              return (
                <div key={i} className="border border-gray-300 rounded p-2 bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-sm text-gray-800">{stripPipe(displayText)}</span>
                    <div className="flex items-center gap-2">
                      <CharCount text={stripPipe(displayText)} limit={LIMITS.headline} />
                      <button
                        onClick={() => setEditingField(`headline-${i}`)}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                        title="Edit headline"
                      >
                        ✎
                      </button>
                    </div>
                  </div>

                  {itemViolations.length > 0 && !isIgnored && editingField !== `headline-${i}` && (
                    <div className="mt-2 space-y-2">
                      {itemViolations.map((v, idx) => {
                        const isError = v.severity === 'error';
                        const bgColor = isError ? 'bg-red-100' : 'bg-yellow-100';
                        const borderColor = isError ? 'border-red-300' : 'border-yellow-300';
                        const textColor = isError ? 'text-red-700' : 'text-yellow-700';
                        const messageColor = isError ? 'text-red-600' : 'text-yellow-600';

                        if (isExcluded(v.rule)) {
                          return (
                            <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                              <div className="flex items-center gap-2">
                                <div className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-300">
                                  ✓ This policy is excluded
                                </div>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                            <div className={`font-semibold ${textColor} mb-1`}>{v.rule}</div>
                            <div className={`${messageColor} mb-2`}>{v.message}</div>
                            {v.suggestion && (
                              <div className={`${messageColor} mb-2 text-xs`}>
                                <span className="font-semibold">{isError ? 'Fix:' : 'Suggestion:'}</span> {v.suggestion}
                              </div>
                            )}
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleIgnoreViolation('headline', i)}
                                className={`text-xs px-2 py-1 rounded ${
                                  isError
                                    ? 'bg-red-200 hover:bg-red-300 text-red-800'
                                    : 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800'
                                }`}
                              >
                                ✕ Ignore
                              </button>
                              <button
                                onClick={() => setEditingField(`headline-${i}`)}
                                className="text-xs px-2 py-1 bg-blue-200 text-blue-700 hover:bg-blue-300 rounded"
                              >
                                ✎ Edit
                              </button>
                              <button
                                onClick={() => onAddExclusion(v.rule, stripPipe(displayText))}
                                className="text-xs px-2 py-1 bg-purple-200 text-purple-700 hover:bg-purple-300 rounded"
                              >
                                + Add to Exclusion
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isIgnored && (
                    <div className="mt-2 text-xs text-blue-600 font-semibold">Violation Ignored</div>
                  )}

                  {editingField === `headline-${i}` && (
                    <div className="mt-2 flex gap-2">
                      <input
                        autoFocus
                        type="text"
                        value={stripPipe(displayText)}
                        onChange={(e) => updateEditedSet(set.label, 'headlines', i, e.target.value)}
                        className="flex-1 px-2 py-1 border border-blue-300 rounded text-sm font-mono"
                      />
                      <button
                        onClick={() => setEditingField(null)}
                        className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => {
                          setEditingField(null);
                          if (editedSets[set.label]?.headlines?.[i] !== undefined) {
                            updateEditedSet(set.label, 'headlines', i, h.text);
                          }
                        }}
                        className="text-xs px-2 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {set.headlines.length < 15 && (
              <p className="text-xs text-amber-600 px-3">Only {set.headlines.length} headlines generated — regenerate if needed</p>
            )}
          </div>
        </div>

        {/* Long Headlines (for Performance Max and Display) */}
        {set.longHeadlines && set.longHeadlines.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Long Headlines ({set.longHeadlines.length}/{set.longHeadlines.length <= 1 ? '1' : '5'})</p>
              <p className="text-xs text-gray-400">Max 90 chars</p>
            </div>
            <div className="space-y-2">
              {set.longHeadlines.map((h, i) => {
                const displayText = getDisplayValue(set, 'longHeadlines', i, h.text);
                const itemViolations = getViolationsForItem('Long Headline', i);
                const isIgnored = isViolationIgnored('longHeadline', i);

                return (
                  <div key={i} className="border border-gray-300 rounded p-2 bg-white">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-sm text-gray-800">{stripPipe(displayText)}</span>
                      <div className="flex items-center gap-2">
                        <CharCount text={stripPipe(displayText)} limit={90} />
                        <button
                          onClick={() => setEditingField(`longHeadline-${i}`)}
                          className="text-gray-400 hover:text-gray-600 text-sm"
                          title="Edit long headline"
                        >
                          ✎
                        </button>
                      </div>
                    </div>

                    {itemViolations.length > 0 && !isIgnored && editingField !== `longHeadline-${i}` && (
                      <div className="mt-2 space-y-2">
                        {itemViolations.map((v, idx) => {
                          const isError = v.severity === 'error';
                          const bgColor = isError ? 'bg-red-100' : 'bg-yellow-100';
                          const borderColor = isError ? 'border-red-300' : 'border-yellow-300';
                          const textColor = isError ? 'text-red-700' : 'text-yellow-700';
                          const messageColor = isError ? 'text-red-600' : 'text-yellow-600';

                          if (isExcluded(v.rule)) {
                            return (
                              <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                                <div className="flex items-center gap-2">
                                  <div className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-300">
                                    ✓ This policy is excluded
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                              <div className={`font-semibold ${textColor} mb-1`}>{v.rule}</div>
                              <div className={`${messageColor} mb-2`}>{v.message}</div>
                              {v.suggestion && (
                                <div className={`${messageColor} mb-2 text-xs`}>
                                  <span className="font-semibold">{isError ? 'Fix:' : 'Suggestion:'}</span> {v.suggestion}
                                </div>
                              )}
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => handleIgnoreViolation('longHeadline', i)}
                                  className={`text-xs px-2 py-1 rounded ${
                                    isError
                                      ? 'bg-red-200 hover:bg-red-300 text-red-800'
                                      : 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800'
                                  }`}
                                >
                                  ✕ Ignore
                                </button>
                                <button
                                  onClick={() => setEditingField(`longHeadline-${i}`)}
                                  className="text-xs px-2 py-1 bg-blue-200 text-blue-700 hover:bg-blue-300 rounded"
                                >
                                  ✎ Edit
                                </button>
                                <button
                                  onClick={() => onAddExclusion(v.rule, stripPipe(displayText))}
                                  className="text-xs px-2 py-1 bg-purple-200 text-purple-700 hover:bg-purple-300 rounded"
                                >
                                  + Add to Exclusion
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {isIgnored && (
                      <div className="mt-2 text-xs text-blue-600 font-semibold">Violation Ignored</div>
                    )}

                    {editingField === `longHeadline-${i}` && (
                      <div className="mt-2 flex gap-2">
                        <input
                          autoFocus
                          type="text"
                          value={stripPipe(displayText)}
                          onChange={(e) => updateEditedSet(set.label, 'longHeadlines', i, e.target.value)}
                          className="flex-1 px-2 py-1 border border-blue-300 rounded text-sm font-mono"
                        />
                        <button
                          onClick={() => setEditingField(null)}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded"
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => {
                            setEditingField(null);
                            if (editedSets[set.label]?.longHeadlines?.[i] !== undefined) {
                              updateEditedSet(set.label, 'longHeadlines', i, h.text);
                            }
                          }}
                          className="text-xs px-2 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Descriptions */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Descriptions ({set.descriptions.length}/{set.descriptions.length > 4 ? '5' : '4'})</p>
            <p className="text-xs text-gray-400">Max 90 chars</p>
          </div>
          <div className="space-y-2">
            {set.descriptions.map((d, i) => {
              const displayText = getDisplayValue(set, 'descriptions', i, d.text);
              const itemViolations = getViolationsForItem('Description', i);
              const isIgnored = isViolationIgnored('description', i);

              return (
                <div key={i} className="border border-gray-300 rounded p-2 bg-white">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm text-gray-800">{stripPipe(displayText)}</span>
                      {d.isNew && (
                        <span className="text-xs bg-green-100 text-green-700 border border-green-300 px-2 py-0.5 rounded-full font-semibold">
                          NEW
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <CharCount text={stripPipe(displayText)} limit={LIMITS.description} />
                      <button
                        onClick={() => setEditingField(`description-${i}`)}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                        title="Edit description"
                      >
                        ✎
                      </button>
                    </div>
                  </div>

                  {itemViolations.length > 0 && !isIgnored && editingField !== `description-${i}` && (
                    <div className="mt-2 space-y-2">
                      {itemViolations.map((v, idx) => {
                        const isError = v.severity === 'error';
                        const bgColor = isError ? 'bg-red-100' : 'bg-yellow-100';
                        const borderColor = isError ? 'border-red-300' : 'border-yellow-300';
                        const textColor = isError ? 'text-red-700' : 'text-yellow-700';
                        const messageColor = isError ? 'text-red-600' : 'text-yellow-600';

                        if (isExcluded(v.rule)) {
                          return (
                            <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                              <div className="flex items-center gap-2">
                                <div className="text-xs px-2 py-1 rounded bg-green-100 text-green-700 border border-green-300">
                                  ✓ This policy is excluded
                                </div>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                            <div className={`font-semibold ${textColor} mb-1`}>{v.rule}</div>
                            <div className={`${messageColor} mb-2`}>{v.message}</div>
                            {v.suggestion && (
                              <div className={`${messageColor} mb-2 text-xs`}>
                                <span className="font-semibold">{isError ? 'Fix:' : 'Suggestion:'}</span> {v.suggestion}
                              </div>
                            )}
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleIgnoreViolation('description', i)}
                                className={`text-xs px-2 py-1 rounded ${
                                  isError
                                    ? 'bg-red-200 hover:bg-red-300 text-red-800'
                                    : 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800'
                                }`}
                              >
                                ✕ Ignore
                              </button>
                              <button
                                onClick={() => setEditingField(`description-${i}`)}
                                className="text-xs px-2 py-1 bg-blue-200 text-blue-700 hover:bg-blue-300 rounded"
                              >
                                ✎ Edit
                              </button>
                              <button
                                onClick={() => onAddExclusion(v.rule, stripPipe(displayText))}
                                className="text-xs px-2 py-1 bg-purple-200 text-purple-700 hover:bg-purple-300 rounded"
                              >
                                + Add to Exclusion
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isIgnored && (
                    <div className="mt-2 text-xs text-blue-600 font-semibold">Violation Ignored</div>
                  )}

                  {editingField === `description-${i}` && (
                    <div className="mt-2 flex gap-2">
                      <input
                        autoFocus
                        type="text"
                        value={stripPipe(displayText)}
                        onChange={(e) => updateEditedSet(set.label, 'descriptions', i, e.target.value)}
                        className="flex-1 px-2 py-1 border border-blue-300 rounded text-sm font-mono"
                      />
                      <button
                        onClick={() => setEditingField(null)}
                        className="text-xs px-2 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => {
                          setEditingField(null);
                          if (editedSets[set.label]?.descriptions?.[i] !== undefined) {
                            updateEditedSet(set.label, 'descriptions', i, d.text);
                          }
                        }}
                        className="text-xs px-2 py-1 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </div>
  );
}
