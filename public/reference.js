export async function referenceFiles(set = 'quality') {
  const res = await fetch('/reference/nasa-portrait.png');
  if (!res.ok) throw new Error('Reference unavailable');
  const image = await createImageBitmap(await res.blob());
  const names = set === 'edge' ? ['group-composite', 'no-face', 'low-resolution'] : ['original', 'blurred', 'clipped-highlights'];
  try {
    const files = [];
    for (const name of names) {
      const c = document.createElement('canvas'); c.width = name === 'low-resolution' ? 96 : 512; c.height = c.width;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#e3e6df'; ctx.fillRect(0, 0, c.width, c.height);
      if (name === 'group-composite') { ctx.drawImage(image, 130, 10, 220, 300, 0, 70, 256, 350); ctx.drawImage(image, 130, 10, 220, 300, 256, 70, 256, 350); }
      else if (name !== 'no-face') { if (name === 'blurred') ctx.filter = 'blur(2px)'; ctx.drawImage(image, 0, 0, c.width, c.height); ctx.filter = 'none'; }
      if (name === 'clipped-highlights') { const p = ctx.getImageData(0, 0, 512, 512); for (let i = 0; i < p.data.length; i += 4) for (let k = 0; k < 3; k++) p.data[i + k] = Math.min(255, p.data[i + k] * 1.5); ctx.putImageData(p, 0, 0); }
      const blob = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
      files.push(new File([blob], `reference-${name}.png`, { type: 'image/png' }));
    }
    return files;
  } finally { image.close(); }
}
