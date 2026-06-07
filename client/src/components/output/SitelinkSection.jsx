import { useState } from 'react';
import { LIMITS, charColor } from '../../utils/charLimit';
import { sitelinkToClipboardText, calloutToClipboardText } from '../../utils/csvExport';

function CharPill({ text, limit }) {
  const len = (text || '').length;
  return <span className={`text-xs tabular-nums ${charColor(text, limit)}`}>{len}/{limit}</span>;
}

export default function SitelinkSection({
  sitelinks,
  callouts,
  onSitelinksChange,
  onCalloutsChange,
  violations = [],
  ignoredViolations = {},
  onIgnoreViolation = () => {}
}) {
  const [copiedSection, setCopiedSection] = useState(null);
  const [editingSitelink, setEditingSitelink] = useState(null);
  const [editingCallout, setEditingCallout] = useState(null);
  const [editValues, setEditValues] = useState({});

  function getViolationsForItem(type, index) {
    const location = `${type.charAt(0).toUpperCase() + type.slice(1)} ${index + 1}`;
    return violations.filter(v => v.location.includes(location));
  }

  function isViolationIgnored(type, index) {
    const key = `${type}-${index}`;
    return ignoredViolations[key];
  }

  function startEditSitelink(index) {
    setEditingSitelink(index);
    setEditValues({
      title: sitelinks[index].title || '',
      desc1: sitelinks[index].desc1 || '',
      desc2: sitelinks[index].desc2 || '',
      url: sitelinks[index].url || '',
    });
  }

  function saveEditSitelink(index) {
    const updated = [...sitelinks];
    updated[index] = { ...updated[index], ...editValues };
    onSitelinksChange?.(updated);
    setEditingSitelink(null);
  }

  function startEditCallout(index) {
    setEditingCallout(index);
    setEditValues({ text: typeof callouts[index] === 'string' ? callouts[index] : callouts[index].text || '' });
  }

  function saveEditCallout(index) {
    const updated = [...callouts];
    updated[index] = editValues.text;
    onCalloutsChange?.(updated);
    setEditingCallout(null);
  }

  async function handleCopy(section) {
    let text = '';
    if (section === 'sitelinks') {
      text = sitelinkToClipboardText(sitelinks);
    } else if (section === 'callouts') {
      text = calloutToClipboardText(callouts);
    }
    await navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  }
  return (
    <div className="space-y-6">
      {sitelinks && sitelinks.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Sitelinks ({sitelinks.length})</h3>
            <button
              onClick={() => handleCopy('sitelinks')}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'sitelinks' ? 'text-green-600 border-green-300' : ''}`}
            >
              {copiedSection === 'sitelinks' ? (
                <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>Copied!</>
              ) : (
                <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>Copy All</>
              )}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sitelinks.map((sl, i) => (
              <div key={i} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                {editingSitelink === i ? (
                  // Edit mode
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">Title</label>
                      <input
                        type="text"
                        value={editValues.title || ''}
                        onChange={(e) => setEditValues({ ...editValues, title: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                      <CharPill text={editValues.title} limit={LIMITS.sitelinkTitle} />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">Description Line 1</label>
                      <input
                        type="text"
                        value={editValues.desc1 || ''}
                        onChange={(e) => setEditValues({ ...editValues, desc1: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                      <CharPill text={editValues.desc1} limit={LIMITS.sitelinkDesc} />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">Description Line 2</label>
                      <input
                        type="text"
                        value={editValues.desc2 || ''}
                        onChange={(e) => setEditValues({ ...editValues, desc2: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                      <CharPill text={editValues.desc2} limit={LIMITS.sitelinkDesc} />
                    </div>
                    <div>
                      <label className="text-xs text-gray-600 block mb-1">URL</label>
                      <input
                        type="text"
                        value={editValues.url || ''}
                        onChange={(e) => setEditValues({ ...editValues, url: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => saveEditSitelink(i)}
                        className="btn-primary text-xs px-2 py-1"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingSitelink(null)}
                        className="btn-secondary text-xs px-2 py-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  // Display mode
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-sm text-gray-900">{sl.title}</p>
                      <div className="flex items-center gap-1.5">
                        <CharPill text={sl.title} limit={LIMITS.sitelinkTitle} />
                        <button
                          onClick={() => startEditSitelink(i)}
                          className="text-gray-400 hover:text-gray-600 text-sm"
                          title="Edit"
                        >
                          ✎
                        </button>
                      </div>
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-600">{sl.desc1}</p>
                        <CharPill text={sl.desc1} limit={LIMITS.sitelinkDesc} />
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-600">{sl.desc2}</p>
                        <CharPill text={sl.desc2} limit={LIMITS.sitelinkDesc} />
                      </div>
                    </div>
                    {sl.url && <p className="text-xs text-brand-600 font-mono mt-1.5 truncate">{sl.url}</p>}

                    {getViolationsForItem('sitelink', i).length > 0 && !isViolationIgnored('sitelink', i) && (
                      <div className="mt-3 space-y-2">
                        {getViolationsForItem('sitelink', i).map((v, idx) => {
                          const isError = v.severity === 'error';
                          const bgColor = isError ? 'bg-red-100' : 'bg-yellow-100';
                          const borderColor = isError ? 'border-red-300' : 'border-yellow-300';
                          const textColor = isError ? 'text-red-700' : 'text-yellow-700';
                          const messageColor = isError ? 'text-red-600' : 'text-yellow-600';
                          return (
                            <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                              <div className={`font-semibold ${textColor} mb-1`}>{v.rule}</div>
                              <div className={`${messageColor} mb-2`}>{v.message}</div>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => onIgnoreViolation(`sitelink-${i}`)}
                                  className={`text-xs px-2 py-1 rounded ${
                                    isError
                                      ? 'bg-red-200 hover:bg-red-300 text-red-800'
                                      : 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800'
                                  }`}
                                >
                                  ✕ Ignore
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {isViolationIgnored('sitelink', i) && (
                      <div className="mt-3 text-xs text-blue-600 font-semibold">Violations Ignored</div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {callouts && callouts.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Callouts ({callouts.length})</h3>
            <button
              onClick={() => handleCopy('callouts')}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'callouts' ? 'text-green-600 border-green-300' : ''}`}
            >
{copiedSection === 'callouts' ? (
                <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>Copied!</>
              ) : (
                <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>Copy All</>
              )}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {callouts.map((c, i) => {
              const text = typeof c === 'string' ? c : c.text || '';
              return editingCallout === i ? (
                <div key={i} className="flex items-center gap-2 bg-white border-2 border-blue-300 rounded-lg p-2">
                  <input
                    type="text"
                    value={editValues.text || ''}
                    onChange={(e) => setEditValues({ ...editValues, text: e.target.value })}
                    className="text-sm px-1 py-0 border border-gray-300 rounded flex-1"
                  />
                  <CharPill text={editValues.text} limit={LIMITS.callout} />
                  <button
                    onClick={() => saveEditCallout(i)}
                    className="btn-primary text-xs px-2"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingCallout(null)}
                    className="btn-secondary text-xs px-2"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div key={i} className="space-y-1.5">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm cursor-pointer group ${
                    text.length > LIMITS.callout ? 'bg-red-50 border-red-300 text-red-700' : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
                  }`}>
                    {text}
                    <CharPill text={text} limit={LIMITS.callout} />
                    <button
                      onClick={() => startEditCallout(i)}
                      className="opacity-0 group-hover:opacity-100 text-xs"
                      title="Edit"
                    >
                      ✎
                    </button>
                  </div>

                  {getViolationsForItem('callout', i).length > 0 && !isViolationIgnored('callout', i) && (
                    <div className="space-y-1">
                      {getViolationsForItem('callout', i).map((v, idx) => {
                        const isError = v.severity === 'error';
                        const bgColor = isError ? 'bg-red-100' : 'bg-yellow-100';
                        const borderColor = isError ? 'border-red-300' : 'border-yellow-300';
                        const textColor = isError ? 'text-red-700' : 'text-yellow-700';
                        const messageColor = isError ? 'text-red-600' : 'text-yellow-600';
                        return (
                          <div key={idx} className={`text-xs ${bgColor} border ${borderColor} p-2 rounded`}>
                            <div className={`font-semibold ${textColor} mb-1`}>{v.rule}</div>
                            <div className={`${messageColor} mb-2`}>{v.message}</div>
                            <button
                              onClick={() => onIgnoreViolation(`callout-${i}`)}
                              className={`text-xs px-2 py-1 rounded ${
                                isError
                                  ? 'bg-red-200 hover:bg-red-300 text-red-800'
                                  : 'bg-yellow-200 hover:bg-yellow-300 text-yellow-800'
                              }`}
                            >
                              ✕ Ignore
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {isViolationIgnored('callout', i) && (
                    <div className="text-xs text-blue-600 font-semibold">Violation Ignored</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
