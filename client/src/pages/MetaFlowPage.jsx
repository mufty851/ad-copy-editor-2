import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const META_CTA_OPTIONS = [
  'Learn More', 'Shop Now', 'Sign Up', 'Get Quote',
  'Book Now', 'Contact Us', 'Watch More', 'Apply Now',
  'Download', 'Get Offer',
];

const OBJECTIVES = ['Awareness', 'Traffic', 'Engagement', 'Leads', 'Sales'];
const TONES = ['Professional', 'Friendly', 'Urgent', 'Inspirational', 'Humorous'];
const FORMAT_ICONS = {
  META_SINGLE_IMAGE: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  ),
  META_CAROUSEL: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 4.5v15m6-15v15m-10.875 0h15.75c.621 0 1.125-.504 1.125-1.125V5.625c0-.621-.504-1.125-1.125-1.125H4.125C3.504 4.5 3 5.004 3 5.625v12.75c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  ),
  META_STORY: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18h3" />
    </svg>
  ),
};

const AD_FORMATS = [
  {
    id: 'META_SINGLE_IMAGE',
    label: 'Single Image / Video',
    desc: 'One image or video with Primary Text, Headline, and Description. Most versatile format.',
  },
  {
    id: 'META_CAROUSEL',
    label: 'Carousel',
    desc: '3–5 scrollable cards, each with its own Headline and Description. Great for multiple products or steps.',
  },
  {
    id: 'META_STORY',
    label: 'Story & Reels',
    desc: 'Full-screen vertical format. Short, punchy copy optimised for Stories and Reels placements.',
  },
];

export default function MetaFlowPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const adaptFromId = searchParams.get('from');

  const [form, setForm] = useState({
    businessFocus: '',
    campaignFocus: '',
    audience: '',
    landingPage: '',
    objective: 'Traffic',
    tone: 'Professional',
    cta: 'Learn More',
    adFormat: 'META_SINGLE_IMAGE',
    cardsPerCarousel: 3,
    numVariants: 1,
  });

  const [adaptSource, setAdaptSource] = useState(null); // { name, googleCopy }
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const set = (k, v) => { setIsDirty(true); setForm(f => ({ ...f, [k]: v })); };

  // Warn on browser refresh / tab close when form is dirty
  useEffect(() => {
    if (!isDirty) return;
    const handler = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // ── "Adapt from Google" mode ───────────────────────────────────────────────
  useEffect(() => {
    if (!adaptFromId) return;
    fetch(`/api/history/${adaptFromId}`)
      .then(r => r.json())
      .then(task => {
        const brief = task.brief_json ? JSON.parse(task.brief_json) : {};
        setForm(f => ({
          ...f,
          businessFocus: brief.business_focus || task.segment_name || '',
          campaignFocus: brief.campaign_focus || '',
        }));

        // Extract Google copy as reference
        const output = task.output || {};
        const sets = output.sets || [];
        const lines = [];
        sets.forEach(s => {
          (s.headlines || []).forEach(h => lines.push(`H: ${h.text}`));
          (s.descriptions || []).forEach(d => lines.push(`D: ${d.text}`));
        });

        setAdaptSource({
          name: task.segment_name || 'Google task',
          googleCopy: lines.join('\n'),
        });
      })
      .catch(() => {/* ignore — adapt fields stay empty */});
  }, [adaptFromId]);

  // ── Submit ─────────────────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setGenerating(true);
    setError('');

    try {
      const body = {
        businessFocus: form.businessFocus,
        campaignFocus: form.campaignFocus,
        audience: form.audience,
        landingPage: form.landingPage || undefined,
        objective: form.objective,
        tone: form.tone,
        cta: form.cta,
        adFormat: form.adFormat,
        cardsPerCarousel: form.cardsPerCarousel,
        numVariants: form.numVariants,
        existingGoogleCopy: adaptSource?.googleCopy || undefined,
      };

      const genRes = await fetch('/api/generate/meta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const genData = await genRes.json();
      if (!genData.success) { setError(genData.error || 'Generation failed.'); return; }

      const histRes = await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow_type: 'manual',
          segment_name: form.businessFocus || 'Meta Ad',
          campaign_type: form.adFormat,
          business_focus: form.businessFocus,
          campaign_focus: form.campaignFocus,
          num_variants: form.numVariants,
          output: genData.output,
          brief_json: JSON.stringify({
            businessFocus: form.businessFocus,
            campaignFocus: form.campaignFocus,
            audience: form.audience,
            landingPage: form.landingPage || null,
            objective: form.objective,
            tone: form.tone,
            cta: form.cta,
            adFormat: form.adFormat,
            cardsPerCarousel: form.cardsPerCarousel,
          }),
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
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/new')} className="text-gray-400 hover:text-brand-700 flex items-center gap-1 text-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
          Back
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Meta Ads</h1>
          {adaptSource && (
            <p className="text-xs text-brand-700 mt-0.5">
              Adapting from Google: <span className="font-medium">{adaptSource.name}</span>
            </p>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* Ad Format picker */}
        <div className="card p-5">
          <label className="label mb-3">Ad Format</label>
          <div className="grid grid-cols-1 gap-3">
            {AD_FORMATS.map(fmt => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => set('adFormat', fmt.id)}
                className={`flex items-start gap-3 p-3 rounded-lg border-2 text-left transition-colors ${
                  form.adFormat === fmt.id
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-gray-200 hover:border-brand-300'
                }`}
              >
                <span className={`mt-0.5 flex-shrink-0 ${form.adFormat === fmt.id ? 'text-brand-600' : 'text-gray-400'}`}>{FORMAT_ICONS[fmt.id]}</span>
                <div>
                  <p className={`text-sm font-semibold ${form.adFormat === fmt.id ? 'text-brand-700' : 'text-gray-900'}`}>
                    {fmt.label}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">{fmt.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Carousel card count */}
          {form.adFormat === 'META_CAROUSEL' && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <label className="label mb-2">Cards per carousel</label>
              <div className="flex items-center gap-2">
                {[3, 4, 5].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => set('cardsPerCarousel', n)}
                    className={`w-12 h-10 rounded-lg border text-sm font-medium transition-colors ${
                      form.cardsPerCarousel === n
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Business brief */}
        <div className="card p-5 space-y-4">
          <p className="text-sm font-semibold text-gray-700">Campaign Brief</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Business Focus</label>
              <input
                className="input"
                value={form.businessFocus}
                onChange={e => set('businessFocus', e.target.value)}
                placeholder="e.g. Local plumbing services in Austin TX"
                required
              />
            </div>
            <div>
              <label className="label">Campaign Focus / Offer</label>
              <input
                className="input"
                value={form.campaignFocus}
                onChange={e => set('campaignFocus', e.target.value)}
                placeholder="e.g. Summer drain cleaning special — $49"
              />
            </div>
          </div>

          <div>
            <label className="label">Target Audience</label>
            <textarea
              className="input resize-none"
              rows={2}
              value={form.audience}
              onChange={e => set('audience', e.target.value)}
              placeholder="e.g. Homeowners aged 30–55 in suburban areas worried about plumbing emergencies"
            />
          </div>

          <div>
            <label className="label">
              Landing Page URL <span className="text-gray-400 font-normal">(optional — the AI agent will read the page for messaging ideas)</span>
            </label>
            <input
              className="input font-mono text-sm"
              type="url"
              value={form.landingPage}
              onChange={e => set('landingPage', e.target.value)}
              placeholder="https://example.com/your-offer"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Objective</label>
              <select className="input pr-8" value={form.objective} onChange={e => set('objective', e.target.value)}>
                {OBJECTIVES.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tone</label>
              <select className="input pr-8" value={form.tone} onChange={e => set('tone', e.target.value)}>
                {TONES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Call to Action</label>
              <select className="input pr-8" value={form.cta} onChange={e => set('cta', e.target.value)}>
                {META_CTA_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Variants */}
        <div className="card p-5">
          <label className="label mb-2">Number of Variants</label>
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
            <span className="text-xs text-gray-400">
              Each variant has a distinct messaging angle
            </span>
          </div>
        </div>

        {/* Adapt notice */}
        {adaptSource && (
          <div className="bg-brand-50 border border-brand-200 rounded-lg px-4 py-3 text-sm text-brand-800">
            <span className="font-semibold">Adapting from Google:</span> existing headlines and descriptions will be used as reference copy. The AI agent will rewrite them in Meta's conversational style.
          </div>
        )}

        <button
          type="submit"
          disabled={generating || !form.businessFocus}
          className="btn-primary w-full py-3 text-base"
        >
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
              {`Generate ${form.numVariants} Meta Variant${form.numVariants > 1 ? 's' : ''}`}
            </span>
          )}
        </button>
      </form>
    </div>
  );
}
