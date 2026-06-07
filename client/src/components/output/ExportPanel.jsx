import { useState } from 'react';
import { generateCSV, downloadCSV } from '../../utils/csvExport';

export default function ExportPanel({ sets, sitelinks, callouts, segmentName, editedSets = {}, getDisplayValue = null }) {
  const [copied, setCopied] = useState(false);

  function handleExport() {
    const csv = generateCSV(sets, sitelinks, callouts, editedSets, getDisplayValue);
    const name = segmentName
      ? `ad-copy-${segmentName.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.txt`
      : `ad-copy-${new Date().toISOString().slice(0, 10)}.txt`;
    downloadCSV(csv, name);
  }

  async function handleCopyAll() {
    const csv = generateCSV(sets, sitelinks, callouts, editedSets, getDisplayValue);
    await navigator.clipboard.writeText(csv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button onClick={handleExport} className="btn-primary flex items-center gap-2" title="Export as CSV">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
        Export as CSV / Text
      </button>
      <button onClick={handleCopyAll} className={`btn-secondary flex items-center gap-2 ${copied ? 'text-green-600 border-green-300' : ''}`} title="Copy all">
        {copied ? (
          <><svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>Copied!</>
        ) : (
          <><svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>Copy All Sets</>
        )}
      </button>
      <p className="text-xs text-gray-400">File format is compatible with Google Sheets & Matchcraft bulk upload</p>
    </div>
  );
}
