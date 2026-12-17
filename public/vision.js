import { FaceDetector, FilesetResolver } from './vendor/mediapipe/vision_bundle.mjs';
import { measurePixels } from './scoring.js';
let detectorPromise;
function detector() {
  if (!detectorPromise) detectorPromise = FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm').then(vision => FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: '/models/blaze_face_short_range.tflite', delegate: 'CPU' },
    runningMode: 'IMAGE', minDetectionConfidence: .65, minSuppressionThreshold: .3
  })).catch(error => { detectorPromise = null; throw error; });
  return detectorPromise;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export async function analyzeBitmap(bitmap) {
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const input = canvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const ctx = input.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, input.width, input.height); ctx.drawImage(bitmap, 0, 0, input.width, input.height);
  let detections = [], modelStatus = 'ready';
  try { detections = (await detector()).detect(input).detections; } catch { modelStatus = 'unavailable'; }
  detections.sort((a, b) => b.categories[0].score - a.categories[0].score);
  const d = detections[0], b = d?.boundingBox;
  let face = null;
  if (b) {
    const x = b.originX / input.width, y = b.originY / input.height, width = b.width / input.width, height = b.height / input.height;
    const vw = Math.max(0, Math.min(1, x + width) - Math.max(0, x)), vh = Math.max(0, Math.min(1, y + height) - Math.max(0, y));
    face = { x, y, width, height, confidence: d.categories[0].score, visibleFraction: Math.min(1, vw * vh / (width * height)) };
  }
  const region = face || { x: .25, y: .2, width: .5, height: .6 };
  const x = Math.max(0, region.x), y = Math.max(0, region.y), w = Math.max(.01, Math.min(1, region.x + region.width) - x), h = Math.max(.01, Math.min(1, region.y + region.height) - y);
  const patch = canvas(64, 64), p = patch.getContext('2d', { willReadFrequently: true });
  p.drawImage(input, x * input.width, y * input.height, w * input.width, h * input.height, 0, 0, 64, 64);
  const metrics = measurePixels(p.getImageData(0, 0, 64, 64), bitmap.width, bitmap.height);
  const bg = canvas(64, 64), bc = bg.getContext('2d', { willReadFrequently: true }); bc.drawImage(input, 0, 0, 64, 64);
  const pixels = bc.getImageData(0, 0, 64, 64);
  let edges = 0, count = 0;
  const lum = (xx, yy) => { const i = (yy * 64 + xx) * 4; return .2126 * pixels.data[i] + .7152 * pixels.data[i + 1] + .0722 * pixels.data[i + 2]; };
  // Keep subject texture out of the low-weight background proxy.
  for (let yy = 1; yy < 63; yy++) for (let xx = 1; xx < 63; xx++) {
    if (xx / 64 >= x && xx / 64 <= x + w && yy / 64 >= y && yy / 64 <= y + h) continue;
    count++; if (Math.abs(lum(xx + 1, yy) - lum(xx - 1, yy)) + Math.abs(lum(xx, yy + 1) - lum(xx, yy - 1)) > 60) edges++;
  }
  return { ...metrics, face, faceCount: detections.length, modelStatus, model: 'BlazeFace short-range float16 v1 / MediaPipe Tasks Vision 1.4.0', patchSize: 64, backgroundEdgeDensity: count ? edges / count : 0 };
}
