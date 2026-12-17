export const VERSION = '2.0.0';
export const FACTORS = { clarity: 25, lighting: 15, resolution: 15, framing: 20, visibility: 20, background: 5 };
const clamp = n => Math.min(1, Math.max(0, n));
const round = n => Number(n.toFixed(3));
export function measurePixels({ data, width, height }, originalWidth = width, originalHeight = height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 3 || height < 3 || data.length !== width * height * 4) throw new Error('Invalid pixel buffer');
  if (!(originalWidth > 0 && originalHeight > 0)) throw new Error('Invalid image dimensions');
  const gray = new Float64Array(width * height);
  let clipped = 0, black = 0, sum = 0, square = 0;
  for (let i = 0; i < gray.length; i++) {
    const k = i * 4, v = gray[i] = .2126 * data[k] + .7152 * data[k + 1] + .0722 * data[k + 2];
    sum += v; square += v * v; if (v >= 250) clipped++; if (v <= 3) black++;
  }
  const contrast = Math.max(0, square / gray.length - (sum / gray.length) ** 2);
  let lap = 0, lapSq = 0, count = 0;
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const i = y * width + x;
    const v = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
    lap += v; lapSq += v * v; count++;
  }
  const variance = Math.max(0, lapSq / count - (lap / count) ** 2);
  return { width: originalWidth, height: originalHeight, sharpness: round(variance), normalizedDetail: round(variance / Math.max(contrast, 25)), contrast: round(contrast), highlightClipFraction: clipped / gray.length, blackClipFraction: black / gray.length };
}
export function scorePhoto(m, checks) {
  if (!['clear', 'flagged', 'unknown'].includes(checks.safety)) throw new Error('Complete the safety check');
  if (!['yes', 'no', 'unknown'].includes(checks.authenticity)) throw new Error('Complete the authenticity check');
  for (const key of ['width', 'height', 'normalizedDetail', 'highlightClipFraction', 'blackClipFraction', 'backgroundEdgeDensity']) if (!Number.isFinite(m[key]) || m[key] < 0) throw new Error('Invalid measurements');
  if (!m.width || !m.height || !Number.isInteger(m.faceCount) || m.faceCount < 0) throw new Error('Invalid measurements');
  const detected = m.modelStatus === 'ready' && m.faceCount > 0, f = m.face;
  if (detected && (!f || !['width', 'height', 'x', 'y', 'confidence', 'visibleFraction'].every(k => Number.isFinite(f[k])) || f.width <= 0 || f.height <= 0)) throw new Error('Invalid face measurements');
  const facePixels = detected ? Math.min(f.width * m.width, f.height * m.height) : 0;
  const shortSide = Math.min(m.width, m.height), size = detected ? f.height : 0, crop = detected ? clamp(f.visibleFraction) : 0;
  const sizeQuality = size < .18 ? clamp(size / .18) : size <= .65 ? 1 : clamp((1 - size) / .35);
  const raw = {
    clarity: 25 * clamp((m.normalizedDetail - .025) / .35),
    lighting: 15 * (1 - clamp(m.highlightClipFraction * 3 + m.blackClipFraction * 2)),
    resolution: 15 * Math.min(clamp(shortSide / 600), clamp(facePixels / 160)),
    framing: 20 * sizeQuality * (detected ? clamp((f.y + .01) / .045) : 0) * crop,
    visibility: detected ? 20 * crop * (m.faceCount === 1 ? 1 : .3) : 0,
    background: 5 * (1 - clamp((m.backgroundEdgeDensity - .12) / .5))
  };
  const pct = n => `${Math.round(n * 100)}%`;
  const reasons = {
    clarity: `${detected ? 'Detected face' : 'Central fallback'} patch, normalized detail ${m.normalizedDetail.toFixed(3)}. Lower detail can indicate blur; texture, noise and editing can fool this heuristic.`,
    lighting: `Subject patch: ${pct(m.highlightClipFraction)} clipped highlights, ${pct(m.blackClipFraction)} near-black pixels. Average brightness and skin tone are not scored.`,
    resolution: `${m.width} x ${m.height}px; ${detected ? `detected face about ${Math.round(facePixels)}px on its shorter side` : 'face resolution unverified'}. Upscaling cannot restore detail.`,
    framing: detected ? `Face box is ${pct(size)} of image height, with ${pct(Math.max(0, f.y))} top margin and ${pct(crop)} inside the frame. Hair, headwear and full head boundaries are not detected.` : 'No reliable face box: framing cannot be verified.',
    visibility: detected ? `${m.faceCount} face region(s) detected; strongest confidence ${pct(f.confidence)}. Confidence is not proof of unobstructed eyes, identity or safety.` : `Face detection ${m.modelStatus === 'ready' ? 'found no face' : 'unavailable'}; this can be a false negative. Human review required.`,
    background: `Non-face edge density ${pct(m.backgroundEdgeDensity)}. Low-weight texture proxy only; it does not understand objects or judge places.`
  };
  const tips = {
    clarity: 'Retake with a steady camera and focus on the subject. Inspect the original; do not sharpen or upscale just to raise this heuristic.',
    lighting: 'Try soft window light or open shade to retain detail; avoid clipped highlights and crushed shadows.',
    resolution: 'Use the original camera file and move closer if the face is very small. Aim for at least 600px on the image short side and 160px across the face.',
    framing: 'Try a head-and-shoulders crop with breathing room above and beside the head. Preview the final platform crop.',
    visibility: 'Use an unambiguous solo picture for the main photo. Inspect occlusions yourself; the detector does not classify sunglasses or verify identity.',
    background: 'If detail competes with the subject, try a simpler background or different angle. This is optional presentation advice.'
  };
  const factors = Object.entries(raw).map(([key, points]) => ({ key, points: detected ? Number(points.toFixed(1)) : null, maximum: FACTORS[key], source: ['visibility', 'framing'].includes(key) ? 'local face detector + geometry rules' : 'local pixels + explicit heuristic', reason: reasons[key], improvement: tips[key] }));
  // A failed detection must not masquerade as low personal photo quality.
  const score = detected ? Number((factors.reduce((a, b) => a + b.points, 0) / 10).toFixed(1)) : null;
  const hardBlock = checks.safety === 'flagged' || checks.authenticity === 'no';
  const review = checks.safety === 'unknown' || checks.authenticity === 'unknown' || !detected || f.confidence < .7;
  const solo = detected && m.faceCount === 1 && crop >= .95;
  const verdict = hardBlock ? 'Do not use this photo' : review ? 'Review before using' : !solo ? 'Choose an unambiguous solo main photo' : score >= 8 ? 'Suitable as a main photo' : score >= 6 ? 'Improve before using as a main photo' : 'Choose another main photo';
  const improvements = factors.filter(x => x.points !== null && x.points < x.maximum * .85).sort((a, b) => (b.maximum - b.points) - (a.maximum - a.points)).map(x => x.improvement);
  if (hardBlock) improvements.unshift('Do not publish until safety, permission and representativeness concerns are resolved.');
  if (review) improvements.unshift('Review detection and unknown safety or recency/permission checks. A missing detection is not a fact about the person.');
  return { version: VERSION, score, verdict, hardBlock, review, eligibleForRanking: !hardBlock && !review && solo, factors, improvements, projection: 'Address the largest measured losses first, then rerun. This experimental rubric is not calibrated to likes and cannot promise a score or dating outcome.', metrics: m, checks: { ...checks }, limitations: [
    'Photo quality only, never attractiveness, identity, personality or predicted likes.',
    'Local BlazeFace detection locates face boxes and six keypoints; no embeddings, recognition, identity matching or sensitive attributes.',
    'Safety, authenticity, recency, consent, sunglasses and other occlusions need human review. Expression and eye contact are not scored.',
    'Clipping, normalized sharpness, crop and edge-density thresholds are design assumptions, not demographically validated measurements.',
    'Detection errors, noise, textured scenes and editing affect scores. A small reference regression is not an accuracy or fairness study.'
  ] };
}
export function rankReports(reports) {
  return reports.map((r, index) => ({ ...r, originalIndex: index })).sort((a, b) => Number(b.eligibleForRanking) - Number(a.eligibleForRanking) || b.score - a.score || a.originalIndex - b.originalIndex).map((r, i, all) => ({ ...r, rank: r.eligibleForRanking ? 1 + all.slice(0, i).filter(p => p.eligibleForRanking && p.score > r.score).length : null }));
}
export function reportText(r) {
  return ['DatePe | Photo presentation report v' + VERSION, ...(r.fixture ? ['REFERENCE TEST ONLY - not a candidate profile or proof of permission/recency.'] : []), `File: ${r.name || 'Local photo'}`, `Verdict: ${r.verdict}`, `Photo-quality rating: ${r.score === null ? 'Unavailable: face analysis needs review' : r.score + '/10'} (not attractiveness or predicted likes)`, '', 'WHY THIS SCORE', ...r.factors.map(f => `${f.key}: ${f.points === null ? 'not scored' : f.points + '/' + f.maximum} - ${f.reason} [${f.source}]`), '', 'HOW TO IMPROVE', ...r.improvements, r.projection, '', 'LIMITATIONS', ...r.limitations].join('\n');
}
