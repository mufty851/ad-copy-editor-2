import { useNavigate } from 'react-router-dom';

export default function NewTaskPage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">New Ad Copy Task</h1>
        <p className="text-gray-500">Choose how you want to provide your campaign data</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <button
          onClick={() => navigate('/new/matchcraft')}
          className="card p-8 text-left hover:border-brand-400 hover:shadow-lg transition-all group cursor-pointer"
        >
          <div className="text-4xl mb-4">🔗</div>
          <h2 className="text-lg font-bold text-gray-900 group-hover:text-brand-700 mb-2">
            Pull from Matchcraft API
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Connect to your Matchcraft account to automatically pull existing campaigns, ads, keywords, and sitelinks as context.
          </p>
          <ul className="text-xs text-gray-400 space-y-1">
            <li>✓ Auto-imports existing ad copy</li>
            <li>✓ Pulls keywords per ad group</li>
            <li>✓ Pre-fills landing page URLs</li>
            <li>✓ Pulls sitelinks & callouts</li>
          </ul>
          <div className="mt-6">
            <span className="btn-primary inline-block">Get Started →</span>
          </div>
        </button>

        <button
          onClick={() => navigate('/new/manual')}
          className="card p-8 text-left hover:border-brand-400 hover:shadow-lg transition-all group cursor-pointer"
        >
          <div className="text-4xl mb-4">✏️</div>
          <h2 className="text-lg font-bold text-gray-900 group-hover:text-brand-700 mb-2">
            Manual Entry
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            Manually enter your campaign brief, existing ads for reference, keywords, and landing page — no API access needed.
          </p>
          <ul className="text-xs text-gray-400 space-y-1">
            <li>✓ No API credentials required</li>
            <li>✓ Paste existing copy as reference</li>
            <li>✓ Add your own keywords</li>
            <li>✓ Full control over inputs</li>
          </ul>
          <div className="mt-6">
            <span className="btn-secondary inline-block">Get Started →</span>
          </div>
        </button>
      </div>
    </div>
  );
}
