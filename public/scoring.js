export const VERSION = '1.0.0';
export const FACTORS = { clarity: 25, lighting: 20, resolution: 15, framing: 15, visibility: 20, background: 5 };
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

// Central-crop sharpness is advisory: texture and camera processing can fool it.
export function measurePixels({ data, width, height }, originalWidth = width, originalHeight = height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || data.length !== width * height * 4) throw new Error('Invalid pixel buffer');
  if (!(originalWidth > 0 && originalHeight > 0)) throw new Error('Invalid image dimensions');
  const gray = new Float64Array(width * height);
  let clipped = 0, transparent = 0;
  for (let i = 0; i < gray.length; i++) {
    const k = i * 4;
    gray[i] = .2126 * data[k] + .7152 * data[k + 1] + .0722 * data[k + 2];
    if (data[k + 3] < 250) transparent++;
    if (gray[i] >= 252) clipped++;
  }
  let sum = 0, sumSq = 0, count = 0;
  const x0 = Math.max(1, Math.floor(width * .2)), x1 = Math.min(width - 1, Math.ceil(width * .8));
  const y0 = Math.max(1, Math.floor(height * .15)), y1 = Math.min(height - 1, Math.ceil(height * .85));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * width + x;
    const v = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
    sum += v; sumSq += v * v; count++;
  }
  const variance = count ? Math.max(0, sumSq / count - (sum / count) ** 2) : 0;
  return { width: originalWidth, height: originalHeight, sharpness: Math.round(variance * 100) / 100, highlightClipFraction: clipped / gray.length, transparentFraction: transparent / gray.length };
}

export function scorePhoto(metrics, checks) {
  for (const k of ['clarity', 'lighting', 'framing', 'visibility', 'background']) {
    if (!['good', 'partial', 'poor'].includes(checks[k])) throw new Error(`Complete the ${k} check`);
  }
  if (!['clear', 'flagged', 'unknown'].includes(checks.safety)) throw new Error('Complete the safety check');
  if (!['yes', 'no', 'unknown'].includes(checks.authenticity)) throw new Error('Complete the authenticity check');
  if (!(metrics.width > 0 && metrics.height > 0) || !Number.isFinite(metrics.sharpness) || !Number.isFinite(metrics.highlightClipFraction)) throw new Error('Invalid measurements');
  const quality = { good: 1, partial: .6, poor: .2 };
  const minSide = Math.min(metrics.width, metrics.height);
  const resolution = minSide >= 800 ? 1 : minSide >= 500 ? .8 : minSide >= 300 ? .5 : .2;
  const sharpness = clamp(Math.log1p(Math.max(0, metrics.sharpness)) / Math.log(301));
  const clipping = 1 - clamp(metrics.highlightClipFraction * 2);
  const raw = {
    clarity: 20 * quality[checks.clarity] + 5 * sharpness,
    lighting: 15 * quality[checks.lighting] + 5 * clipping,
    resolution: 15 * resolution,
    framing: 15 * quality[checks.framing],
    visibility: 20 * quality[checks.visibility],
    background: 5 * quality[checks.background]
  };
  const descriptions = {
    clarity: ['Subject detail is clear in the reviewer check.', 'Some subject detail is soft.', 'Important subject detail is not clear.'],
    lighting: ['The subject is evenly lit in the reviewer check.', 'Some useful subject detail is lost in light or shadow.', 'Lighting makes the subject difficult to see.'],
    framing: ['The subject has comfortable headroom and a useful crop.', 'The crop could give the subject more room.', 'The subject is too small or important detail is cropped.'],
    visibility: ['A solo subject is clearly visible.', 'There is some occlusion or ambiguity about the main subject.', 'The subject is hidden or not distinguishable in a group.'],
    background: ['The background supports a clear subject.', 'Some background details compete for attention.', 'The background strongly distracts from the subject.']
  };
  const tips = {
    clarity: 'Retake with a steady camera, clean lens and focus on the subject; inspect the full-size image.',
    lighting: 'Face soft window light or open shade; avoid a bright light source directly behind the subject.',
    resolution: 'Use the original camera file, ideally at least 800 pixels on the shorter side; do not upscale a screenshot.',
    framing: 'Try a vertical head-and-shoulders crop with headroom. Keep essential detail inside the centre crop.',
    visibility: 'Choose an unambiguous solo photo. If comfortable, use another picture with fewer occlusions; no identity verification is required.',
    background: 'Move to a simpler background or change the angle so clutter does not overlap the subject.'
  };
  const factors = Object.entries(raw).map(([key, points]) => ({ key, points: Number(points.toFixed(1)), maximum: FACTORS[key], source: key === 'resolution' ? 'measured dimensions' : ['clarity', 'lighting'].includes(key) ? 'reviewer check + low-weight image heuristic' : 'reviewer check', reason: key === 'resolution' ? `${metrics.width} x ${metrics.height} pixels; shorter side ${minSide}px.` : descriptions[key][{ good: 0, partial: 1, poor: 2 }[checks[key]]], improvement: tips[key] }));
  const score = Number((Object.values(raw).reduce((a, b) => a + b, 0) / 10).toFixed(1));
  const hardBlock = checks.safety === 'flagged' || checks.authenticity === 'no';
  const review = checks.safety === 'unknown' || checks.authenticity === 'unknown';
  let verdict = hardBlock ? 'Do not use this photo' : review ? 'Review before using' : score >= 8 && checks.visibility === 'good' ? 'Suitable as a main photo' : score >= 6 && checks.visibility !== 'poor' ? 'Improve before using as a main photo' : 'Choose another main photo';
  const improvements = factors.filter(f => f.points < f.maximum * .85).sort((a, b) => (b.maximum - b.points) - (a.maximum - a.points)).map(f => f.improvement);
  if (checks.safety === 'flagged') improvements.unshift('Do not publish. Replace material containing a safety concern, private information or people without permission.');
  if (checks.authenticity === 'no') improvements.unshift('Choose a current, representative photo that you have permission to use.');
  if (review) improvements.unshift('Resolve the unknown safety or recency/permission check before publication.');
  return { version: VERSION, score, verdict, hardBlock, review, eligibleForRanking: !hardBlock && !review, factors, improvements, projection: !hardBlock && !review && score < 8 ? 'Address the largest point losses first. An 8/10 rubric score is a target, not a promised outcome or match probability.' : 'Keep the original and recheck any crop or edit.', metrics, checks: { ...checks }, limitations: [
    'This is a transparent photo-presentation rubric, not attractiveness, personality or predicted likes.',
    'Semantic checks are supplied by the reviewer, not automatically detected by a model.',
    'No identity, age, gender, ethnicity, health or other sensitive attributes are inferred.',
    'Sharpness and clipping are approximate. Skin tone, expression, eye contact, disability, assistive devices and cultural dress are not scored.',
    'Authenticity, recency and safety are not provable from pixels. This is not production moderation.'
  ] };
}

export function rankReports(reports) {
  return reports.map((r, index) => ({ ...r, originalIndex: index })).sort((a, b) => Number(b.eligibleForRanking) - Number(a.eligibleForRanking) || b.score - a.score || a.originalIndex - b.originalIndex).map((r, i, all) => ({ ...r, rank: r.eligibleForRanking ? 1 + all.slice(0, i).filter(p => p.eligibleForRanking && p.score > r.score).length : null }));
}

export function reportText(report) {
  return [`DatePe | Photo presentation report`, ...(report.fixture ? ['SYNTHETIC TEST FIXTURE ONLY - not a real-photo evaluation or submission-ready sample.'] : []), `File: ${report.name || 'Local photo'}`, `Verdict: ${report.verdict}`, `Photo-quality rating: ${report.score}/10 (not attractiveness or predicted likes)`, '', 'WHY THIS SCORE', ...report.factors.map(f => `${f.key}: ${f.points}/${f.maximum} - ${f.reason} [${f.source}]`), '', 'HOW TO IMPROVE', ...(report.improvements.length ? report.improvements : ['No major deductions. Recheck the original at full size.']), report.projection, '', 'LIMITATIONS', ...report.limitations].join('\n');
}
