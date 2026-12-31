// Character portraits use the existing game models; locked entries show neither
// the character's portrait nor their story until the first actual appearance.
export const CHARACTERS=Object.freeze([
 {id:'baby',name:'灯台の赤ちゃん',description:'謎の赤ちゃん。灯台の下で見つけられて、町の人達に大切にされてる。大きくなったら立派な灯台になる、と思っているらしい。',portrait:'characters/baby.png'},
 {id:'lamp',name:'灯台さん',description:'灯台の妖精。灯台の赤ちゃんの正体を知る唯一の存在で、よき理解者で、お世話好き。',portrait:'characters/lighthouse.png'},
 {id:'alf',name:'アルフ',description:'ラブラドールレトリバーのおじいちゃん。引退した盲導犬。老後の楽しみは灯台の赤ちゃんとのお散歩。',portrait:'characters/alf.png'},
 {id:'rapunzel',name:'ラプンツェル',description:'ラブラドールレトリバーのおじょうさん。引退した盲導犬。灯台の赤ちゃんとたからもの探しをするのが好き。いつもアルフが先に行っちゃうので、灯台の赤ちゃんをお散歩するのはめずらしい。',portrait:'characters/rapunzel.png'},
 {id:'chibi',name:'チビ',description:'灯台さんの愛犬。イギリスの海上の小さな灯台の妖精。チビと一緒だと、灯台の赤ちゃんはいろんなことを一緒にやりたくなる。',portrait:'characters/chibi.png'},
 {id:'amedee',name:'アメデさん',description:'ニューカレドニアにある灯台の妖精。灯台さんたちのお姉さん。絵本の読み聞かせがとっても上手。赤ちゃんはいつまでも聞いていたくなるらしい。',portrait:'characters/amedee.png'},
 {id:'ishikari',name:'イシカリさん',description:'日本の北海道にある灯台の妖精。海の男に憧れる、食いしん坊な灯台さん。一緒に食べると、いつものごはんももっとおいしく感じる。',portrait:'characters/ishikari.png'},
 {id:'arahisa',name:'アラヒサさん',description:'日本の小田原にある灯台の妖精。ちょっぴり神秘的で、おっとりした灯台さん。そばにいると、なんだかよく眠れそうな気がする。',portrait:'characters/arahisa.png'},
 {id:'bradley',name:'ブラッドリーさん',description:'オーストラリアにある灯台の妖精。優しい性格で、ラプンツェルにとても好かれている。一緒におさんぽするのが大好き。',portrait:'characters/bradley.png'}
]);
export const initialCharacters=()=>['baby','lamp'];
export function normalizeCharacters(raw){
 const seen=new Set(initialCharacters());
 if(Array.isArray(raw?.metCharacters)){
  for(const id of raw.metCharacters)if(CHARACTERS.some(c=>c.id===id))seen.add(id);
 }else{
  // Old saves recorded completed walks and previous visits, not encounters.
  if(raw?.walks>=1)seen.add('alf');
  if(raw?.walks>=2)seen.add('rapunzel');
  if(raw?.chibiCalledAt>0&&(raw?.lastTickAt||0)>=raw.chibiCalledAt+6000)seen.add('chibi');
 }
 return CHARACTERS.map(c=>c.id).filter(id=>seen.has(id));
}
export function meetCharacter(state,id){
 if(!CHARACTERS.some(c=>c.id===id))return false;
 state.metCharacters??=initialCharacters();
 if(state.metCharacters.includes(id))return false;
 state.metCharacters.push(id);state.characterNotice=true;return true;
}
export function characterCount(state){return CHARACTERS.filter(c=>state.metCharacters?.includes(c.id)).length;}
export function characterEntries(state){return CHARACTERS.map((c,index)=>state.metCharacters?.includes(c.id)?{...c,number:index+1,unlocked:true}:{number:index+1,name:'？？？',unlocked:false});}
