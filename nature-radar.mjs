import {NATURES,natureTendencies} from './state.mjs?v=116';
import {en,t,natureName} from './i18n.mjs?v=116';
const $=id=>document.getElementById(id);
const ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},content)=>{const e=document.createElementNS(ns,tag);for(const [key,value] of Object.entries(attrs))e.setAttribute(key,String(value));if(content!==undefined)e.textContent=content;return e};
const CX=210,CY=196,R=115,LABEL_R=169;
export function radarPoint(index,radius){const a=index*Math.PI/6-Math.PI/2;return [CX+radius*Math.cos(a),CY+radius*Math.sin(a)]}
const coords=(i,r)=>radarPoint(i,r).map(n=>n.toFixed(2)).join(',');
export function radarGeometry(tendencies){return NATURES.map((n,i)=>coords(i,R*Math.max(0,Math.min(1,tendencies[n]||0)))).join(' ')}
let lastSignature='';
function labelLines(name){if(!en||name.length<11)return [name];const split=name.indexOf('-');return split>0?[name.slice(0,split+1),name.slice(split+1)]:[name]}
export function renderNatureRadar(state,force=false){
 const panel=$('natureDialog'),chart=$('natureRadar');
 if(!panel||!chart||(!panel.open&&!force))return;
 const values=natureTendencies(state),sig=JSON.stringify([state.nature,values]);
 if(!force&&sig===lastSignature)return;lastSignature=sig;
 $('currentNature').textContent=natureName(state.nature);
 const ranked=NATURES.filter(n=>values[n]>0).sort((a,b)=>values[b]-values[a]).slice(0,3).map(natureName);
 chart.replaceChildren(
  svg('title',{id:'natureRadarTitle'},t('12の性格の傾向','Twelve personality tendencies')),
  svg('desc',{id:'natureRadarDesc'},t('今の性格：','Current personality: ')+natureName(state.nature)+(ranked.length?t('。最近の傾向：','. Recent tendencies: ')+ranked.join(t('、',', ')):''))
 );
 const grid=svg('g',{class:'radarGrid'});for(const step of [.25,.5,.75,1])grid.append(svg('polygon',{points:NATURES.map((_,i)=>coords(i,R*step)).join(' '),class:step===1?'radarOuter':'radarRing'}));
 for(let i=0;i<NATURES.length;i++){const [x,y]=radarPoint(i,R);grid.append(svg('line',{x1:CX,y1:CY,x2:x,y2:y,class:NATURES[i]===state.nature?'radarCurrentAxis':'radarAxis'}))}chart.append(grid);
 const shape=svg('polygon',{class:'radarArea',points:radarGeometry(values)});chart.append(shape);
 for(let i=0;i<NATURES.length;i++){const n=NATURES[i],[x,y]=radarPoint(i,R*(values[n]||0));if(values[n]>0)chart.append(svg('circle',{cx:x,cy:y,r:n===state.nature?4.6:2.8,class:n===state.nature?'radarDot current':'radarDot'}));}
 for(let i=0;i<NATURES.length;i++){
  const n=NATURES[i],active=n===state.nature,[px,y]=radarPoint(i,LABEL_R);
  // Pull side labels in just enough to keep all twelve within a phone viewport.
  const x=Math.max(51,Math.min(369,px)),lines=labelLines(natureName(n)),group=svg('g',{class:active?'radarLabel current':'radarLabel'});
  if(active){const width=Math.min(100,Math.max(...lines.map(s=>s.length*(en?7.0:13.3)))+15);group.append(svg('rect',{x:x-width/2,y:y-(lines.length===2?19:12),width,height:lines.length===2?38:24,rx:8,class:'radarCurrentBadge'}))}
  const label=svg('text',{x,y:y-(lines.length-1)*8+4,'text-anchor':'middle'});for(let j=0;j<lines.length;j++)label.append(svg('tspan',{x,dy:j===0?0:16},lines[j]));group.append(label);chart.append(group);
 }
 $('natureRadarHint').textContent=ranked.length?t('最近のお世話で表れた性格の傾向です。金色が今の性格。','The shape reflects recent care. Gold marks the current personality.'):t('これからのお世話で、少しずつ個性が見えてくるよ。','As you care for the baby, its personality will gradually emerge.');
}
export function bindNatureRadar(getState){
 const button=$('natureButton'),panel=$('natureDialog');if(!button||!panel)return;
 button.addEventListener('click',()=>{renderNatureRadar(getState(),true);if(!panel.open)panel.showModal();});
 $('closeNature')?.addEventListener('click',()=>panel.close());
}
