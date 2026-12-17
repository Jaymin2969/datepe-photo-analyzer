import { scorePhoto, rankReports, reportText } from './scoring.js';
import { analyzeBitmap } from './vision.js';
import { referenceFiles } from './reference.js';

const $ = id => document.getElementById(id);
const state = { photos: [], reports: [], generation: 0, busy: false };
const fields = [
  ['authenticity', 'Current, representative and permission to use?', [['yes','Yes, confirmed by me'],['no','No'],['unknown','Cannot confirm']]],
  ['safety', 'Safety / privacy / permission concerns?', [['clear','None noticed by me'],['flagged','Concern present - do not publish'],['unknown','Needs human review']]]
];
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
function clearReports() { state.reports = []; $('results').hidden = true; }
function reset() {
  state.generation++;
  for (const p of state.photos) URL.revokeObjectURL(p.url);
  state.photos = []; state.busy = false; clearReports(); $('cards').replaceChildren(); $('files').value = ''; $('same').checked = false; $('same-wrap').hidden = true; $('reset').hidden = true; $('analyze').disabled = true; $('error').textContent = ''; $('status').textContent = '';
}
function allowedSignature(bytes) {
  return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 || bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 || String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
}
async function decode(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image. HEIC and SVG are not supported.');
  if (file.size > 10 * 1024 * 1024 || !file.size) throw new Error('Each image must be nonempty and smaller than 10 MB.');
  if (!allowedSignature(new Uint8Array(await file.slice(0,12).arrayBuffer()))) throw new Error('The file contents do not match a supported image.');
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24_000_000 || bitmap.width < 32 || bitmap.height < 32) throw new Error('Use an image between 32 pixels per side and 24 megapixels.');
    return await analyzeBitmap(bitmap);
  } finally { bitmap.close(); }
}
async function loadFiles(files, fixture = false) {
  reset(); const generation = state.generation;
  if (!files.length) return;
  if (files.length > 3) { $('error').textContent = 'Choose one photo or up to three for comparison.'; return; }
  state.busy = true; $('status').textContent = 'Loading local face model and measuring image detail. First use may take a moment...';
  try {
    const photos = [];
    for (const file of files) photos.push({ name: file.name, metrics: await decode(file), file, checks: {}, fixture });
    if (generation !== state.generation) return;
    state.photos = photos.map(p => ({ ...p, url: URL.createObjectURL(p.file) }));
    renderCards(); $('same-wrap').hidden = files.length !== 3; $('reset').hidden = false; $('analyze').disabled = false;
    $('status').textContent = fixture ? 'REAL-PHOTO REFERENCE TEST: public-domain NASA portrait with controlled edits, not a candidate profile. Permission/recency are not verified for dating use. Use “Cannot confirm” for this reference.' : 'Local analysis complete. Confirm safety and permission below. No photo has left your browser.';
  } catch (e) { if (generation === state.generation) { $('error').textContent = e.message || 'This image could not be decoded.'; $('status').textContent = ''; } }
  finally { if (generation === state.generation) state.busy = false; }
}
function renderCards() {
  $('cards').replaceChildren();
  state.photos.forEach((photo, index) => {
    const card = el('article','photo-card'); const img = el('img'); img.src = photo.url; img.alt = `Local preview ${index + 1}`;
    const body = el('div'); body.append(el('h3','',photo.name),el('span','dimensions',`${photo.metrics.width} x ${photo.metrics.height} px | ${photo.metrics.modelStatus === 'ready' ? photo.metrics.faceCount + ' face region(s) detected locally' : 'Model unavailable - review required'}`));
    const checks = el('div','checks');
    for (const [key, text, options] of fields) {
      const label = el('label','',text); const select = el('select'); select.id = `photo-${index}-${key}`; select.required = true;
      select.append(new Option('Choose a check...', '', true, true));
      for (const [value,title] of options) select.append(new Option(title,value));
      select.addEventListener('change',()=>{ photo.checks[key] = select.value; clearReports(); }); label.append(select); checks.append(label);
    }
    body.append(checks,el('p','review-note','Expression and eye contact: choose what feels authentic to you. A neutral expression or looking away does not reduce your score. Safety is a reviewer check, not automatic moderation.')); card.append(img,body); $('cards').append(card);
  });
}
function renderReports() {
  $('reports').replaceChildren(); $('ranking').replaceChildren();
  if (state.reports.length === 3) {
    const ranking = el('div','ranking'); ranking.append(el('strong','','Three-photo comparison'));
    for (const r of rankReports(state.reports)) ranking.append(el('p','',r.rank ? `#${r.rank}: ${r.name} - ${r.score}/10. Ranked by the same quality rubric; equal scores share a rank.` : `${r.name}: ${r.score === null ? 'score unavailable' : r.score + '/10 measured quality'}; not recommended or ranked until detection, solo-subject and safety/permission checks are resolved.`));
    const measured = state.reports.filter(r => r.score !== null).sort((a,b)=>b.score-a.score);
    if (measured.length > 1) ranking.append(el('p','', 'Measurement-only order (not publication approval): ' + measured.map(r=>`${r.name} ${r.score}/10`).join(' > ') + '. Compare the largest point losses below.'));
    ranking.append(el('p','','This compares presentation only. The same-person relationship was supplied by you; no face matching was performed. Differences are explained in the per-photo factor breakdowns below.')); $('ranking').append(ranking);
  }
  for (const r of state.reports) {
    const article = el('article','report'); const top = el('div','report-top'); const ring = el('div','score'); ring.append(el('strong','',r.score === null ? '--' : String(r.score)),el('span','',r.score === null ? 'NEEDS REVIEW' : 'OUT OF 10'));
    const headline = el('div'); headline.append(el('span','file-name',r.name),el('h3','verdict',r.verdict),el('p','basis','Measured photo quality, not attractiveness. Local face detection + transparent rules.')); top.append(ring,headline); article.append(top);
    const factors = el('div','factors');
    for (const f of r.factors) { const box = el('div','factor'); const label = el('label','',f.key); label.append(el('span','',f.points === null ? 'Not scored' : `${f.points} / ${f.maximum}`)); const bar = el('div','bar'); const fill = el('div'); fill.style.width = `${(f.points || 0)/f.maximum*100}%`; bar.append(fill); box.append(label,bar,el('p','',f.reason)); factors.append(box); }
    article.append(factors,el('h4','','Your next best steps')); const list = el('ul'); for (const tip of r.improvements.length ? r.improvements : ['No major deductions. Keep the original and check any final crop.']) list.append(el('li','',tip)); article.append(list,el('p','review-note',r.projection),el('p','limitations',r.limitations.join(' '))); $('reports').append(article);
  }
  $('results').hidden = false; $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
$('files').addEventListener('change',e=>loadFiles([...e.target.files]));
const drop = $('drop'); drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over');}); drop.addEventListener('dragleave',()=>drop.classList.remove('over')); drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');loadFiles([...e.dataTransfer.files]);});
$('reset').addEventListener('click',reset); $('same').addEventListener('change',clearReports);
$('analyze').addEventListener('click',async()=>{
  if (!state.photos.length || state.busy) return; $('error').textContent = '';
  if (state.photos.length === 3 && !$('same').checked) { $('error').textContent = 'Confirm the same-person and permission statement before comparing three photos.'; $('same').focus(); return; }
  for (const [i,p] of state.photos.entries()) for (const [key] of fields) if (!p.checks[key]) { $('error').textContent = `Photo ${i+1}: complete the ${key} check.`; $(`photo-${i}-${key}`).focus(); return; }
  const generation = state.generation; state.busy = true; $('analyze').disabled = true; $('status').textContent = 'Applying explainable rules to local measurements...';
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  try { if(generation !== state.generation) return; state.reports = state.photos.map(p=>({ ...scorePhoto(p.metrics,p.checks),name:p.name,fixture:p.fixture })); renderReports(); $('status').textContent = 'Analysis complete. You can download the report or change a check to try again.'; }
  catch(e) { $('error').textContent = e.message; }
  finally { if(generation === state.generation) {state.busy=false;$('analyze').disabled=false;} }
});
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('download').addEventListener('click',()=>download(state.reports.map(reportText).join('\n\n----------------\n\n'),'text/plain','datepe-photo-report.txt'));
$('json').addEventListener('click',()=>download(JSON.stringify({ reports:state.reports,comparison:state.reports.length===3?rankReports(state.reports).map(r=>({name:r.name,score:r.score,rank:r.rank})):null },null,2),'application/json','datepe-photo-evidence.json'));
$('demo').addEventListener('click',async()=>{
  const demoGeneration=++state.generation;
  $('error').textContent = ''; $('status').textContent = 'Preparing attributed real-photo reference tests...';
  try { const files = await referenceFiles($('reference-set').value); if(demoGeneration===state.generation) await loadFiles(files,true); }
  catch { if(demoGeneration===state.generation) $('error').textContent = 'Reference image could not load. You can still choose your own authorized photo.'; }
});
