'use strict';

// Shared NEURIX short-video rules. No external packages or paid services.
const MAX_SCENES = 8;
function sceneCountMention(text) {
  const value = String(text || '');
  const a = value.match(/\b(\d{1,2})\s*(?:scenes?|shots?)\b/i);
  const b = value.match(/\b(?:scenes?|shots?)\s*(?:count\s*)?(?:=|:)?\s*(\d{1,2})\b/i);
  const n = Number((a || b || [])[1]);
  return Number.isInteger(n) && n >= 1 && n <= MAX_SCENES ? n : null;
}
function chooseSceneCount({ idea = '', duration = 20, requested = 'auto', available = Infinity } = {}) {
  const explicitControl = requested !== undefined && requested !== null && String(requested).trim() !== '' && String(requested).toLowerCase() !== 'auto';
  const explicit = explicitControl ? Number(requested) : sceneCountMention(idea);
  if (explicit !== null && explicit !== undefined) {
    if (!Number.isInteger(explicit) || explicit < 1 || explicit > MAX_SCENES) throw new Error('Scene count must be between 1 and 8.');
    if (Number.isFinite(available) && available < explicit) throw new Error('You requested ' + explicit + ' scenes but only ' + available + ' unique video clip(s) are available. Add more distinct clips; NEURIX will not duplicate footage.');
    return { sceneCount: explicit, sceneCountMode: 'exact', requestedSceneCount: explicit };
  }
  const slow = /\b(waterfall|waterfalls|ocean|sea|beach|mountain|mountains|nature|scenic|sunset|sunrise|resort|hotel|spa|quiet|relax|lake|forest|countryside)\b/i.test(String(idea));
  // Calm pacing: choose fewer scenes for scenic/relaxing subjects, and never default to frantic cuts.
  const preferred = slow ? 3 : 4;
  const total = Number.isFinite(available) ? Math.max(1, Math.min(preferred, Math.floor(available))) : preferred;
  return { sceneCount: total, sceneCountMode: 'auto', requestedSceneCount: null };
}
function sourceQuery(idea) {
  return String(idea || '').replace(/\s+/g, ' ').trim().slice(0, 100) + ' cinematic moving camera pan tracking walk-through no featured people -static -tripod -interview';
}
function sourceLinks(idea) {
  const q = sourceQuery(idea);
  const encoded = encodeURIComponent(q);
  return {
    query: q,
    youtube: 'https://www.youtube.com/results?search_query=' + encoded + '+shorts',
    pexels: 'https://www.pexels.com/search/videos/' + encoded + '/',
    pixabay: 'https://pixabay.com/videos/search/' + encoded + '/'
  };
}
module.exports = { sceneCountMention, chooseSceneCount, sourceQuery, sourceLinks, MAX_SCENES };

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]