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
