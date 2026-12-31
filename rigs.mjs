import {NAP_TIMING,makeDreamEvents} from './nap-timing.mjs?v=102';
// Code-native, individually articulated 2D puppet redrawn from the author's
// original baby and lighthouse illustrations, and the fabric dog drawings.
// No props are part of the body artwork.
const $=id=>document.getElementById(id);
const svg='http://www.w3.org/2000/svg';
const BABY=`
<g class="babyRoot">
 <g class="babyBackFoot"><path d="M197 219Q230 224 232 248Q229 260 212 257L193 242Z" fill="#a98154"/></g>
 <g class="babyTorso" filter="url(#softPaint)">
  <path d="M72 127Q124 101 177 134Q205 161 217 209Q226 248 193 266Q151 286 92 271Q40 263 43 216Q43 168 72 127Z" fill="url(#babyFur)"/>
  <path d="M148 126Q173 130 188 151Q208 190 205 220Q197 241 200 267Q172 282 143 276Q124 254 133 229Q132 206 125 182Q117 151 148 126Z" fill="url(#babyDark)" opacity=".93"/>
  <path d="M67 157Q55 187 57 214" fill="none" stroke="#fbe1a6" stroke-width="6" stroke-linecap="round" opacity=".32"/>
 </g>
 <g class="babyLeftFoot" filter="url(#softPaint)">
  <path d="M65 231Q84 226 94 243Q94 261 85 277Q76 288 60 282Q41 277 47 262Z" fill="url(#babyFoot)"/>
 </g>
 <g class="babyRightFoot" filter="url(#softPaint)">
  <path d="M163 239Q181 231 195 253Q202 272 188 284Q175 293 162 284Q150 267 155 252Z" fill="url(#babyFoot)"/>
 </g>
 <g transform="translate(67 155)"><g class="babyLeftArm" filter="url(#softPaint)">
  <path d="M-3 -12Q-18 -11 -28 3Q-41 20 -35 45Q-30 60 -13 56Q1 49 9 31Q17 15 19 2Q16 -10 -3 -12Z" fill="url(#babyFur)"/>
  <path d="M-27 15Q-30 37 -20 50Q-9 55 -3 45Q-19 32 -18 12Z" fill="#a47c4f" opacity=".65"/>
 </g></g>
 <g transform="translate(190 154)"><g class="babyRightArm" filter="url(#softPaint)">
  <path d="M-3 -12Q16 -12 26 6Q38 22 32 42Q29 56 12 56Q1 48 -3 31Q-12 10 -14 0Q-12 -10 -3 -12Z" fill="url(#babyFur)"/>
  <path d="M17 4Q30 19 29 39Q26 50 15 52Q25 27 13 11Z" fill="#ab8152" opacity=".68"/>
 </g></g>
 <g class="babyHead" filter="url(#softPaint)">
  <ellipse cx="125" cy="24" rx="26" ry="22" fill="url(#babyFur)"/>
  <path d="M121 32Q79 29 52 58Q27 80 22 113Q18 148 59 164Q101 182 133 177Q173 179 207 155Q237 136 228 100Q219 67 191 47Q164 27 121 32Z" fill="url(#babyFur)"/>
  <path d="M119 33Q147 35 154 62Q161 92 169 114Q184 145 160 158Q140 169 115 165Q77 161 79 139Q77 116 88 86Q102 49 119 33Z" fill="url(#babyDark)"/>
  <ellipse cx="66" cy="140" rx="18" ry="10" fill="#efb47e" opacity=".52"/><ellipse cx="196" cy="139" rx="17" ry="11" fill="#efb47e" opacity=".57"/>
  <g class="babyEyes">
   <ellipse cx="82" cy="126" rx="5.7" ry="8" fill="#332b21"/><ellipse cx="174" cy="126" rx="5.6" ry="8" fill="#332b21"/>
   <circle cx="80.7" cy="123.5" r="1.5" fill="#fff9e9"/><circle cx="172.7" cy="123.5" r="1.5" fill="#fff9e9"/>
  </g>
  <g class="babyClosedEyes" fill="none" stroke="#453528" stroke-width="2.8" stroke-linecap="round"><path d="M75 127Q82 132 89 127 M167 127Q174 132 181 127"/></g>
  <g class="babyYawn"><ellipse cx="130" cy="148" rx="16" ry="19" fill="#62402e"/><ellipse cx="130" cy="159" rx="7" ry="4" fill="#c7847b"/></g><path class="babyMouth" d="M111 147Q121 153 130 145Q140 153 149 147" fill="none" stroke="#75543e" stroke-width="3.5" stroke-linecap="round" opacity=".88"/>
  <g class="babySmile" transform="translate(0 -9)"><path d="M105 139Q117 147 130 145Q143 147 155 139Q149 159 130 161Q111 159 105 139Z" fill="#62402e"/><path d="M121 156Q130 151 139 156Q130 162 121 156Z" fill="#c7847b"/></g><ellipse class="babyChew" cx="130" cy="150" rx="5.5" ry="3.5" fill="#805039"/>
 </g>
 <g class="babyQuilt"><path d="M39 178Q120 162 218 178L232 272Q160 290 35 272Z" fill="#c4d6cf" stroke="#849e94" stroke-width="3"/><path d="M39 181Q125 168 218 181M35 270Q125 282 232 270" fill="none" stroke="#eee5d2" stroke-width="8"/><path d="M40 207Q125 195 222 207M38 233Q125 223 226 233M37 256Q125 245 230 256" fill="none" stroke="#a7bdb4" stroke-width="2"/></g>
 <g class="babySandwich" transform="translate(127 184)" filter="url(#softPaint)">
  <g class="sandwichBite"><path d="M-39 -19Q-18 -22 1 -19L35 -20Q40 -13 33 -5L38 16L-36 16Q-40 9 -35 -2Z" fill="#ac865b"/><path d="M-34 -16Q-20 -17 -3 -15L31 -16L29 -8Q24 -4 31 3L32 11H-31L-32 4L-30 -6Z" fill="#fff2ca"/><path d="M-34 14Q-22 10 -12 13T7 13T34 12L33 18H-33Z" fill="#9eb773"/><path d="M-33 18H33L30 22H-32Z" fill="#bf7591"/><path d="M-32 22H30L25 26H-29Z" fill="#f2d59c"/></g>
 </g>
 <g class="babyToy" transform="translate(128 212)"><image href="data:image/png;base64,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" x="-20" y="-19" width="40" height="38"/></g>
</g>`;
const LAMP=`
<g class="lampRoot" filter="url(#softPaint)">
 <g class="lampLegLeft"><path d="M43 114Q39 143 37 158L27 161" fill="none" stroke="#50473a" stroke-width="4.5" stroke-linecap="round"/></g>
 <g class="lampLegRight"><path d="M69 114Q75 139 77 157L89 159" fill="none" stroke="#50473a" stroke-width="4.5" stroke-linecap="round"/></g>
 <g class="lampTorso"><path d="M40 65L75 65L85 122Q56 132 29 121Z" fill="url(#lampGold)"/><path d="M46 68L56 68L52 125Q43 125 37 122Z" fill="#e8bf80" opacity=".75"/>
 <g class="lampHead"><path d="M39 34L76 34L76 69L38 69Z" fill="#a9c8c4" stroke="#a77b43" stroke-width="2.3"/><rect class="lampLight" x="40" y="37" width="33" height="29" rx="2" fill="#f6e59a"/><path d="M49 35V69M65 35V69" stroke="#9c773d" stroke-width="2.5"/><ellipse cx="58" cy="69" rx="25" ry="6" fill="#c89f62"/><path d="M25 35Q39 24 45 8Q52 0 58 0Q66 3 69 10Q74 26 90 35Q57 44 25 35Z" fill="url(#lampGold)"/><circle cx="58" cy="0" r="6" fill="#cba065"/></g></g>
 <g transform="translate(36 82)"><g class="lampArmL"><path d="M0 0Q-17 9 -23 25L-35 27" fill="none" stroke="#4a443c" stroke-width="4.4" stroke-linecap="round"/><path d="M-34 27l-7 2m6 -2l-3 -6m3 6l-1 6" fill="none" stroke="#4a443c" stroke-width="2.4" stroke-linecap="round"/></g></g>
 <g transform="translate(77 82)"><g class="lampArmR"><path d="M0 0Q16 9 23 25L34 27" fill="none" stroke="#4a443c" stroke-width="4.4" stroke-linecap="round"/><path d="M33 27l7 2m-6 -2l3 -6m-3 6l1 6" fill="none" stroke="#4a443c" stroke-width="2.4" stroke-linecap="round"/></g></g>
 <g class="lampBlanket" transform="translate(95 108)"><path d="M0 4Q11 -7 27 2Q46 26 75 37L72 64Q31 61 11 44Z" fill="#c5d4d8" stroke="#a4bac0" stroke-width="1.8"/><path d="M9 8Q37 35 69 43" stroke="#f3ecd2" stroke-width="2.3" stroke-dasharray="5 5" fill="none"/></g>
</g>`;
function dog(isSitting){return `
<g class="dogRoot" stroke="#5f5447" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round" filter="url(#pencilEdge)">
 <g class="dogTail"><path d="M105 145Q66 149 39 122Q12 100 20 62Q22 54 31 64Q48 93 67 99Q90 111 105 115Z" fill="var(--dog-coat,#60605d)"/><path class="goldFur" d="M102 132Q70 116 46 99Q23 80 22 59Q19 86 24 96L17 93Q23 111 40 119L33 120Q61 142 102 149Z" stroke="none" fill="var(--dog-light,#f0d3a0)"/></g>
 <g class="dogFarHind" fill="var(--dog-shade,#4b4a49)"><path d="M164 183Q149 199 155 222L190 223Q199 221 190 210L199 178Z"/></g>
 <g class="dogFarFore" fill="var(--dog-shade,#4b4a49)"><path d="M272 178Q262 201 265 225L296 225Q304 219 295 214L303 171Z"/></g>
 <path d="${isSitting?'M126 101Q175 84 226 112Q257 147 291 192Q312 222 277 226L113 226Q76 223 81 194Q88 158 126 101Z':'M124 101Q169 89 218 109Q253 108 285 126Q301 148 278 174Q261 191 219 187Q190 194 152 185Q108 189 94 164Q81 129 124 101Z'}" fill="var(--dog-coat,#60605d)"/>
 <path d="${isSitting?'M105 164Q128 127 162 122Q186 144 179 181Q157 213 118 224Q85 218 94 191Z':'M106 130Q151 109 205 124Q198 145 152 157Q126 166 106 163Z'}" fill="var(--dog-light,#8a8780)" opacity=".34" stroke="none"/>
 <g class="dogNearHind" fill="var(--dog-coat,#60605d)"><path d="${isSitting?'M121 176Q101 188 104 217Q106 231 133 231Q153 231 155 222Q153 209 145 190Z':'M131 164Q115 177 118 196L110 220Q111 232 139 231Q152 229 146 220L151 184Z'}"/></g>
 <g class="dogNearFore" fill="var(--dog-coat,#60605d)"><path d="M257 168Q247 192 246 224Q254 235 276 230Q284 222 276 214L287 166Z"/></g>
 <path class="goldFur" d="M239 126Q250 143 271 141L269 158L276 153L278 173L285 164L291 185L299 175L306 183L315 166L320 147L337 130Z" fill="var(--dog-light,#efd39e)" stroke="none" opacity=".74"/><g class="dogHead">
  <path d="M216 92Q217 59 241 42Q262 24 284 30Q300 18 320 32Q350 38 361 71Q366 103 346 127Q318 142 273 134Q238 133 220 118Z" fill="var(--dog-coat,#60605d)"/>
  <path d="M229 65Q211 64 196 79Q179 95 186 114Q200 125 226 124Q238 104 241 84Z" fill="var(--dog-ear,#555451)"/>
  <path d="M347 61Q367 65 381 83Q391 103 379 117Q358 126 346 118Q335 103 339 84Z" fill="var(--dog-ear,#555451)"/>
  <g class="goldFur" stroke="none" fill="var(--dog-light,#efd39e)" opacity=".76"><path d="M192 112L184 104L189 116L199 125L206 120L213 126L227 117L236 95Q226 109 208 113Z"/><path d="M348 94Q358 111 378 108L374 118L365 120L356 126L345 114Z"/></g>
  <path d="M239 100Q253 89 267 100Q285 114 300 100Q322 90 337 104Q343 124 329 131Q299 143 270 134Q245 133 239 118Z" fill="var(--dog-light,#8a8780)" opacity=".55" stroke="none"/>
  <g class="dogEyes" fill="#302b27" stroke="none"><ellipse cx="259" cy="83" rx="5" ry="5.8"/><ellipse cx="312" cy="81" rx="4.6" ry="5.8"/><circle cx="257.8" cy="81" r="1.35" fill="#f7ead2"/><circle cx="311" cy="79" r="1.25" fill="#f7ead2"/></g>
  <g class="dogEyeClosed" fill="none" stroke-width="2.6"><path d="M252 83q7 5 14 0 M305 81q7 5 14 0"/></g>
  <path d="M276 99Q285 94 294 99Q292 107 285 109Q278 106 276 99Z" fill="#302b27" stroke="none"/>
  <path d="M258 114Q276 129 285 115Q300 130 321 112" fill="none" stroke-width="2.8"/><path d="M281 122Q291 130 300 122L300 136Q290 146 281 136Z" fill="#cf8d91" stroke-width="1.5"/><path d="M291 131V137" stroke="#a96e74" stroke-width="1.5"/>
  <path d="M250 137Q288 151 331 134" stroke="var(--dog-collar,#9e7167)" stroke-width="11" fill="none"/><circle cx="285" cy="148" r="7" fill="#d3b16a" stroke-width="1.8"/>
 </g>
</g>`}
const defs=`
<radialGradient id="babyFur" cx=".32" cy=".26" r=".83"><stop stop-color="#f2d299"/><stop offset=".57" stop-color="#d9a868"/><stop offset=".88" stop-color="#c5945d"/><stop offset="1" stop-color="#ae8458"/></radialGradient>
<radialGradient id="babyDark" cx=".28" cy=".23" r=".85"><stop stop-color="#ae8251"/><stop offset=".7" stop-color="#916237"/><stop offset="1" stop-color="#79502e"/></radialGradient>
<radialGradient id="babyFoot"><stop stop-color="#9c693d"/><stop offset="1" stop-color="#745039"/></radialGradient>
<linearGradient id="lampGold" x2="1" y2=".3"><stop stop-color="#d6ad72"/><stop offset=".4" stop-color="#edc482"/><stop offset="1" stop-color="#a77c4b"/></linearGradient>
<filter id="softPaint" x="-15%" y="-15%" width="130%" height="130%">
<feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="12" result="grain"/>
<feColorMatrix in="grain" type="saturate" values="0" result="gray"/>
<feComponentTransfer in="gray" result="muted"><feFuncR type="linear" slope="1.05" intercept=".18"/><feFuncG type="linear" slope="1.05" intercept=".18"/><feFuncB type="linear" slope="1.05" intercept=".18"/><feFuncA type="linear" slope=".38"/></feComponentTransfer>
<feComposite in="muted" in2="SourceGraphic" operator="in" result="clipped"/>
<feBlend in="SourceGraphic" in2="clipped" mode="multiply" result="shaded"/>
<feGaussianBlur in="shaded" stdDeviation=".43"/>
</filter>
<filter id="pencilEdge" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="3" seed="6" result="rough"/><feDisplacementMap in="SourceGraphic" in2="rough" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="drawn"/><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="13" result="paper"/><feColorMatrix in="paper" type="saturate" values="0" result="gray"/><feComponentTransfer in="gray" result="muted"><feFuncR type="linear" slope="1.14" intercept=".15"/><feFuncG type="linear" slope="1.14" intercept=".15"/><feFuncB type="linear" slope="1.14" intercept=".15"/><feFuncA type="linear" slope=".4"/></feComponentTransfer><feComposite in="muted" in2="drawn" operator="in" result="texture"/><feBlend in="drawn" in2="texture" mode="multiply"/></filter>
`;
function nested(parent,markup,viewBox,w,h,id,cls,x=0,y=0){parent.replaceChildren();let v=document.createElementNS(svg,'svg');v.setAttribute('viewBox',viewBox);v.setAttribute('width',w);v.setAttribute('height',h);v.setAttribute('x',x);v.setAttribute('y',y);if(id)v.id=id;if(cls)v.setAttribute('class',cls);v.innerHTML=markup;parent.append(v);return v}
export function installRigs(){
 document.querySelector('#world defs').insertAdjacentHTML('beforeend',defs);
 nested($('babyMove'),BABY,'0 0 256 300',256,288,'babyRig','rigBaby');
 nested($('lampMove'),LAMP,'-3 -10 155 185',153,162,'lampRig','rigLamp',0,-4);
 nested($('rider'),BABY,'0 0 256 300',111,130,'riderRig','rigBaby riderPose',105,-14);
 for(const [id,sit] of [['homeDog',true],['walkDog',false]]){
  const old=$(id),v=document.createElementNS(svg,'svg');v.setAttribute('id',id);v.setAttribute('viewBox','0 0 400 250');v.setAttribute('width','400');v.setAttribute('height','250');v.setAttribute('class',sit?'dogRig restingDog':'dogRig walkingPuppet');v.innerHTML=dog(sit);old.replaceWith(v)
 }
 $('dogHome').setAttribute('transform','translate(550 366) scale(.85)');$('lampHit').setAttribute('transform','translate(174 396)');$('walkingDog').setAttribute('transform','translate(230 338)');
}
export function setDog(id,name){let el=$(id);let golden=name==='ラプンツェル';el.classList.toggle('golden',golden);let palette=golden?['#dcb37a','#aa8052','#ca985c','#f0d2a2','#77999b']:['#676762','#494946','#55534f','#8d8780','#b47b73'];['coat','shade','ear','light','collar'].forEach((x,i)=>el.style.setProperty('--dog-'+x,palette[i]));}
let timer,dreamTimers=[];
export function actionRig(which='idle'){
 const baby=$('babyRig'),lamp=$('lampRig');
 for(let el of [baby,lamp])el.dataset.pose=which;
 clearTimeout(timer);dreamTimers.forEach(clearTimeout);dreamTimers=[];baby.classList.remove('napDreamMurmur','napDreamRoll');
 if(which==='rest')for(const e of makeDreamEvents()){
  const c=e.type==='roll'?'napDreamRoll':'napDreamMurmur';
  dreamTimers.push(setTimeout(()=>{baby.style.setProperty('--dream-sign',e.sign);baby.style.setProperty('--dream-time',e.duration+'ms');baby.classList.add(c);},e.at),setTimeout(()=>baby.classList.remove(c),e.at+e.duration));
 }
 timer=setTimeout(()=>{baby.dataset.pose='idle';lamp.dataset.pose='idle'},which==='rest'?NAP_TIMING.total:which==='feed'?3000:2200);
}
export function petLamp(){const l=$('lampRig');l.classList.remove('petLamp');void l.getBoundingClientRect();l.classList.add('petLamp');setTimeout(()=>l.classList.remove('petLamp'),1550)}
