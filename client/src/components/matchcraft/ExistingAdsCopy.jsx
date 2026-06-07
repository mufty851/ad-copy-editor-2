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
<span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"/></svg>
              Existing Ad Copy ({ads.length} ads)
            </span>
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
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"/></svg>
              Sitelinks ({sitelinks.length})
            </span>
            <button
              onClick={(e) => { e.preventDefault(); handleCopy('sitelinks'); }}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'sitelinks' ? 'text-green-600 border-green-300' : ''}`}
            >
              {copiedSection === 'sitelinks' ? <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>}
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
            <span className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"/></svg>
              Callouts ({callouts.length})
            </span>
            <button
              onClick={(e) => { e.preventDefault(); handleCopy('callouts'); }}
              className={`btn-secondary text-xs flex items-center gap-1.5 ${copiedSection === 'callouts' ? 'text-green-600 border-green-300' : ''}`}
            >
              {copiedSection === 'callouts' ? <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>}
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
