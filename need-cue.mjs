// Match the visible width of the Japanese two-kana cue, not the font height.
// Measure using the actual browser font, including device-specific fallbacks.
export function hungerWidthRatio(japaneseWidth,englishWidth){
 return japaneseWidth>0&&englishWidth>0?japaneseWidth/englishWidth:.40;
}
export function measureHungerRatio(reference,english='Rumble…'){
 const probe=reference.cloneNode(false);
 probe.removeAttribute('data-need');probe.removeAttribute('id');
 probe.style.cssText='position:absolute;display:block;visibility:hidden;pointer-events:none;transform:none;animation:none;left:0;top:0;width:max-content;max-width:none;font-size:100px;white-space:nowrap;';
 probe.setAttribute('aria-hidden','true');
 reference.parentElement.append(probe);
 probe.lang='ja';probe.textContent='ぐー';const ja=probe.getBoundingClientRect().width;
 probe.lang='en';probe.textContent=english;const en=probe.getBoundingClientRect().width;
 probe.remove();return hungerWidthRatio(ja,en);
}
export function hungerCueSize(demand,language='ja',widthRatio=.40){
 const progress=Math.min(1,Math.max(0,(demand-20)/80)),base=14+32*progress;
 return language==='en'?base*widthRatio:base;
}
export function clampCueCenter(center,extent,viewport,padding=7){
 const margin=Math.min(viewport*.5,Math.max(padding,extent*.5+padding));
 return Math.max(margin,Math.min(viewport-margin,center));
}

// The baby first thinks of an activity, then reveals it when the need
// becomes clear. Show its strongest visible wish, not hidden stats.
export function thoughtCue(needs,bradleyFirst=false){
 const order=['play','walk','book'];
 const wishes=order.map(kind=>({kind,value:Math.max(Number(needs?.[kind])||0,kind==='walk'&&bradleyFirst?40:0)}))
  .filter(wish=>wish.value>=20).sort((a,b)=>b.value-a.value);
 if(!wishes.length)return null;
 const {kind,value}=wishes[0];
 return {kind,icon:value>=40,urgent:value>=70};
}
export function walkButtonAvailable({ready,blocked,dogPresent,entering,demand,firstWalk}){
 return !!ready&&!blocked&&!!dogPresent&&!entering&&(firstWalk||demand>=20);
}

// Sleep is shown by the baby's body and face, never a thought icon.
export function drowsyExpression(stage,elapsedMs){
 if(stage<1||stage>2)return {yawn:0,eyes:1,tilt:0};
 const time=Math.max(0,elapsedMs)/1000,period=stage===1?6.8:4.8;
 const phase=(time+.2)%period;
 const wave=phase>=.6&&phase<=2.3?Math.sin(Math.PI*(phase-.6)/1.7):0;
 const yawn=Math.max(0,wave);
 const blinkPeriod=stage===1?2.8:1.65,blinkPhase=time%blinkPeriod;
 const blink=blinkPhase>blinkPeriod-.50?Math.sin(Math.PI*(blinkPhase-blinkPeriod+.50)/.50):0;
 const open=stage===1?.88:.62;
 return {yawn,eyes:Math.max(.09,open*(1-.92*Math.max(blink,yawn*.98))),tilt:-.24*yawn};
}
