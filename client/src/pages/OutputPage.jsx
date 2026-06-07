import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdSetCard from '../components/output/AdSetCard';
import MetaAdCard from '../components/output/MetaAdCard';
import TagPicker from '../components/ui/TagPicker';
import SitelinkSection from '../components/output/SitelinkSection';
import ExportPanel from '../components/output/ExportPanel';
import PolicyChecker from '../components/output/PolicyChecker';

function InlineTitle({ taskId, initialName, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialName || '');
  const inputRef = useRef(null);

  useEffect(() => { if (editing && inputRef.current) inputRef.current.select(); }, [editing]);

  async function save() {
    setEditing(false);
    const trimmed = value.trim();
    if (trimmed === (initialName || '')) return;
    await fetch(`/api/history/${taskId}/name`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed || null }),
    });
    if (onSaved) onSaved(trimmed || null);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="text-2xl font-bold text-gray-900 border-b-2 border-brand-400 focus:outline-none bg-transparent w-full max-w-lg"
        value={value}
        onChange={e => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setValue(initialName || ''); setEditing(false); } }}
      />
    );
  }

  return (
    <h1
      className="text-2xl font-bold text-gray-900 cursor-text hover:text-brand-700 transition-colors group flex items-center gap-2"
      onClick={() => setEditing(true)}
      title="Click to rename"
    >
      {value || <span className="text-gray-400 italic font-normal">Untitled</span>}
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-300 group-hover:text-brand-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    </h1>
  );
}

function InlineNotes({ taskId, initialNotes }) {
  const [notes, setNotes] = useState(initialNotes || '');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (editing) {
      setDraft(notes);
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [editing]);

  async function handleSave() {
    setSaving(true);
    try {
      await fetch(`/api/history/${taskId}/notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: draft }),
      });
      setNotes(draft);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error('Failed to save notes', e);
    } finally {
      setSaving(false);
      setEditing(false);
    }
  }

  function handleCancel() {
    setDraft('');
    setEditing(false);
  }

  if (editing) {
    return (
      <div>
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          rows={3}
          className="w-full text-sm text-gray-700 border border-gray-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-brand-300 bg-white"
          placeholder="Add notes about this ad copy — client context, revision history, special instructions…"
          onKeyDown={e => { if (e.key === 'Escape') handleCancel(); }}
        />
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-3 py-1 text-xs font-medium text-white bg-brand-600 rounded hover:bg-brand-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            onClick={handleCancel}
            className="px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => setEditing(true)}
      className="text-sm cursor-text group flex items-start gap-1"
    >
      {notes ? (
        <span className="text-gray-600 group-hover:text-gray-800 whitespace-pre-wrap">{notes}</span>
      ) : (
        <span className="text-gray-400 italic group-hover:text-gray-500">Add notes…</span>
      )}
      {saved && <span className="text-xs text-green-500 ml-2 mt-0.5 flex-shrink-0 flex items-center gap-0.5">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>
        Saved
      </span>}
    </div>
  );
}

export default function OutputPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [taskName, setTaskName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editedSets, setEditedSets] = useState({});
  const [editedSitelinks, setEditedSitelinks] = useState(null);
  const [editedCallouts, setEditedCallouts] = useState(null);
  const [violations, setViolations] = useState([]);
  const [ignoredViolations, setIgnoredViolations] = useState({});
  const [exclusions, setExclusions] = useState([]);
  const [generatingLabel, setGeneratingLabel] = useState(null);
  const [numVariantsToGenerate, setNumVariantsToGenerate] = useState(1);
  const [metaSets, setMetaSets] = useState(null); // local editable state for Meta variants

  useEffect(() => {
    fetch(`/api/history/${taskId}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); } else {
          setTask(data);
          setTaskName(data.segment_name || '');
          // Initialise local editable Meta sets
          if (data.output?.platform === 'meta') {
            setMetaSets(data.output.sets || []);
          }
        }
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
    fetchExclusions();
  }, [taskId]);

  async function fetchExclusions() {
    try {
      const response = await fetch('/api/policy-exclusions');
      const data = await response.json();
      setExclusions(data || []);
    } catch (e) {
      console.error('Failed to fetch exclusions:', e);
    }
  }

  function updateEditedSet(setLabel, field, index, newValue) {
    setEditedSets(prev => ({
      ...prev,
      [setLabel]: {
        ...(prev[setLabel] || {}),
        [field]: {
          ...(prev[setLabel]?.[field] || {}),
          [index]: newValue,
        },
      },
    }));
  }

  function getDisplayValue(set, field, index, original) {
    const edited = editedSets[set.label]?.[field]?.[index];
    return edited !== undefined ? edited : original;
  }

  function handleIgnoreViolation(violationKey) {
    setIgnoredViolations(prev => ({
      ...prev,
      [violationKey]: !prev[violationKey]
    }));
  }

  async function handleAddExclusion(rule, exclusionText) {
    try {
      const response = await fetch('/api/policy-exclusions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule,
          exclusionText,
          message: `Excluded from ${rule}`,
          reason: `Added on ${new Date().toLocaleDateString()}`
        })
      });
      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.error || 'Failed to add exclusion'}`);
      } else {
        alert('Exclusion added successfully!');
        await fetchExclusions();
      }
    } catch (e) {
      alert(`Error: ${e.message}`);
    }
  }

  async function handleGenerateMoreVariations(numNewVariants) {
    setGeneratingLabel('generating');
    try {
      const response = await fetch('/api/generate/variations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, numNewVariants })
      });
      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.error || 'Failed to generate variations'}`);
      } else {
        setTask(prev => ({
          ...prev,
          output: { ...prev.output, sets: data.allSets }
        }));
      }
    } catch (e) {
      alert(`Error: ${e.message}`);
    } finally {
      setGeneratingLabel(null);
    }
  }

  async function handleGenerateMoreMeta(numMore) {
    setGeneratingLabel('generating');
    try {
      const response = await fetch('/api/generate/meta/more', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, numMore })
      });
      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.error || 'Failed to generate more variants'}`);
      } else {
        setMetaSets(data.allSets);
        setTask(prev => ({
          ...prev,
          output: { ...prev.output, sets: data.allSets }
        }));
      }
    } catch (e) {
      alert(`Error: ${e.message}`);
    } finally {
      setGeneratingLabel(null);
    }
  }

  function updateMetaVariant(idx, updatedVariant) {
    setMetaSets(prev => prev.map((v, i) => i === idx ? updatedVariant : v));
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-gray-400">Loading…</div>
    </div>
  );
  if (error) return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
    </div>
  );
  if (!task?.output) return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <p className="text-gray-500">No output found for this task.</p>
    </div>
  );

  const { output } = task;
  const isMeta = output.platform === 'meta';
  const adFormat = output.adFormat || 'META_SINGLE_IMAGE';
  const sets = isMeta ? (metaSets || output.sets || []) : (output.sets || []);
  const sitelinks = output.sitelinks || [];
  const callouts = output.callouts || [];

  function scrollToSet(label) {
    document.getElementById(`set-${label}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="mb-2">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-brand-700 flex items-center gap-1 text-sm mb-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
          Back to Library
        </button>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <InlineTitle
              taskId={taskId}
              initialName={taskName || task.segment_name || 'Ad Copy Output'}
              onSaved={name => setTaskName(name || '')}
            />
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {isMeta ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-brand-100 text-brand-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18h3"/></svg>
                  Meta
                </span>
              ) : (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                  task.workflow_type === 'matchcraft' ? 'bg-brand-100 text-brand-700' : 'bg-brand-50 text-brand-800 border border-brand-200'
                }`}>
                  {task.workflow_type === 'matchcraft' ? (
                    <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/></svg>Matchcraft</>
                  ) : (
                    <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"/></svg>Manual</>
                  )}
                </span>
              )}
              {task.order_id && <span className="text-xs text-gray-400">Order: {task.order_id}</span>}
              <span className="text-xs text-gray-400">
                {new Date(task.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          </div>
          {/* Adapt to Meta — only shown on Google tasks */}
          {!isMeta && (
            <button
              onClick={() => navigate(`/new/meta?from=${taskId}`)}
              className="btn-secondary text-xs flex-shrink-0 flex items-center gap-1.5"
              title="Adapt this Google copy for Meta (Facebook / Instagram)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18h3"/></svg>
              Adapt to Meta
            </button>
          )}
        </div>
      </div>

      {/* ── Tags (inline, no card) ─────────────────────────────── */}
      <div className="mb-4">
        <TagPicker taskId={taskId} />
      </div>

      {/* ── Notes (inline click-to-edit) ───────────────────────── */}
      <div className="mb-5 pb-5 border-b border-gray-100">
        <div className="flex items-center gap-1.5 mb-1.5 text-xs text-gray-400 select-none">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          Notes — click to edit
        </div>
        <InlineNotes taskId={taskId} initialNotes={task.notes || ''} />
      </div>

      {/* ── Brief Summary (collapsed) ──────────────────────────── */}
      {(task.business_focus || task.campaign_focus || task.landing_page || task.ctas) && (
        <details className="mb-4 card p-3">
          <summary className="text-xs font-semibold text-gray-500 uppercase tracking-wide cursor-pointer select-none hover:text-gray-700">
            Brief Summary
          </summary>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-700 mt-3">
            {task.business_focus && (
              <div><span className="font-medium text-gray-500">Business:</span> {task.business_focus}</div>
            )}
            {task.campaign_focus && (
              <div><span className="font-medium text-gray-500">Campaign:</span> {task.campaign_focus}</div>
            )}
            {task.ctas && (
              <div><span className="font-medium text-gray-500">CTAs:</span> {task.ctas}</div>
            )}
            {task.landing_page && (
              <div><span className="font-medium text-gray-500">URL:</span>{' '}
                <span className="font-mono text-gray-600">{task.landing_page}</span>
              </div>
            )}
          </div>
        </details>
      )}

      {/* ── Generate More (compact row) ────────────────────────── */}
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <span className="text-xs text-gray-500">Generate</span>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            onClick={() => setNumVariantsToGenerate(n)}
            className={`w-7 h-7 rounded text-xs font-medium transition-colors border ${
              numVariantsToGenerate === n
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-gray-600 border-gray-300 hover:border-brand-400'
            }`}
          >
            {n}
          </button>
        ))}
        <span className="text-xs text-gray-500">more {isMeta ? 'variant' : 'set'}{numVariantsToGenerate > 1 ? 's' : ''}</span>
        <button
          onClick={() => isMeta ? handleGenerateMoreMeta(numVariantsToGenerate) : handleGenerateMoreVariations(numVariantsToGenerate)}
          disabled={generatingLabel === 'generating'}
          className="ml-1 px-3 py-1 text-xs font-medium text-white bg-brand-600 rounded hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          {generatingLabel === 'generating' ? (
            <>
              <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
              </svg>
              Generating…
            </>
          ) : (
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z"/>
              </svg>
              Generate
            </span>
          )}
        </button>
      </div>

      {/* ── Set / Variant Navigation ───────────────────────────── */}
      {sets.length > 1 && (
        <div className="sticky top-4 z-10 card p-3 mb-6 bg-gray-50 border-gray-200 shadow-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-400 mr-1">Jump:</span>
            {sets.map(s => (
              <button
                key={s.label}
                onClick={() => scrollToSet(s.label)}
                className="px-2.5 py-1 rounded text-xs font-medium bg-white border border-gray-300 text-gray-700 hover:bg-brand-50 hover:border-brand-300 transition-colors"
              >
                {isMeta ? 'Variant' : 'Set'} {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Ad Sets / Meta Variants (primary content) ─────────── */}
      <div className="space-y-4 mb-6">
        {isMeta ? (
          sets.map((variant, idx) => (
            <div key={variant.label} id={`set-${variant.label}`}>
              <MetaAdCard
                variant={variant}
                adFormat={adFormat}
                onUpdate={updated => updateMetaVariant(idx, updated)}
              />
            </div>
          ))
        ) : (
          sets.map(set => (
            <div key={set.label} id={`set-${set.label}`}>
              <AdSetCard
                set={set}
                editedSets={editedSets}
                updateEditedSet={updateEditedSet}
                getDisplayValue={getDisplayValue}
                violations={violations}
                ignoredViolations={ignoredViolations}
                onIgnoreViolation={handleIgnoreViolation}
                onAddExclusion={handleAddExclusion}
                exclusions={exclusions}
                onGenerateMoreVariations={handleGenerateMoreVariations}
                generatingLabel={generatingLabel}
              />
            </div>
          ))
        )}
      </div>

      {/* ── Sitelinks + Callouts (Google only) ────────────────── */}
      {!isMeta && (sitelinks.length > 0 || callouts.length > 0) && (
        <div className="mb-6">
          <SitelinkSection
            sitelinks={editedSitelinks || sitelinks}
            callouts={editedCallouts || callouts}
            onSitelinksChange={setEditedSitelinks}
            onCalloutsChange={setEditedCallouts}
            violations={violations}
            ignoredViolations={ignoredViolations}
            onIgnoreViolation={handleIgnoreViolation}
          />
        </div>
      )}

      {/* ── Export (Google only) ───────────────────────────────── */}
      {!isMeta && (
        <div className="card p-4 mb-6">
          <ExportPanel
            sets={sets}
            sitelinks={editedSitelinks || sitelinks}
            callouts={editedCallouts || callouts}
            segmentName={task.segment_name}
            editedSets={editedSets}
            getDisplayValue={getDisplayValue}
          />
        </div>
      )}

      {/* ── Policy Checker (Google only) ──────────────────────── */}
      {!isMeta && (
        <div className="mb-6">
          <PolicyChecker
            sets={sets}
            sitelinks={editedSitelinks || sitelinks}
            callouts={editedCallouts || callouts}
            onClose={() => {}}
            onViolationsFound={setViolations}
          />
        </div>
      )}

      {/* ── Raw Output ─────────────────────────────────────────── */}
      <details className="card p-4">
        <summary className="text-sm text-gray-500 cursor-pointer select-none hover:text-gray-700">
          View raw AI output
        </summary>
        <pre className="mt-3 text-xs text-gray-600 whitespace-pre-wrap font-mono bg-gray-50 p-3 rounded overflow-x-auto">
          {output.rawText || output.adCopyRaw}
        </pre>
      </details>

    </div>
  );
}
