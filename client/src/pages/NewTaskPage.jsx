import { useNavigate } from 'react-router-dom';

export default function NewTaskPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">New Ad Copy Task</h1>
        <p className="text-gray-500">Choose your platform and input method</p>
      </div>

      {/* Google Ads section */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-sm">G</div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Google Ads</h2>
          <div className="flex-1 h-px bg-gray-200" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            onClick={() => navigate('/new/matchcraft')}
            className="card p-7 text-left hover:border-brand-400 hover:shadow-lg transition-all group cursor-pointer"
          >
            <div className="text-3xl mb-3">🔗</div>
            <h3 className="text-base font-bold text-gray-900 group-hover:text-brand-700 mb-2">
              Pull from Matchcraft API
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Connect to Matchcraft to auto-import campaigns, keywords, and sitelinks.
            </p>
            <ul className="text-xs text-gray-400 space-y-1 mb-5">
              <li>✓ Auto-imports existing ad copy</li>
              <li>✓ Pulls keywords per ad group</li>
              <li>✓ Pre-fills landing page URLs</li>
              <li>✓ Pulls sitelinks & callouts</li>
            </ul>
            <span className="btn-primary text-sm inline-block">Get Started →</span>
          </button>

          <button
            onClick={() => navigate('/new/manual')}
            className="card p-7 text-left hover:border-brand-400 hover:shadow-lg transition-all group cursor-pointer"
          >
            <div className="text-3xl mb-3">✏️</div>
            <h3 className="text-base font-bold text-gray-900 group-hover:text-brand-700 mb-2">
              Manual Entry
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Manually enter your brief, existing ads, and keywords — no API needed.
            </p>
            <ul className="text-xs text-gray-400 space-y-1 mb-5">
              <li>✓ No API credentials required</li>
              <li>✓ Paste existing copy as reference</li>
              <li>✓ Search, PMax, and Display</li>
              <li>✓ Sitelinks & callouts included</li>
            </ul>
            <span className="btn-secondary text-sm inline-block">Get Started →</span>
          </button>
        </div>
      </div>

      {/* Meta Ads section */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">f</div>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Meta Ads</h2>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <button
          onClick={() => navigate('/new/meta')}
          className="card p-7 text-left w-full hover:border-brand-400 hover:shadow-lg transition-all group cursor-pointer"
        >
          <div className="flex items-start gap-5">
            <div className="text-3xl mt-0.5">📱</div>
            <div className="flex-1">
              <h3 className="text-base font-bold text-gray-900 group-hover:text-brand-700 mb-2">
                Meta Ad Copy
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Generate Facebook and Instagram ad copy for Single Image/Video, Carousel, and Story/Reels formats.
              </p>
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  { icon: '🖼️', label: 'Single Image / Video', sub: 'Primary Text · Headline · Description' },
                  { icon: '🎠', label: 'Carousel', sub: '3–5 cards, each with Headline + Description' },
                  { icon: '📲', label: 'Story & Reels', sub: 'Full-screen vertical, punchy copy' },
                ].map(f => (
                  <div key={f.label} className="bg-gray-50 border border-gray-100 rounded-lg p-3">
                    <div className="text-lg mb-1">{f.icon}</div>
                    <p className="text-xs font-semibold text-gray-700">{f.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{f.sub}</p>
                  </div>
                ))}
              </div>
              <span className="btn-secondary text-sm inline-block">Get Started →</span>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
