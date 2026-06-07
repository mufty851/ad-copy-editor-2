import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const IconMatchcraft = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
  </svg>
);

const IconManual = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
  </svg>
);

const IconMeta = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.4}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18h3" />
  </svg>
);

const CheckIcon = ({ active }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={`h-3 w-3 flex-shrink-0 mt-0.5 ${active ? 'text-brand-500' : 'text-gray-300'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

const OPTIONS = [
  {
    id: 'matchcraft',
    path: '/new/matchcraft',
    Icon: IconMatchcraft,
    label: 'Matchcraft API',
    platform: 'Google Ads',
    platformColor: 'text-brand-700 bg-brand-50 border-brand-200',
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
    Icon: IconManual,
    label: 'Manual Entry',
    platform: 'Google Ads',
    platformColor: 'text-brand-700 bg-brand-50 border-brand-200',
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
    Icon: IconMeta,
    label: 'Meta Ads',
    platform: 'Meta',
    platformColor: 'text-gray-600 bg-gray-50 border-gray-200',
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 items-stretch">
        {OPTIONS.map(opt => (
          <button
            key={opt.id}
            onClick={() => setSelected(opt.id)}
            className={`text-left rounded-xl border-2 p-5 transition-all cursor-pointer flex flex-col ${
              selected === opt.id
                ? 'border-brand-500 bg-brand-50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-brand-300 hover:shadow-sm'
            }`}
          >
            {/* Platform badge */}
            <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border mb-3 ${opt.platformColor}`}>
              {opt.platform}
            </span>

            <div className="mb-3">
              <opt.Icon />
            </div>

            <h3 className={`text-sm font-bold mb-1.5 ${selected === opt.id ? 'text-brand-700' : 'text-gray-900'}`}>
              {opt.label}
            </h3>

            <p className="text-xs text-gray-500 mb-3 leading-relaxed">{opt.desc}</p>

            <ul className="space-y-1 flex-1">
              {opt.bullets.map(b => (
                <li key={b} className="text-xs text-gray-400 flex items-start gap-1.5">
                  <CheckIcon active={selected === opt.id} />
                  {b}
                </li>
              ))}
            </ul>

            {/* Selected indicator — always rendered to hold height, visibility toggled */}
            <div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-600 transition-opacity ${selected === opt.id ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              <span className="w-4 h-4 rounded-full bg-brand-600 text-white flex items-center justify-center flex-shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </span>
              Selected
            </div>
          </button>
        ))}
      </div>

      {/* Proceed button */}
      <div className="flex justify-center">
        <button
          onClick={() => navigate(option.path)}
          className="btn-primary px-10 py-3 text-base flex items-center gap-2"
        >
          Proceed
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
