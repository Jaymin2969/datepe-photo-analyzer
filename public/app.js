import { measurePixels, scorePhoto, rankReports, reportText } from './scoring.js';

const $ = id => document.getElementById(id);
const state = { photos: [], reports: [], generation: 0, busy: false };
const fields = [
  ['clarity', 'Is the subject sharp at full size?', [['good','Clear detail'],['partial','A little soft'],['poor','Very blurry']]],
  ['lighting', 'Can you see the subject in the light?', [['good','Useful detail / even light'],['partial','Some detail lost'],['poor','Hard to see']]],
  ['framing', 'Pose, framing and headroom', [['good','Comfortable crop / visible subject'],['partial','A little tight or distant'],['poor','Cut off or too distant']]],
  ['visibility', 'Solo subject and face visibility', [['good','One clear, unambiguous subject'],['partial','Some occlusion / group ambiguity'],['poor','Hidden or not distinguishable']]],
  ['background', 'Does the background distract?', [['good','Clear separation'],['partial','Some distraction'],['poor','Strong distraction']]],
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
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(3, Math.round(bitmap.width * scale)); canvas.height = Math.max(3, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return measurePixels(ctx.getImageData(0,0,canvas.width,canvas.height), bitmap.width, bitmap.height);
  } finally { bitmap.close(); }
}
async function loadFiles(files, fixture = false) {
  reset(); const generation = state.generation;
  if (!files.length) return;
  if (files.length > 3) { $('error').textContent = 'Choose one photo or up to three for comparison.'; return; }
  state.busy = true; $('status').textContent = 'Reading images on your device...';
  try {
    const photos = [];
    for (const file of files) photos.push({ name: file.name, metrics: await decode(file), file, checks: {}, fixture });
    if (generation !== state.generation) return;
    state.photos = photos.map(p => ({ ...p, url: URL.createObjectURL(p.file) }));
    renderCards(); $('same-wrap').hidden = files.length !== 3; $('reset').hidden = false; $('analyze').disabled = false;
    $('status').textContent = fixture ? 'TEST FIXTURES: synthetic illustrations, not real people. Confirm checks yourself; this is a workflow demo, not evidence of face detection.' : 'Images loaded. Complete the checks below, then analyze. Nothing has left your browser.';
  } catch (e) { if (generation === state.generation) { $('error').textContent = e.message || 'This image could not be decoded.'; $('status').textContent = ''; } }
  finally { if (generation === state.generation) state.busy = false; }
}
function renderCards() {
  $('cards').replaceChildren();
  state.photos.forEach((photo, index) => {
    const card = el('article','photo-card'); const img = el('img'); img.src = photo.url; img.alt = `Local preview ${index + 1}`;
    const body = el('div'); body.append(el('h3','',photo.name),el('span','dimensions',`${photo.metrics.width} x ${photo.metrics.height} px | local measurements only`));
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
    for (const r of rankReports(state.reports)) ranking.append(el('p','',r.rank ? `#${r.rank}: ${r.name} - ${r.score}/10. Ranked by the same quality rubric; equal scores share a rank.` : `${r.name}: held out of ranking until safety and authenticity are cleared.`));
    ranking.append(el('p','','This compares presentation only. The same-person relationship was supplied by you; no face matching was performed. Differences are explained in the per-photo factor breakdowns below.')); $('ranking').append(ranking);
  }
  for (const r of state.reports) {
    const article = el('article','report'); const top = el('div','report-top'); const ring = el('div','score'); ring.append(el('strong','',String(r.score)),el('span','','OUT OF 10'));
    const headline = el('div'); headline.append(el('span','file-name',r.name),el('h3','verdict',r.verdict),el('p','basis','Photo presentation, not personal attractiveness. Reviewer-assisted.')); top.append(ring,headline); article.append(top);
    const factors = el('div','factors');
    for (const f of r.factors) { const box = el('div','factor'); const label = el('label','',f.key); label.append(el('span','',`${f.points} / ${f.maximum}`)); const bar = el('div','bar'); const fill = el('div'); fill.style.width = `${f.points/f.maximum*100}%`; bar.append(fill); box.append(label,bar,el('p','',f.reason)); factors.append(box); }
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
  const generation = state.generation; state.busy = true; $('analyze').disabled = true; $('status').textContent = 'Combining local measurements with your checks...';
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
  const files=[];
  for(const [i,label] of ['clear','soft','overexposed'].entries()){
    const c=document.createElement('canvas');c.width=800;c.height=1000;const x=c.getContext('2d');x.fillStyle='#dce6d4';x.fillRect(0,0,800,1000);x.fillStyle='#718e68';x.beginPath();x.ellipse(400,940,250,330,0,0,Math.PI*2);x.fill();x.fillStyle='#c9a994';x.beginPath();x.ellipse(400,380,150,190,0,0,Math.PI*2);x.fill();x.fillStyle='#55443b';x.beginPath();x.ellipse(400,240,153,70,0,Math.PI,Math.PI*2);x.fill();x.fillStyle='#454840';x.fillRect(337,366,18,12);x.fillRect(445,366,18,12);x.strokeStyle='#8e6d5e';x.lineWidth=6;x.beginPath();x.moveTo(363,465);x.quadraticCurveTo(400,485,437,465);x.stroke();
    if(i===1){const mini=document.createElement('canvas');mini.width=24;mini.height=30;mini.getContext('2d').drawImage(c,0,0,24,30);x.clearRect(0,0,800,1000);x.drawImage(mini,0,0,800,1000);}
    if(i===2){x.fillStyle='rgba(255,255,255,.91)';x.fillRect(0,0,800,1000);}
    x.fillStyle='#30392a';x.font='24px sans-serif';x.fillText('SYNTHETIC TEST FIXTURE - NOT A REAL PHOTO',50,950);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));files.push(new File([blob],`test-fixture-${label}.png`,{type:'image/png'}));
  }
  if(demoGeneration===state.generation) await loadFiles(files,true);
});
