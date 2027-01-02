// Original music-box rendering of the 1886 public-domain score.
export const MUSICBOX_VOLUME=.115;
export function musicboxPlayer({context,fetchAudio=globalThis.fetch}){
 let buffer=null,loading=null,source=null,gain=null,offset=0,started=0,enabled=true,visible=true,ducked=false;
 const stopping=()=>{
  if(source){offset=(offset+Math.max(0,context.currentTime-started))%buffer.duration;
   try{source.stop();source.disconnect();gain.disconnect()}catch(_){}source=null;gain=null;
  }
 };
 const adjust=(time=.45)=>{
  if(!gain)return;
  const at=context.currentTime,target=ducked?MUSICBOX_VOLUME*.42:MUSICBOX_VOLUME;
  gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(target,at,Math.max(.01,time/4));
 };
 const sync=()=>{
  if(!enabled||!visible){stopping();return;}
  if(!buffer||source||context.state!=='running')return;
  source=context.createBufferSource();gain=context.createGain();source.buffer=buffer;source.loop=true;
  gain.gain.value=0;source.connect(gain).connect(context.destination);started=context.currentTime;source.start(0,offset);adjust(.85);
 };
 return {
  unlock(){
   if(!enabled||!visible)return;
   context.resume().then(sync).catch(()=>{});
   if(!loading)loading=fetchAudio('rock-a-bye-musicbox.wav?v=114').then(r=>{if(!r.ok)throw Error('BGM unavailable');return r.arrayBuffer();}).then(b=>context.decodeAudioData(b)).then(b=>{buffer=b;sync();}).catch(()=>{loading=null;});
  },
  setEnabled(value){enabled=!!value;sync()},
  setVisible(value){visible=!!value;sync()},
  setDucked(value){ducked=!!value;adjust()},
 };
}
