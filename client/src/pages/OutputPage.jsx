import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdSetCard from '../components/output/AdSetCard';
import TagPicker from '../components/ui/TagPicker';
import SitelinkSection from '../components/output/SitelinkSection';
import ExportPanel from '../components/output/ExportPanel';
import PolicyChecker from '../components/output/PolicyChecker';

export default function OutputPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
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
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    fetch(`/api/history/${taskId}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); } else { setTask(data); setNotes(data.notes || ''); }
        setLoading(false);
      })
      .catch(e => { setError(e.message); setLoading(false); });
  }, [taskId]);

  useEffect(() => {
    fetchExclusions();
  }, []);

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
      console.error('Add exclusion error:', e);
      alert(`Error: ${e.message}`);
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    setNotesSaved(false);
    try {
      await fetch(`/api/history/${taskId}/notes`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2000);
    } catch (e) {
      alert('Failed to save notes');
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleGenerateMoreVariations(numNewVariants) {
    setGeneratingLabel('generating');
    try {
      const response = await fetch('/api/generate/variations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          numNewVariants
        })
      });

      const data = await response.json();
      if (!response.ok) {
        alert(`Error: ${data.error || 'Failed to generate variations'}`);
      } else {
        // Update the task with new sets appended
        setTask(prev => ({
          ...prev,
          output: {
            ...prev.output,
            sets: data.allSets
          }
        }));
      }
    } catch (e) {
      console.error('Generate variations error:', e);
      alert(`Error: ${e.message}`);
    } finally {
      setGeneratingLabel(null);
    }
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
  const sets = output.sets || [];
  const sitelinks = output.sitelinks || [];
  const callouts = output.callouts || [];

  function scrollToSet(label) {
    const element = document.getElementById(`set-${label}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }


  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600 text-sm mb-2 block" title="Back to history">← Back to History</button>
          <h1 className="text-2xl font-bold text-gray-900">
            {task.segment_name || 'Ad Copy Output'}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
              task.workflow_type === 'matchcraft' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
            }`}>
              {task.workflow_type === 'matchcraft' ? '🔗 Matchcraft' : '✏️ Manual'}
            </span>
            {task.order_id && <span className="text-xs text-gray-400">Order: {task.order_id}</span>}
            <span className="text-xs text-gray-400">
              {new Date(task.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>
      </div>

      {/* Context summary */}
      {(task.business_focus || task.campaign_focus || task.landing_page) && (
        <div className="card p-4 mb-6 bg-blue-50 border-blue-200 overflow-hidden">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Brief Summary</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-blue-900">
            {task.business_focus && (
              <div className="overflow-hidden">
                <span className="font-medium">Business:</span>
                <p className="truncate">{task.business_focus}</p>
              </div>
            )}
            {task.campaign_focus && (
              <div className="overflow-hidden">
                <span className="font-medium">Campaign:</span>
                <p className="truncate">{task.campaign_focus}</p>
              </div>
            )}
            {task.ctas && (
              <div className="overflow-hidden">
                <span className="font-medium">CTAs:</span>
                <p className="truncate">{task.ctas}</p>
              </div>
            )}
            {task.landing_page && (
              <div className="overflow-hidden">
                <span className="font-medium">URL:</span>
                <p className="font-mono truncate text-blue-700">{task.landing_page}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Generate More Variations Section */}
      <div className="card p-4 mb-6 bg-green-50 border-green-200">
        <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-3">Generate More Variations</p>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Create</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  onClick={() => setNumVariantsToGenerate(n)}
                  className={`w-10 h-10 rounded text-sm font-medium transition-colors ${
                    numVariantsToGenerate === n
                      ? 'bg-green-600 text-white border border-green-600'
                      : 'bg-white text-gray-700 border border-gray-300 hover:border-green-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <span className="text-sm text-gray-700">more set{numVariantsToGenerate > 1 ? 's' : ''}</span>
          </div>
          <button
            onClick={() => handleGenerateMoreVariations(numVariantsToGenerate)}
            disabled={generatingLabel === 'generating'}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-green-600 rounded hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {generatingLabel === 'generating' ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Generating…
              </>
            ) : (
              <>✨ Generate</>
            )}
          </button>
        </div>
      </div>

      {/* Tags */}
      <div className="card p-4 mb-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Tags</p>
        <TagPicker taskId={taskId} />
      </div>

      {/* Notes */}
      <div className="card p-4 mb-6 bg-yellow-50 border-yellow-200">
        <p className="text-xs font-semibold text-yellow-700 uppercase tracking-wide mb-2">Notes</p>
        <textarea
          className="w-full text-sm text-gray-800 bg-white border border-yellow-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-yellow-300"
          rows={3}
          placeholder="Add notes about this ad copy — client context, revision history, special instructions…"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
        <div className="flex items-center gap-3 mt-2">
          <button
            onClick={saveNotes}
            disabled={savingNotes}
            className="text-sm px-3 py-1.5 rounded bg-yellow-500 text-white hover:bg-yellow-600 transition-colors disabled:opacity-50"
          >
            {savingNotes ? 'Saving…' : 'Save Notes'}
          </button>
          {notesSaved && <span className="text-xs text-green-600 font-medium">Saved</span>}
        </div>
      </div>

      {/* Export panel */}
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

      {/* Policy Checker */}
      <div className="mb-6">
        <PolicyChecker
          sets={sets}
          sitelinks={editedSitelinks || sitelinks}
          callouts={editedCallouts || callouts}
          onClose={() => {}}
          onViolationsFound={setViolations}
        />
      </div>

      {/* Set Navigation (if multiple sets) */}
      {sets.length > 1 && (
        <div className="sticky top-4 z-10 card p-4 mb-6 bg-gray-50 border-gray-200 shadow-md">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Quick Jump</p>
          <div className="flex flex-wrap gap-2">
            {sets.map(set => (
              <button
                key={set.label}
                onClick={() => scrollToSet(set.label)}
                className="px-3 py-1.5 rounded text-sm font-medium bg-white border border-gray-300 text-gray-700 hover:bg-brand-50 hover:border-brand-300 transition-colors"
              >
                Set {set.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Ad sets */}
      <div className="space-y-4 mb-6">
        {sets.map(set => (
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
        ))}
      </div>

      {/* Sitelinks + callouts */}
      {(sitelinks.length > 0 || callouts.length > 0) && (
        <SitelinkSection
          sitelinks={editedSitelinks || sitelinks}
          callouts={editedCallouts || callouts}
          onSitelinksChange={setEditedSitelinks}
          onCalloutsChange={setEditedCallouts}
          violations={violations}
          ignoredViolations={ignoredViolations}
          onIgnoreViolation={handleIgnoreViolation}
        />
      )}

      {/* Raw output toggle */}
      <details className="mt-6 card p-4">
        <summary className="text-sm text-gray-500 cursor-pointer select-none hover:text-gray-700">
          View raw Gemini output
        </summary>
        <pre className="mt-3 text-xs text-gray-600 whitespace-pre-wrap font-mono bg-gray-50 p-3 rounded overflow-x-auto">
          {output.adCopyRaw}
        </pre>
      </details>
    </div>
  );
}
