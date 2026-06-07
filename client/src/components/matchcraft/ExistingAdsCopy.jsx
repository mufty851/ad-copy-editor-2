import { useState } from 'react';
import { LIMITS, charColor } from '../../utils/charLimit';
import { sitelinkToClipboardText, calloutToClipboardText } from '../../utils/csvExport';

function stripPipe(text) {
  return text ? text.split('|')[0] : text;
}

export default function ExistingAdsCopy({ ads = [], sitelinks = [], callouts = [], onSelectedAdsChange }) {
  const [copiedSection, setCopiedSection] = useState(null);
  const [selectedHeadlines, setSelectedHeadlines] = useState({});
  const [selectedDescriptions, setSelectedDescriptions] = useState({});

  function toggleHeadline(adIdx, headlineIdx) {
    const key = `${adIdx}-${headlineIdx}`;
    const newSelected = { ...selectedHeadlines };
    if (newSelected[key]) {
      delete newSelected[key];
    } else {
      newSelected[key] = true;
    }
    setSelectedHeadlines(newSelected);
    updateParent(newSelected, selectedDescriptions);
  }

  function toggleDescription(adIdx, descIdx) {
    const key = `${adIdx}-${descIdx}`;
    const newSelected = { ...selectedDescriptions };
    if (newSelected[key]) {
      delete newSelected[key];
    } else {
      newSelected[key] = true;
    }
    setSelectedDescriptions(newSelected);
    updateParent(selectedHeadlines, newSelected);
  }

  function updateParent(headlines, descriptions) {
    const selectedHeadlineTexts = [];
    const selectedDescriptionTexts = [];

    Object.keys(headlines).forEach(key => {
      const [adIdx, headlineIdx] = key.split('-').map(Number);
      const text = stripPipe(ads[adIdx]?.headlines?.[headlineIdx]?.text);
      if (text) selectedHeadlineTexts.push(text);
    });

    Object.keys(descriptions).forEach(key => {
      const [adIdx, descIdx] = key.split('-').map(Number);
      const text = stripPipe(ads[adIdx]?.descriptions?.[descIdx]?.text);
      if (text) selectedDescriptionTexts.push(text);
    });

    onSelectedAdsChange?.([{
      headlines: selectedHeadlineTexts,
      descriptions: selectedDescriptionTexts,
    }]);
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
  // Group ads by adGroupName
  const groupedAds = {};
  ads.forEach(ad => {
    const groupName = ad.adGroupName || 'Ungrouped';
    if (!groupedAds[groupName]) groupedAds[groupName] = [];
    groupedAds[groupName].push(ad);
  });

  return (
    <div className="space-y-3">
      {/* Existing Ad Copy */}
      {ads.length > 0 && (
        <details className="border border-gray-200 rounded-lg" open={false}>
          <summary className="flex items-center justify-between px-4 py-3 bg-gray-50 cursor-pointer select-none hover:bg-gray-100 font-medium text-sm">
            📋 Existing Ad Copy ({ads.length} ads)
            <span className="text-xs text-gray-500 font-normal">Check individual headlines/descriptions to include</span>
          </summary>
          <div className="p-4 space-y-3">
            {Object.entries(groupedAds).map(([groupName, groupAds]) => (
              <div key={groupName} className="border border-brand-200 rounded-lg p-3 bg-brand-50">
                <p className="text-xs font-semibold text-brand-700 mb-3">Ad Group: {groupName} ({groupAds.length} ads)</p>
                <div className="space-y-3">
                  {groupAds.map((ad, i) => {
                    const adIndex = ads.indexOf(ad);
                    return (
                    <div key={i} className="border-l-4 border-brand-300 pl-4 py-2">
                      <div className="flex-1">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Ad {i + 1}</p>

                      {/* Headlines */}
                      {ad.headlines && ad.headlines.length > 0 && (
                        <div className="mb-3">
                          <p className="text-xs text-gray-600 font-medium mb-1">Headlines ({ad.headlines.length})</p>
                          <div className="space-y-1">
                            {ad.headlines.map((h, j) => {
                              const isSelected = selectedHeadlines[`${adIndex}-${j}`];
                              return (
                                <label key={j} className="flex items-center gap-2 text-xs text-gray-700 bg-white px-2 py-1 rounded cursor-pointer hover:bg-gray-50">
                                  <input
                                    type="checkbox"
                                    checked={isSelected || false}
                                    onChange={() => toggleHeadline(adIndex, j)}
                                    className="w-3 h-3"
                                  />
                                  <span className="font-mono flex-1">{stripPipe(h.text)}</span>
                                  <span className={`text-xs ${charColor(stripPipe(h.text), 30)}`}>
                                    {stripPipe(h.text).length}/30
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Descriptions */}
                      {ad.descriptions && ad.descriptions.length > 0 && (
                        <div>
                          <p className="text-xs text-gray-600 font-medium mb-1">Descriptions ({ad.descriptions.length})</p>
                          <div className="space-y-1">
                            {ad.descriptions.map((d, j) => {
                              const isSelected = selectedDescriptions[`${adIndex}-${j}`];
                              return (
                                <label key={j} className="flex items-center gap-2 text-xs text-gray-700 bg-white px-2 py-1 rounded cursor-pointer hover:bg-gray-50">
                                  <input
                                    type="checkbox"
                                    checked={isSelected || false}
                                    onChange={() => toggleDescription(adIndex, j)}
                                    className="w-3 h-3"
                                  />
                                  <span className="font-mono flex-1">{stripPipe(d.text)}</span>
                                  <span className={`text-xs ${charColor(stripPipe(d.text), 90)}`}>
                                    {stripPipe(d.text).length}/90
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Existing Sitelinks */}
      {sitelinks.length > 0 && (
        <details className="border border-gray-200 rounded-lg" open={false}>
          <summary className="flex items-center justify-between px-4 py-3 bg-gray-50 cursor-pointer select-none hover:bg-gray-100 font-medium text-sm">
            <span>🔗 Sitelinks ({sitelinks.length})</span>
            <button
              onClick={(e) => { e.preventDefault(); handleCopy('sitelinks'); }}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'sitelinks' ? 'text-green-600 border-green-300' : ''}`}
            >
              {copiedSection === 'sitelinks' ? '✓' : '📋'}
            </button>
          </summary>
          <div className="p-4 space-y-3">
            {sitelinks.map((sl, i) => (
              <div key={i} className="border-l-4 border-green-200 pl-4 py-2">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Sitelink {i + 1}</p>
                <p className="text-xs text-gray-700 mb-1"><span className="font-medium">Title:</span> {sl.title}</p>
                <p className="text-xs text-gray-700 mb-1"><span className="font-medium">Desc 1:</span> {sl.desc1}</p>
                <p className="text-xs text-gray-700 mb-1"><span className="font-medium">Desc 2:</span> {sl.desc2}</p>
                <p className="text-xs text-gray-600 font-mono truncate"><span className="font-medium">URL:</span> {sl.url}</p>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Existing Callouts */}
      {callouts.length > 0 && (
        <details className="border border-gray-200 rounded-lg" open={false}>
          <summary className="flex items-center justify-between px-4 py-3 bg-gray-50 cursor-pointer select-none hover:bg-gray-100 font-medium text-sm">
            <span>💬 Callouts ({callouts.length})</span>
            <button
              onClick={(e) => { e.preventDefault(); handleCopy('callouts'); }}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'callouts' ? 'text-green-600 border-green-300' : ''}`}
            >
              {copiedSection === 'callouts' ? '✓' : '📋'}
            </button>
          </summary>
          <div className="p-4 space-y-2">
            {callouts.map((c, i) => (
              <div key={i} className="text-xs text-gray-700 bg-gray-50 px-3 py-2 rounded">
                {c}
              </div>
            ))}
          </div>
        </details>
      )}

      {ads.length === 0 && sitelinks.length === 0 && callouts.length === 0 && (
        <p className="text-sm text-gray-400 italic">No existing ads, sitelinks, or callouts found for this segment.</p>
      )}
    </div>
  );
}
