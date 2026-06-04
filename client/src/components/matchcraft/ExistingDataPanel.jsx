import { useState } from 'react';
import ExistingAdsCopy from './ExistingAdsCopy';

function Collapsible({ title, count, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <span className="font-medium text-sm text-gray-700">{title} <span className="text-gray-400 font-normal">({count})</span></span>
        <span className="text-gray-400 text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="px-4 py-3 space-y-1 max-h-48 overflow-y-auto">{children}</div>}
    </div>
  );
}

export default function ExistingDataPanel({ data, onSelectedAdsChange }) {
  if (!data) return null;
  const { ads, keywords, sitelinks, callouts, landingPage } = data;

  return (
    <div className="space-y-3">
      {landingPage && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
          <p className="text-xs font-medium text-blue-700">Landing Page (auto-filled)</p>
          <p className="text-sm text-blue-900 font-mono truncate">{landingPage}</p>
        </div>
      )}

      {/* Use new collapsible component for ads, sitelinks, callouts */}
      <ExistingAdsCopy ads={ads} sitelinks={sitelinks} callouts={callouts} onSelectedAdsChange={onSelectedAdsChange} />

      {keywords.length > 0 && (
        <Collapsible title="Keywords" count={keywords.length}>
          <div className="flex flex-wrap gap-1.5">
            {keywords.map((kw, i) => (
              <span key={i} className={`text-xs px-2 py-0.5 rounded-full border ${
                kw.matchType === 'EXACT' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                kw.matchType === 'PHRASE' ? 'bg-green-50 border-green-200 text-green-700' :
                'bg-gray-100 border-gray-200 text-gray-600'
              }`}>
                {kw.matchType === 'EXACT' ? `[${kw.text}]` :
                 kw.matchType === 'PHRASE' ? `"${kw.text}"` : kw.text}
              </span>
            ))}
          </div>
        </Collapsible>
      )}
    </div>
  );
}
