export function generateCSV(sets, sitelinks, callouts, editedSets = {}, getDisplayValue = null) {
  const lines = [];

  sets.forEach(set => {
    lines.push(`Set ${set.label}`);
    lines.push('');

    // Headlines
    set.headlines.forEach((h, i) => {
      const text = getDisplayValue ? getDisplayValue(set, 'headlines', i, h.text) : h.text;
      lines.push(`${text}|${h.pin}`);
    });
    lines.push('');

    // Long headlines (if present)
    if (set.longHeadlines && set.longHeadlines.length > 0) {
      set.longHeadlines.forEach((h, i) => {
        const text = getDisplayValue ? getDisplayValue(set, 'longHeadlines', i, h.text) : h.text;
        lines.push(`${text}|${h.pin}`);
      });
      lines.push('');
    }

    // Descriptions
    set.descriptions.forEach((d, i) => {
      const text = getDisplayValue ? getDisplayValue(set, 'descriptions', i, d.text) : d.text;
      lines.push(`${text}|${d.pin}`);
    });
    lines.push('');
    lines.push('');
  });

  if (sitelinks && sitelinks.length > 0) {
    lines.push('--- Sitelinks ---');
    lines.push('');
    sitelinks.forEach(sl => {
      lines.push(sl.title);
      lines.push(sl.desc1);
      lines.push(sl.desc2);
      lines.push(sl.url);
      lines.push('');
    });
  }

  if (callouts && callouts.length > 0) {
    lines.push('--- Callouts ---');
    lines.push('');
    callouts.forEach(c => lines.push(c));
  }

  return lines.join('\n');
}

export function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function setToClipboardText(set, getDisplayValue = null) {
  const lines = [];
  lines.push(`Set ${set.label}`);
  lines.push('');
  set.headlines.forEach((h, i) => {
    const text = getDisplayValue ? getDisplayValue(set, 'headlines', i, h.text) : h.text;
    lines.push(text.split('|')[0]);
  });
  lines.push('');
  if (set.longHeadlines && set.longHeadlines.length > 0) {
    set.longHeadlines.forEach((h, i) => {
      const text = getDisplayValue ? getDisplayValue(set, 'longHeadlines', i, h.text) : h.text;
      lines.push(text.split('|')[0]);
    });
    lines.push('');
  }
  set.descriptions.forEach((d, i) => {
    const text = getDisplayValue ? getDisplayValue(set, 'descriptions', i, d.text) : d.text;
    lines.push(text.split('|')[0]);
  });
  return lines.join('\n');
}

export function sitelinkToClipboardText(sitelinks = []) {
  const lines = [];
  sitelinks.forEach((sl, i) => {
    lines.push(`${sl.title}`);
    lines.push(`${sl.desc1}`);
    lines.push(`${sl.desc2}`);
    lines.push(`${sl.url}`);
    if (i < sitelinks.length - 1) lines.push(''); // Blank line between sitelinks
  });
  return lines.join('\n');
}

export function calloutToClipboardText(callouts = []) {
  return callouts.join('\n');
}
