import { useState } from 'react';

// Character limit helpers
function charColor(text, limit) {
  const len = (text || '').length;
  if (len > limit) return 'text-red-600 font-semibold';
  if (len > limit * 0.9) return 'text-amber-500';
  return 'text-gray-400';
}

function CharCount({ text, limit }) {
  const len = (text || '').length;
  return (
    <span className={`text-xs tabular-nums ${charColor(text, limit)}`}>
      {len}/{limit}
    </span>
  );
}

// Inline editable field
function EditableField({ value, onChange, limit, placeholder, multiline = false }) {
  const [editing, setEditing] = useState(false);

  const cls = `w-full text-sm font-mono bg-transparent outline-none resize-none border-b border-brand-300 py-0.5 ${multiline ? 'min-h-[3rem]' : ''}`;

  if (editing) {
    if (multiline) {
      return (
        <textarea
          autoFocus
          className={cls}
          value={value}
          onChange={e => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
          rows={3}
        />
      );
    }
    return (
      <input
        autoFocus
        type="text"
        className={cls + ' border rounded px-2 py-1'}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') setEditing(false); }}
      />
    );
  }

  return (
    <div
      className="text-sm text-gray-800 cursor-text hover:bg-gray-50 rounded px-1 -mx-1 py-0.5 group relative"
      onClick={() => setEditing(true)}
      title="Click to edit"
    >
      {value || <span className="text-gray-400 italic">{placeholder}</span>}
      <svg xmlns="http://www.w3.org/2000/svg" className="ml-1 h-3 w-3 text-gray-300 group-hover:text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"/></svg>
    </div>
  );
}

// ─── Single Image / Video card ────────────────────────────────────────────────
function SingleImageCard({ variant, onUpdate }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Primary Text</p>
          <CharCount text={variant.primaryText} limit={125} />
        </div>
        <div className="border border-gray-200 rounded-lg p-3 bg-white">
          <EditableField
            value={variant.primaryText}
            onChange={v => onUpdate({ ...variant, primaryText: v })}
            limit={125}
            placeholder="Primary text…"
            multiline
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Recommended: 125 chars · conversational, hooks the reader</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Headline</p>
            <CharCount text={variant.headline} limit={40} />
          </div>
          <div className="border border-gray-200 rounded-lg p-3 bg-white">
            <EditableField
              value={variant.headline}
              onChange={v => onUpdate({ ...variant, headline: v })}
              limit={40}
              placeholder="Headline…"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</p>
            <CharCount text={variant.description} limit={30} />
          </div>
          <div className="border border-gray-200 rounded-lg p-3 bg-white">
            <EditableField
              value={variant.description}
              onChange={v => onUpdate({ ...variant, description: v })}
              limit={30}
              placeholder="Description…"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Story card ───────────────────────────────────────────────────────────────
function StoryCard({ variant, onUpdate }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Primary Text</p>
          <CharCount text={variant.primaryText} limit={125} />
        </div>
        <div className="border border-gray-200 rounded-lg p-3 bg-white">
          <EditableField
            value={variant.primaryText}
            onChange={v => onUpdate({ ...variant, primaryText: v })}
            limit={125}
            placeholder="Overlay text…"
            multiline
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Keep under 80 chars for legibility in Stories/Reels</p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Headline</p>
          <CharCount text={variant.headline} limit={40} />
        </div>
        <div className="border border-gray-200 rounded-lg p-3 bg-white">
          <EditableField
            value={variant.headline}
            onChange={v => onUpdate({ ...variant, headline: v })}
            limit={40}
            placeholder="Bold bottom text…"
          />
        </div>
      </div>
    </div>
  );
}

// ─── Carousel card ────────────────────────────────────────────────────────────
function CarouselCard({ variant, onUpdate }) {
  function updateCard(idx, field, value) {
    const newCards = variant.cards.map((c, i) => i === idx ? { ...c, [field]: value } : c);
    onUpdate({ ...variant, cards: newCards });
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Primary Text</p>
          <CharCount text={variant.primaryText} limit={125} />
        </div>
        <div className="border border-gray-200 rounded-lg p-3 bg-white">
          <EditableField
            value={variant.primaryText}
            onChange={v => onUpdate({ ...variant, primaryText: v })}
            limit={125}
            placeholder="Carousel intro text…"
            multiline
          />
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Cards ({(variant.cards || []).length})
        </p>
        <div className="space-y-3">
          {(variant.cards || []).map((card, idx) => (
            <div key={idx} className="border border-gray-200 rounded-lg p-3 bg-white">
              <p className="text-xs font-medium text-gray-400 mb-2">Card {idx + 1}</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs text-gray-400">Headline</span>
                    <CharCount text={card.headline} limit={40} />
                  </div>
                  <EditableField
                    value={card.headline}
                    onChange={v => updateCard(idx, 'headline', v)}
                    limit={40}
                    placeholder="Card headline…"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs text-gray-400">Description</span>
                    <CharCount text={card.description} limit={20} />
                  </div>
                  <EditableField
                    value={card.description}
                    onChange={v => updateCard(idx, 'description', v)}
                    limit={20}
                    placeholder="Card description…"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main exported component ──────────────────────────────────────────────────
export default function MetaAdCard({ variant, adFormat, onUpdate }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    let text = '';
    if (adFormat === 'META_CAROUSEL') {
      text = [
        `Primary Text: ${variant.primaryText}`,
        `CTA: ${variant.cta}`,
        '',
        ...(variant.cards || []).map((c, i) => `Card ${i + 1}:\n  Headline: ${c.headline}\n  Description: ${c.description}`),
      ].join('\n');
    } else {
      text = [
        `Primary Text: ${variant.primaryText}`,
        `Headline: ${variant.headline}`,
        adFormat !== 'META_STORY' && variant.description ? `Description: ${variant.description}` : null,
        `CTA: ${variant.cta}`,
      ].filter(Boolean).join('\n');
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const formatLabel = adFormat === 'META_CAROUSEL' ? 'Carousel' : adFormat === 'META_STORY' ? 'Story / Reels' : 'Single Image';

  return (
    <div className="card overflow-hidden">
      {/* Card header */}
      <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-gray-900 text-lg">Variant {variant.label}</h3>
          {variant.isNew && (
            <span className="text-xs bg-green-100 text-green-700 border border-green-300 px-2 py-0.5 rounded-full font-semibold">
              NEW
            </span>
          )}
          <span className="text-xs bg-brand-100 text-brand-700 border border-brand-200 px-2 py-0.5 rounded-full">
            {formatLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className={`btn-secondary text-xs flex items-center gap-1.5 ${copied ? 'text-green-600 border-green-300' : ''}`}
          >
{copied ? (
              <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5"/></svg>Copied!</>
            ) : (
              <><svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184"/></svg>Copy</>
            )}
          </button>
        </div>
      </div>

      <div className="p-5">
        {adFormat === 'META_CAROUSEL' && (
          <CarouselCard variant={variant} onUpdate={onUpdate} />
        )}
        {adFormat === 'META_STORY' && (
          <StoryCard variant={variant} onUpdate={onUpdate} />
        )}
        {(!adFormat || adFormat === 'META_SINGLE_IMAGE') && (
          <SingleImageCard variant={variant} onUpdate={onUpdate} />
        )}
      </div>
    </div>
  );
}
