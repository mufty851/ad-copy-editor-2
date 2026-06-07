import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ManualFlowPage() {
  const navigate = useNavigate();
  const [isDirty, setIsDirty] = useState(false);
  const [form, setForm] = useState({
    businessFocus: '',
    campaignFocus: '',
    ctas: '',
    landingPage: '',
    existingAds: '',
    keywords: '',
    numVariants: 1,
    campaignType: 'GOOGLE_CONNECT_SEARCH',
    includeSitelinks: false,
    sitelinkCount: 4,
    includeCallouts: false,
    calloutCount: 6,
    includeAdCopyHeadlines: '',
    includeAdCopyDescriptions: '',
  });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => { setIsDirty(true); setForm(f => ({ ...f, [k]: v })); };

  // Warn on browser refresh / tab close when form is dirty
  useEffect(() => {
    if (!isDirty) return;
    const handler = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  async function handleSubmit(e) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const keywords = form.keywords.split('\n').map(s => s.trim()).filter(Boolean);
      const includeHeadlines = form.includeAdCopyHeadlines.split('\n').map(s => s.trim()).filter(Boolean);
      const includeDescriptions = form.includeAdCopyDescriptions.split('\n').map(s => s.trim()).filter(Boolean);

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessFocus: form.businessFocus,
          campaignFocus: form.campaignFocus,
          ctas: form.ctas,
          landingPage: form.landingPage,
          existingAds: form.existingAds,
          keywords,
          numVariants: form.numVariants,
          campaignType: form.campaignType,
          includeSitelinks: form.includeSitelinks,
          sitelinkCount: form.sitelinkCount,
          includeCallouts: form.includeCallouts,
          calloutCount: form.calloutCount,
          includeHeadlines,
          includeDescriptions,
        }),
      });
      const data = await res.json();
      if (!data.success) { setError(data.error || 'Generation failed.'); return; }

      const histRes = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow_type: 'manual',
          segment_name: form.businessFocus || 'Manual Entry',
          campaign_type: form.campaignType,
          business_focus: form.businessFocus,
          campaign_focus: form.campaignFocus,
          ctas: form.ctas,
          landing_page: form.landingPage,
          keywords,
          num_variants: form.numVariants,
          output: data.output,
        }),
      });
      const hist = await histRes.json();
      setIsDirty(false); // clear guard before navigating
      navigate(`/output/${hist.id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/new')} className="text-gray-400 hover:text-brand-700 flex items-center gap-1 text-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
          Back
        </button>
        <h1 className="text-xl font-bold text-gray-900">Manual Entry</h1>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Business Focus</label>
            <input className="input" value={form.businessFocus} onChange={e => set('businessFocus', e.target.value)} placeholder="e.g. Local plumbing services in Austin TX" />
          </div>
          <div>
            <label className="label">Campaign Focus</label>
            <input className="input" value={form.campaignFocus} onChange={e => set('campaignFocus', e.target.value)} placeholder="e.g. Emergency drain repair" />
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
          <label className="label">Existing Ad Copy <span className="text-gray-400 font-normal">(optional — used as reference)</span></label>
          <textarea
            className="input resize-none font-mono text-xs"
            rows={5}
            value={form.existingAds}
            onChange={e => set('existingAds', e.target.value)}
            placeholder="Paste existing headlines and descriptions here, one per line…"
          />
        </div>

        <div>
          <label className="label">Keywords <span className="text-gray-400 font-normal">(one per line)</span></label>
          <textarea
            className="input resize-none"
            rows={4}
            value={form.keywords}
            onChange={e => set('keywords', e.target.value)}
            placeholder="plumber austin&#10;emergency plumbing&#10;drain repair near me"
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
            <span className="text-xs text-gray-400">Sets (15 headlines + 4 descriptions each)</span>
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

        {/* Asset toggles */}
        <div className="border border-gray-200 rounded-lg p-4 space-y-3">
          <p className="text-sm font-medium text-gray-700">Additional Assets</p>
          {[
            { key: 'Sitelinks', toggle: 'includeSitelinks', count: 'sitelinkCount', opts: [2,3,4,5,6], desc: 'Sitelink titles + 2 description lines' },
            { key: 'Callouts', toggle: 'includeCallouts', count: 'calloutCount', opts: [3,4,5,6,8,10], desc: 'Short phrases (max 25 chars)' },
          ].map(({ key, toggle, count, opts, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-700">{key}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
              <div className="flex items-center gap-3">
                {form[toggle] && (
                  <select className="text-sm border border-gray-300 rounded pl-2 pr-7 py-1 cursor-pointer" value={form[count]} onChange={e => set(count, +e.target.value)}>
                    {opts.map(n => <option key={n} value={n}>{n} {key.toLowerCase()}</option>)}
                  </select>
                )}
                <button type="button" onClick={() => set(toggle, !form[toggle])}
                  className={`w-12 h-6 rounded-full transition-colors relative flex items-center ${form[toggle] ? 'bg-brand-600' : 'bg-gray-300'}`}>
                  <span className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${form[toggle] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                </button>
              </div>
            </div>
          ))}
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

        <button type="submit" disabled={generating} className="btn-primary w-full py-3 text-base">
          {generating ? (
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
    </div>
  );
}
