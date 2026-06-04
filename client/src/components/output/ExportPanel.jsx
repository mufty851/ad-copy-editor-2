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
        ⬇ Export as CSV / Text
      </button>
      <button onClick={handleCopyAll} className={`btn-secondary flex items-center gap-2 ${copied ? 'text-green-600 border-green-300' : ''}`} title="Copy all">
        {copied ? '✓ Copied All!' : '📋 Copy All Sets'}
      </button>
      <p className="text-xs text-gray-400">File format is compatible with Google Sheets & Matchcraft bulk upload</p>
    </div>
  );
}
