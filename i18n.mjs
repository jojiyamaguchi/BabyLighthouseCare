// The language is a presentation preference only. All simulation, inventory,
// character and personality identifiers remain shared across languages.
const KEY='lighthouse-baby-language-v1';
export function resolveLanguage(search='',saved='',browser='ja'){
 const requested=new URLSearchParams(search).get('lang');
 if(requested==='ja'||requested==='en')return requested;
 if(saved==='ja'||saved==='en')return saved;
 return /^ja\b/i.test(browser)?'ja':'en';
}
let saved='';try{saved=globalThis.localStorage?.getItem(KEY)||''}catch(_){}
export const lang=resolveLanguage(globalThis.location?.search||'',saved,globalThis.navigator?.language||'ja');
export const en=lang==='en';
export const t=(ja,english)=>en?english:ja;
export function changeLanguage(value){
 if(!['ja','en'].includes(value))return;
 try{localStorage.setItem(KEY,value)}catch(_){}
 const url=new URL(location.href);url.searchParams.set('lang',value);location.assign(url.toString());
}
export const NATURE_EN={
 'すなお':'Sweet-natured','まじめ':'Diligent','せっかち':'Impatient','くいしんぼう':'Food-loving','わんぱく':'Rambunctious','おっとり':'Easygoing','あまえんぼう':'Cuddly','おでかけずき':'Outdoorsy','おはなしずき':'Story-loving','きれいずき':'Tidy','ようき':'Cheerful','やさしい':'Kind'
};
export function natureName(n){return en?(NATURE_EN[n]||n):n}
export const rarityName=(n,ja)=>en?['Common','Rare','Very rare'][n]:ja[n];
const dogNames={'アルフ':'Alf','ラプンツェル':'Rapunzel','チビ':'Chibby'};
export const dogName=jp=>en?(dogNames[jp]||jp):jp;
export const CHARACTER_EN={
 baby:{name:'Lighthouse Baby',description:'A mysterious baby found at the foot of a lighthouse and dearly loved by the townspeople. The baby seems to believe that one day it will grow into a magnificent lighthouse.'},
 lamp:{name:'Mr. Lighthouse',description:'A lighthouse fairy. The only one who knows Lighthouse Baby’s true identity, a dear friend who understands the baby and loves looking after it.'},
 alf:{name:'Alf',description:'An elderly Labrador Retriever and retired guide dog. His favorite part of retirement is taking Lighthouse Baby for walks.'},
 rapunzel:{name:'Rapunzel',description:'A lady Labrador Retriever and retired guide dog. She loves hunting for treasures with Lighthouse Baby. Alf usually gets there first, so it is rare for her to take Lighthouse Baby on a walk.'},
 chibi:{name:'Chibby',description:'Mr. Lighthouse’s beloved dog. A fairy from a little lighthouse by the sea in the UK. When Chibby is around, Lighthouse Baby wants to do all sorts of things together.'},
 amedee:{name:'Amédée',description:'A lighthouse fairy from New Caledonia. The lighthouse fairies’ big sister. She is wonderful at reading picture books aloud, and the baby seems to want to listen forever.'},
 ishikari:{name:'Ishikari',description:'A lighthouse fairy from Hokkaido, Japan. A big eater who dreams of becoming a man of the sea. Even everyday meals taste better together.'},
 arahisa:{name:'Arahisa',description:'A lighthouse fairy from Odawara, Japan. A little mysterious and easygoing. Somehow, being around him makes you feel like you could sleep soundly.'},
 bradley:{name:'Bradley',description:'A lighthouse fairy from Australia. He has a gentle nature, and Rapunzel adores him. They love going for walks together.'}
};
export const TREASURE_EN={
 spatula:'Wooden spatula',ceramic_chick:'Wooden chick',cream_shard:'Star-patterned pottery shard',milkbead:'Milky-white bead',tinyvase:'Pale pink bud vase',
 button_wood:'Round wooden button',shell_white:'White seashell',acorn:'Acorn',bird_egg:'Little blue egg ornament',mini_lighthouse:'Miniature lighthouse',
 ruler:'Tiny ruler',weight:'Brass scale weight',pencil:'Blue pencil',spool:'Red spool of thread',thimble:'Leather thimble',
 eraser:'Rounded eraser',paperclip:'Brass paper clip',inkpot:'Blue inkwell',stamp:'Little star stamp',compass_draw:'Drawing compass',
 hourglass:'Tiny hourglass',watch:'Red stopwatch',spring:'Coiled spring',wheel:'Toy wheel',windup_key:'Wind-up key',
 rocket:'Tin rocket',train:'Little locomotive',skate:'Single roller skate',alarm:'Red alarm clock',propeller:'Wooden propeller',
 bentfork:'Bent fork',candy:'Twisted candy',heart_cutter:'Heart cookie cutter',dish:'Crescent-shaped dish',teaspoon:'Silver teaspoon',
 apple:'Carved wooden apple',pretzel:'Pretzel ornament',jam:'Little jar of strawberry jam',cake:'Toy slice of cake',honey:'Yellow honey pot',
 bounceball:'Striped ball',top:'Acorn spinning top',toyboat:'Wooden toy sailboat',duck:'Yellow toy duck',starpiece:'Star-shaped building block',
 marble:'Blue marble',kite:'Red diamond kite',drum:'Little drum',truck:'Wooden dump truck',dino:'Toy dinosaur',
 teacup:'Polka-dot teacup',mushroom:'Red mushroom figurine',cushion:'Tiny floral cushion',cloud:'Cloud ornament',pinecone:'Pinecone',
 feather:'White feather',pebble:'Smooth blue pebble',moon:'Sleepy little moon',snail:'Carved wooden snail',musicbox:'Floral music box',
 mitten:'Tiny mitten',bell:'Stuffed toy bell',sock:'Single sock',locket:'Half-open locket',curtain:'Curtain with a ribbon',
 pacifier:'Tiny pacifier',teddy:'Teddy bear',bunny:'Bunny finger puppet',blankie:'Starry blanket',nest:'Little bird’s nest ornament',
 clog:'Single wooden clog',map:'Folded map',umbrella:'Upside-down umbrella ornament',anchor:'Anchor charm',lantern:'Nighttime lantern',
 binocular:'Old binoculars',pennant:'Red pennant',suitcase:'Little travel trunk',ticket:'Old train ticket',compass_nav:'Traveler’s compass',
 book:'Tiny wooden book',glasses:'Round glasses charm',magnifier:'Little magnifying glass',owl:'Ceramic owl',mailbox:'Little mailbox',
 notebook:'Red diary',quill:'Quill pen',envelope:'Wax-sealed letter',scroll:'Ribbon-tied scroll',typewriter:'Tiny typewriter',
 clothespin:'Bird-shaped clothespin',rosette:'Little lace ornament',checker:'Checkerboard tile',paperhat:'Paper hat',soap:'Flower-patterned soap',
 brush:'Little wooden brush',broom:'Miniature broom',bucket:'Light blue bucket',perfume:'Little perfume bottle',wateringcan:'Little watering can',
 whistle:'Yellow bird whistle',pinwheel:'Four-leaf pinwheel',dice:'Colorful die',rainbow:'Rainbow brooch',bowtie:'Red bow tie',
 crown:'Golden crown badge',kaleidoscope:'Kaleidoscope fragment',partyhat:'Polka-dot party hat',tambourine:'Little tambourine',carousel:'Carousel ornament',
 bouquet:'Bouquet brooch',heart_box:'Heart-shaped box',scarf:'Striped scarf',olive:'Olive twig',drop:'Glass teardrop ornament',
 tulip:'Tulip bud',padlock:'Tiny padlock',bandage:'Flower bandage',birdhouse:'Little birdhouse',friendship:'Friendship bracelet'
};
export const treasureName=item=>en?(TREASURE_EN[item[0].slice(2)]||item[2]):item[2];
export const STATIC_EN={
 '灯台の赤ちゃんと小さな灯台さんのお世話を楽しむゲーム':'A cozy game about caring for Lighthouse Baby with Mr. Lighthouse.',
 '進捗は自動保存されます。同じ端末・ブラウザで、続きから遊べます。':'Your progress is saved automatically. Continue playing on the same device and browser.',
 'ただし、プライベートモードでは保存されません。':'However, progress is not saved in private browsing mode.',
 '灯台の赤ちゃんのお世話':'Lighthouse Baby Care','遊ぶ':'Play','灯台の赤ちゃんと灯台さん':'Lighthouse Baby and Mr. Lighthouse',
 '灯台さんと魔法の本':'Mr. Lighthouse and the Magic Book',
 '灯台の赤ちゃん':'Lighthouse Baby',
 '遊び方':'How to play','あそびかた':'How to play','1日目':'Day 1','今の性格':'Personality','すなおな灯台の赤ちゃん':'Sweet-natured Lighthouse Baby',
 '海辺の町の小さなお部屋':'A little room in a seaside town',
 '3Dのお部屋。赤ちゃんをなでたり、犬に触れたりできます。':'A 3D room. Pet the baby or the dogs.',
 'お部屋の準備をしています…':'Getting the room ready…','カメラの距離を切り替える':'Change camera distance','お部屋全体':'Whole room','赤ちゃんの近く':'Close up',
 'おせわ':'Care','チビをよぶ':'Call Chibby','ごはん':'Feed','あそぶ':'Play','ねんね':'Nap','えほん':'Storytime','おそうじ':'Clean','おふろ':'Bath','おさんぽ':'Walk','たからもの':'Treasure',
 'キャラ図鑑':'Characters','たからもの図鑑':'Treasure Book','設定':'Settings','オルゴールの音楽':'Music box BGM','自動保存':'Autosaved',
 '出会った仲間の記録':'Friends we’ve met','とじる':'Close','出会った仲間':'Friends met','おさんぽの記録':'Memories from our walks','種類発見':'Treasures found',
 '性格によって、見つけるたからものが変わるよ。いろいろな性格に育てて、空白を埋めてみよう。':'The treasures you find depend on the baby’s personality. Nurture different personalities and fill your Treasure Book.',
 'ふつう':'Common','めずらしい':'Rare','すごくめずらしい':'Very rare','今の性格を見る':'Current personality','こうかん':'Exchange','チケット':'Tickets','灯台さんのおみせ':'Mr. Lighthouse’s exchange',
 '3D試作版 · 赤ちゃんの要求は実時間で変化します。':'3D prototype · The baby’s needs change in real time.',
 '2D互換版 · 赤ちゃんの要求は実時間で変化します。':'2D mode · The baby’s needs change in real time.',
 'はじめから':'Start over','赤ちゃんの質感':'Baby texture','ふんわり高画質':'Soft & fluffy','赤ちゃんの布の質感と短い産毛を表示':'Show soft fabric and fine fuzz',
 '軽量':'Lightweight','もとのシンプルな質感で表示':'Use the original simple texture',
 '赤ちゃんの様子をよく見てみよう。お腹がすいたり、遊びたくなったり、眠くなったりします。指でなでることもできます。1日おふろに入らないと、赤ちゃんからモワモワが出ます。ごはんの後はトイレに行くので、シーツが汚れたらおそうじしてあげよう。':'Watch the baby closely. It gets hungry, wants to play, and grows sleepy. You can gently pet it, too. If it goes a day without a bath, it gets a little stinky. After meals it uses the toilet pad, so clean up when the pad gets dirty.',
 '赤ちゃんの要求は実時間で変化します。画面を閉じている間も赤ちゃんはお世話を待っています。赤ちゃんが何かを求めるタイミングとお世話の仕方によって、少しずつ性格が変わります。':'The baby’s needs change in real time, even when the game is closed. Its personality gradually changes depending on how and when you care for it.',
 'おさんぽでは性格によって違うたからものを見つけます。図鑑を埋めてみよう。進捗はこのブラウザに自動保存されます。':'The baby finds different treasures on walks depending on its personality. Try to fill your collection. Your progress is saved automatically in this browser.',
 '赤ちゃんの要求がなくなって15秒経つと、チビをよべます。チビは3分間遊びに来ます。チビが帰ってから5分経つと、またよべます。':'When the baby has no requests for 15 seconds, you can call Chibby to play for three minutes. You can call again five minutes after Chibby goes home.',
 'わかった':'Got it!','3D版へ':'3D mode','灯台の赤ちゃんと灯台さんの部屋':'Lighthouse Baby and Mr. Lighthouse’s room',
 '灯台の赤ちゃんをヨシヨシ':'Pet Lighthouse Baby','灯台さんをヨシヨシ':'Pet Mr. Lighthouse','ぐー':'Grrr…'
};
export function localizeDocument(){
 document.documentElement.lang=lang;document.documentElement.dataset.lang=lang;
 const switcher=document.getElementById('language');if(switcher)switcher.value=lang;
 if(!en)return;
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const key=node.nodeValue.trim();if(STATIC_EN[key] && !['SCRIPT','STYLE'].includes(node.parentElement?.tagName))node.nodeValue=node.nodeValue.replace(key,STATIC_EN[key]);
 }
 for(const node of document.querySelectorAll('[aria-label],[title],[alt],meta[name="description"]')){
  for(const a of ['aria-label','title','alt','content'])if(STATIC_EN[node.getAttribute(a)])node.setAttribute(a,STATIC_EN[node.getAttribute(a)]);
 }
}
