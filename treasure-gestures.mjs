// All six gestures appear in a different order each story. A common duration
// and neutral transition let any two motions blend without a visible snap.
export const GESTURE_NAMES=Object.freeze(['wave','raise','vehicle','circle','tilt','inspect']);
export const GESTURE_MS=1500;
export const SHOW_TIMING=Object.freeze({present:1600,talk:GESTURE_MS*GESTURE_NAMES.length,proud:1900});
// Hold the confident face first, then two small satisfied nods at the end.
export function proudNod(elapsed){
 const p=Math.max(0,Math.min(1,(elapsed-980)/850));
 return Math.sin(2*Math.PI*p)**2;
}
export function makeTreasureGestures(rng=Math.random){
 const a=[...GESTURE_NAMES];
 for(let i=a.length-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(rng()*(i+1))));[a[i],a[j]]=[a[j],a[i]];}
 return a;
}
