export const LIMITS = {
  headline: 30,
  description: 90,
  sitelinkTitle: 25,
  sitelinkDesc: 25,
  callout: 25,
};

export function charStatus(text, limit) {
  const len = (text || '').length;
  if (len > limit) return 'over';
  if (len >= limit - 5) return 'close';
  return 'ok';
}

export function charColor(text, limit) {
  const status = charStatus(text, limit);
  if (status === 'over') return 'text-red-600 font-semibold';
  if (status === 'close') return 'text-amber-600';
  return 'text-gray-400';
}
