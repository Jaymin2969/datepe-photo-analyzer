const start=document.getElementById('record'),stop=document.getElementById('stop'),status=document.getElementById('state'),problem=document.getElementById('problem');
let recorder,stream,timer,limit,objectURL;
function finish(){if(recorder?.state==='recording')recorder.stop();}
start.addEventListener('click',async()=>{
  start.disabled=true;problem.textContent='';
  try{
    if(!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder)throw new Error('This browser does not support tab recording. Use current desktop Chrome.');
    stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'browser',frameRate:20},audio:false,systemAudio:'exclude',selfBrowserSurface:'exclude',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
    for(const audio of stream.getAudioTracks()){audio.stop();stream.removeTrack(audio);}
    const track=stream.getVideoTracks()[0];
    if(track.getSettings().displaySurface!=='browser'){for(const t of stream.getTracks())t.stop();throw new Error('Recording cancelled: only a Chrome tab may be recorded. Select DatePe | Photo Studio, not a screen or window.');}
    const type=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!type)throw new Error('No supported video recording format was found.');
    const chunks=[];recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:2500000});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=()=>{
      clearInterval(timer);clearTimeout(limit);for(const t of stream.getTracks())t.stop();
      if(objectURL)URL.revokeObjectURL(objectURL);
      const blob=new Blob(chunks,{type:recorder.mimeType});objectURL=URL.createObjectURL(blob);
      const link=document.getElementById('save');link.href=objectURL;link.download='DatePe_Demo_REAL_PHOTO_REFERENCE.'+(type.includes('mp4')?'mp4':'webm');link.hidden=false;
      const preview=document.getElementById('preview');preview.src=objectURL;preview.hidden=false;preview.style.width='100%';
      status.textContent=`Recording saved in this tab (${Math.round(blob.size/1024)} KB). Download the video and review it before sending.`;stop.disabled=true;start.disabled=false;link.click();
    };
    recorder.onerror=e=>{problem.textContent=e.error?.message||'Recording error';finish();};
    track.addEventListener('ended',finish,{once:true});
    recorder.start(1000);stop.disabled=false;const began=Date.now();
    status.textContent='Recording the selected Chrome tab. No audio.';
    timer=setInterval(()=>{status.textContent=`Recording: ${Math.floor((Date.now()-began)/1000)} seconds. No audio. Stop when the walkthrough is complete.`;},1000);
    limit=setTimeout(finish,180000);
  }catch(e){for(const t of stream?.getTracks()||[])t.stop();problem.textContent=e.message||'Recording permission was not granted.';status.textContent='Not recording.';start.disabled=false;}
});
stop.addEventListener('click',finish);
