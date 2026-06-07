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
      <span className="ml-1 text-gray-300 group-hover:text-gray-400 text-xs">✎</span>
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
          <span className="text-xs bg-blue-100 text-blue-600 border border-blue-200 px-2 py-0.5 rounded-full">
            {formatLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* CTA badge */}
          <span className="text-xs bg-gray-100 text-gray-600 border border-gray-200 px-2.5 py-1 rounded-full font-medium">
            {variant.cta}
          </span>
          <button
            onClick={handleCopy}
            className={`btn-secondary text-xs flex items-center gap-1.5 ${copied ? 'text-green-600 border-green-300' : ''}`}
          >
            {copied ? '✓ Copied!' : '📋 Copy'}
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
