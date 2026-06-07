import { useState, useEffect } from 'react';

export default function BriefForm({ initialKeywords = [], initialLandingPage = '', onGenerate, loading, detectedCampaignType = 'GOOGLE_CONNECT_SEARCH', selectedAds = [] }) {
  const [form, setForm] = useState({
    businessFocus: '',
    campaignFocus: '',
    ctas: '',
    landingPage: initialLandingPage,
    extraKeywords: '',
    numVariants: 1,
    campaignType: detectedCampaignType,
    websiteVerbageLevel: 50,
    includeSitelinks: false,
    sitelinkCount: 4,
    includeCallouts: false,
    calloutCount: 6,
    includeAdCopyHeadlines: '',
    includeAdCopyDescriptions: '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Populate include ad copy fields from selected ads
  useEffect(() => {
    if (selectedAds && selectedAds.length > 0) {
      const allHeadlines = selectedAds.flatMap(ad => ad.headlines || []).join('\n');
      const allDescriptions = selectedAds.flatMap(ad => ad.descriptions || []).join('\n');
      setForm(f => ({
        ...f,
        includeAdCopyHeadlines: allHeadlines,
        includeAdCopyDescriptions: allDescriptions,
      }));
    }
  }, [selectedAds]);

  const allKeywords = [
    ...initialKeywords.map(k => k.text || k),
    ...form.extraKeywords.split('\n').map(s => s.trim()).filter(Boolean),
  ];

  function handleSubmit(e) {
    e.preventDefault();
    onGenerate({ ...form, keywords: allKeywords });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="label">Business Focus <span className="text-gray-400 font-normal">(optional)</span></label>
          <input className="input" value={form.businessFocus} onChange={e => set('businessFocus', e.target.value)} placeholder="e.g. Local plumbing services in Austin TX" />
        </div>
        <div>
          <label className="label">Campaign Focus <span className="text-gray-400 font-normal">(optional)</span></label>
          <input className="input" value={form.campaignFocus} onChange={e => set('campaignFocus', e.target.value)} placeholder="e.g. Emergency drain repair & water heater" />
        </div>
      </div>

      <div>
        <label className="label">CTAs <span className="text-gray-400 font-normal">(optional)</span></label>
        <input className="input" value={form.ctas} onChange={e => set('ctas', e.target.value)} placeholder="e.g. Call Now, Book Online, Get Free Quote" />
      </div>

      <div>
        <label className="label">Landing Page URL</label>
        <input className="input font-mono text-sm" value={form.landingPage} onChange={e => set('landingPage', e.target.value)} placeholder="https://example.com/services" />
      </div>

      <div>
        <label className="label">
          Additional Keywords
          {initialKeywords.length > 0 && <span className="text-gray-400 font-normal ml-1">({initialKeywords.length} pulled from Matchcraft)</span>}
        </label>
        <textarea
          className="input resize-none"
          rows={3}
          value={form.extraKeywords}
          onChange={e => set('extraKeywords', e.target.value)}
          placeholder="Add extra keywords, one per line"
        />
      </div>

      <div>
        <label className="label">Number of Ad Copy Variants</label>
        <div className="flex items-center gap-3">
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              type="button"
              onClick={() => set('numVariants', n)}
              className={`w-10 h-10 rounded-lg border text-sm font-medium transition-colors ${
                form.numVariants === n
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-brand-400'
              }`}
            >
              {n}
            </button>
          ))}
          <span className="text-xs text-gray-400">Set{form.numVariants > 1 ? 's' : ''} of 15 headlines + 4 descriptions</span>
        </div>
      </div>

      <div>
        <label className="label">Campaign Type</label>
        <select
          className="input"
          value={form.campaignType}
          onChange={e => set('campaignType', e.target.value)}
        >
          <option value="GOOGLE_CONNECT_SEARCH">Search — 15 headlines + 4 descriptions</option>
          <option value="GOOGLE_CONNECT_PERFORMANCE_MAX">Performance Max — 15 headlines + 5 long + 5 descriptions</option>
          <option value="GOOGLE_CONNECT_DISPLAY">Display — 5 headlines + 1 long + 5 descriptions</option>
        </select>
      </div>

      <div>
        <label className="label">Website Verbiage Intensity</label>
        <div className="space-y-3">
          <input
            type="range"
            min="0"
            max="100"
            value={form.websiteVerbageLevel}
            onChange={e => set('websiteVerbageLevel', parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
          />
          <div className="flex justify-between items-center">
            <div className="text-xs font-medium text-gray-600">
              {form.websiteVerbageLevel < 33 ? '🔇 Minimal' : form.websiteVerbageLevel < 67 ? '🔉 Medium' : '🔊 Maximum'}
            </div>
            <div className="text-sm text-gray-500">{form.websiteVerbageLevel}%</div>
          </div>
          <p className="text-xs text-gray-500">
            {form.websiteVerbageLevel < 33
              ? 'Focus on product benefits. Minimal "Visit Our Website" language.'
              : form.websiteVerbageLevel < 67
              ? 'Include moderate website verbiage like "Visit Our Website", "Learn More Online".'
              : 'Heavy website/online language: "Explore Online", "Discover Our Site", "Check Us Out".'}
          </p>
        </div>
      </div>

      {/* Toggles */}
      <div className="border border-gray-200 rounded-lg p-4 space-y-4">
        <p className="text-sm font-medium text-gray-700">Additional Assets</p>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700">Sitelinks</p>
              <p className="text-xs text-gray-500">Sitelink titles + 2 description lines each</p>
            </div>
            <div className="flex items-center gap-3 ml-4">
              {form.includeSitelinks && (
                <select className="text-xs border border-gray-300 rounded pl-2 pr-7 py-1.5 bg-white cursor-pointer" value={form.sitelinkCount} onChange={e => set('sitelinkCount', +e.target.value)}>
                  {[2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.includeSitelinks}
                  onChange={() => set('includeSitelinks', !form.includeSitelinks)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-400 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
              </label>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700">Callouts</p>
              <p className="text-xs text-gray-500">Short selling-point phrases (max 25 chars)</p>
            </div>
            <div className="flex items-center gap-3 ml-4">
              {form.includeCallouts && (
                <select className="text-xs border border-gray-300 rounded pl-2 pr-7 py-1.5 bg-white cursor-pointer" value={form.calloutCount} onChange={e => set('calloutCount', +e.target.value)}>
                  {[3,4,5,6,8,10].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
              )}
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.includeCallouts}
                  onChange={() => set('includeCallouts', !form.includeCallouts)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-400 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Include Ad Copy Section */}
      <div className="border border-gray-200 rounded-lg p-4 space-y-3">
        <p className="text-sm font-medium text-gray-700">Include Ad Copy (as must-include examples)</p>
        <div>
          <label className="label text-xs">Headlines <span className="text-gray-400 font-normal">(one per line)</span></label>
          <textarea
            className="input resize-none font-mono text-xs"
            rows={2}
            value={form.includeAdCopyHeadlines}
            onChange={e => set('includeAdCopyHeadlines', e.target.value)}
            placeholder="Headlines to force into generation"
          />
        </div>
        <div>
          <label className="label text-xs">Descriptions <span className="text-gray-400 font-normal">(one per line)</span></label>
          <textarea
            className="input resize-none font-mono text-xs"
            rows={2}
            value={form.includeAdCopyDescriptions}
            onChange={e => set('includeAdCopyDescriptions', e.target.value)}
            placeholder="Descriptions to force into generation"
          />
        </div>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Generating…
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
            {`Generate ${form.numVariants} Ad Copy Set${form.numVariants > 1 ? 's' : ''}`}
          </span>
        )}
      </button>
    </form>
  );
}
