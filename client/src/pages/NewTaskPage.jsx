import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const OPTIONS = [
  {
    id: 'matchcraft',
    path: '/new/matchcraft',
    icon: '🔗',
    label: 'Matchcraft API',
    platform: 'Google Ads',
    platformColor: 'text-blue-600 bg-blue-50 border-blue-100',
    desc: 'Auto-import campaigns, keywords, and sitelinks directly from your Matchcraft account.',
    bullets: [
      'Pulls existing ad copy as reference',
      'Keywords pulled per ad group',
      'Pre-fills landing page URLs',
      'Sitelinks & callouts included',
    ],
  },
  {
    id: 'manual',
    path: '/new/manual',
    icon: '✏️',
    label: 'Manual Entry',
    platform: 'Google Ads',
    platformColor: 'text-blue-600 bg-blue-50 border-blue-100',
    desc: 'Fill in the campaign brief yourself — no API credentials needed.',
    bullets: [
      'No API credentials required',
      'Paste existing copy as reference',
      'Search, PMax & Display formats',
      'Sitelinks & callouts included',
    ],
  },
  {
    id: 'meta',
    path: '/new/meta',
    icon: '📱',
    label: 'Meta Ads',
    platform: 'Meta',
    platformColor: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    desc: 'Generate Facebook & Instagram ad copy for feed, carousel, and story placements.',
    bullets: [
      'Single Image / Video format',
      'Carousel with 3–5 cards',
      'Story & Reels format',
      'Multiple variants per generate',
    ],
  },
];

export default function NewTaskPage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState('manual');

  const option = OPTIONS.find(o => o.id === selected);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">New Ad Copy Task</h1>
        <p className="text-gray-500">Select a workflow to get started</p>
      </div>

      {/* Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setSelected(opt.id)}
            className={`text-left rounded-xl border-2 p-5 transition-all cursor-pointer ${
              selected === opt.id
                ? 'border-brand-500 bg-brand-50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-brand-300 hover:shadow-sm'
            }`}
          >
            {/* Platform badge */}
            <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border mb-3 ${opt.platformColor}`}>
              {opt.platform}
            </span>

            <div className="text-2xl mb-2">{opt.icon}</div>

            <h3 className={`text-sm font-bold mb-1.5 ${selected === opt.id ? 'text-brand-700' : 'text-gray-900'}`}>
              {opt.label}
            </h3>

            <p className="text-xs text-gray-500 mb-3 leading-relaxed">{opt.desc}</p>

            <ul className="space-y-1">
              {opt.bullets.map(b => (
                <li key={b} className="text-xs text-gray-400 flex items-start gap-1.5">
                  <span className={`mt-0.5 flex-shrink-0 ${selected === opt.id ? 'text-brand-400' : ''}`}>✓</span>
                  {b}
                </li>
              ))}
            </ul>

            {/* Selected indicator */}
            {selected === opt.id && (
              <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-600">
                <span className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center text-[10px]">✓</span>
                Selected
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Proceed button */}
      <div className="flex justify-center">
        <button
          onClick={() => navigate(option.path)}
          className="btn-primary px-10 py-3 text-base"
        >
          Proceed with {option.label} →
        </button>
      </div>
    </div>
  );
}
