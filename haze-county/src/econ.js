import {S} from './state.js';
import {FX,ING,STRAINS,IT,QN,QM,REP,CUST,mixFx} from './data.js';
import {randomLook} from './people.js';
import {clamp,pick,rr,ri,chance,money,shuffle} from './util.js';

export const INV=24,HOT=8,STASH=40,MAXPOTS=8;
const ADJ={calm:'Chill',buzzed:'Wired',dreamy:'Dream',focused:'Sharp',smooth:'Velvet',frosty:'Frost',sleepy:'Lullaby',giggly:'Giggle',chatty:'Gab',munchies:'Snack',spicy:'Blaze',tingly:'Tingle',euphoric:'Bliss',sweaty:'Swamp',paranoid:'Shadow',floaty:'Cloud',glowing:'Neon',electric:'Volt',cosmic:'Cosmo',deadwalk:'Grave'};
const NOUN={fog:'Fog',static:'Static',ghost:'Ghost',moon:'Moon'};
export const hourOf=t=>Math.floor((((t%1440)+1440)%1440)/60);
export const dayOf=t=>Math.floor(t/1440)+1;
export const isCurfew=t=>{const h=hourOf(t);return h>=22||h<5};

// ---------- items ----------
export function isProduct(it){return it&&(it.id==='bud'||it.id==='vape'||it.id==='grenade')}
export function productName(it){
  if(it.fx.length<=1)return STRAINS[it.strain].n;
  let best=it.fx[1];for(const f of it.fx.slice(1))if(FX[f].m>FX[best].m)best=f;
  return `${ADJ[best]} ${NOUN[it.strain]}${it.fx.length>=5?' XL':it.fx.length>=4?' Max':''}`;
}
export function itemName(it){if(!it)return '';if(it.id==='vape')return productName(it)+' Cart';if(it.id==='bud')return productName(it)+' Buds';if(it.id==='grenade')return productName(it)+' Grenade';return IT[it.id]?.n||it.id}
export function productValue(it){const s=STRAINS[it.strain];let m=1;for(const f of it.fx)m+=FX[f].m;return s.base*m*QM[it.q]}
export const key=it=>it.id+'|'+(it.strain||'')+'|'+(it.fx?it.fx.join(','):'')+'|'+(it.q??'');
const maxStack=it=>IT[it.id]?.cat==='weapon'?1:99;
export function addItem(arr,it,n=it.n||1){
  const base=Object.assign({},it);delete base.n;if(base.fx)base.fx=[...base.fx];
  for(const s of arr)if(s&&key(s)===key(base)&&s.n<maxStack(s)){const k=Math.min(n,maxStack(s)-s.n);s.n+=k;n-=k;if(!n)return 0}
  for(let i=0;i<arr.length&&n>0;i++)if(!arr[i]){const k=Math.min(n,maxStack(base));arr[i]=Object.assign({},base,{n:k});n-=k}
  return n;
}
export function count(arr,pred){let c=0;for(const s of arr)if(s&&pred(s))c+=s.n;return c}
export function take(arr,pred,n){for(let i=arr.length-1;i>=0&&n>0;i--){const s=arr[i];if(s&&pred(s)){const k=Math.min(n,s.n);s.n-=k;n-=k;if(s.n<=0)arr[i]=null}}return n===0}
export const hasId=id=>s=>s.id===id;
export function give(it,n){const left=addItem(S.g.inv,it,n);if(left>0){const l2=addItem(S.g.stash,it,left);if(l2>0)note('Bag and stash are full!','bad');else note(`Bag full: ${left} sent to your stash.`)}}
// ---------- notifications (UI hooks these) ----------
export const HOOK={note:()=>{},big:()=>{},msg:()=>{},sfx:()=>{},rep:()=>{}};
export const note=(t,k)=>HOOK.note(t,k);

// ---------- new game ----------
export function newGameData(){
  const g={t:480,cash:150,xp:0,rep:0,heat:0,hp:100,stam:100,inv:Array(INV).fill(null),hot:0,stash:Array(STASH).fill(null),
    pots:[],potsOwned:2,growLight:false,cust:{},orders:[],msgs:[],recipes:{},tut:0,stats:{deals:0,earned:0,kills:0,mixed:0,pressed:0,busts:0,samples:0,days:1},
    runner:false,ticket:false,evacDay:0,lastDay:1,oid:0,mid:0,ammo:0,mag:0,flags:{}};
  S.g=g;
  for(let i=0;i<MAXPOTS;i++)g.pots.push({s:null,grown:0,dryAt:0,dry:0,fert:0});
  addItem(g.inv,{id:'bat'});
  addItem(g.inv,{id:'vape',strain:'fog',fx:['calm'],q:1},8);
  addItem(g.inv,{id:'bud',strain:'fog',fx:['calm'],q:1},6);
  addItem(g.inv,{id:'seed_fog'},3);addItem(g.inv,{id:'ing_lemon'},3);addItem(g.inv,{id:'cart'},10);addItem(g.inv,{id:'bandage'},2);addItem(g.inv,{id:'burrito'},1);
  addItem(g.stash,{id:'ing_coldbrew'},2);addItem(g.stash,{id:'ing_honey'},2);addItem(g.stash,{id:'seed_fog'},2);
  for(const [id,c] of Object.entries(CUST))g.cust[id]={on:!!c.start,look:randomLook(),add:c.start?.12:0,loy:0,deals:0,next:c.start?Infinity:Infinity,known:[],cool:0};
  pushMsg('rocco',"Welcome to Haze County, kid. Day 40 of the quarantine. Your pots are in the back room: plant a seed, water it, and it'll be ready in a few hours. You've got 8 carts already pressed, so go make some money. Marcus is gonna text you soon.");
  return g;
}
// ---------- messages ----------
export function pushMsg(from,text,extra={}){const g=S.g;const m=Object.assign({id:++g.mid,from,text,t:g.t,read:false},extra);g.msgs.unshift(m);if(g.msgs.length>60)g.msgs.pop();HOOK.msg(m);return m}

// ---------- reputation / heat ----------
export function repLevel(xp){let r=0;for(let i=0;i<REP.length;i++)if(xp>=REP[i].xp)r=i;return r}
export function gainXP(n){const g=S.g;const before=g.rep;g.xp+=Math.round(n);g.rep=repLevel(g.xp);
  if(g.rep>before){HOOK.rep(g.rep);const un=[];for(const [k,v] of Object.entries(IT))if(v.rep===g.rep&&v.price)un.push(v.n);
    pushMsg('rocco',`Word's getting around. You're a ${REP[g.rep].n} now. New stock unlocked: ${un.join(', ')||'nothing new, but people trust you more'}.`);
    // referral: unlock a new customer
    const locked=Object.keys(g.cust).filter(id=>!g.cust[id].on);if(locked.length){const id=pick(locked);unlockCust(id,'referral')}}}
export function addHeat(n){S.g.heat=clamp(S.g.heat+n,0,100)}

// ---------- grow pots ----------
export function potState(p){if(!p.s)return 'empty';const st=STRAINS[p.s];if(p.grown>=st.grow)return 'ready';return S.g.t>=p.dryAt?'dry':'growing'}
export function potProgress(p){return p.s?clamp(p.grown/STRAINS[p.s].grow,0,1):0}
export function plant(i,strain){const g=S.g,p=g.pots[i];if(!take(g.inv,hasId('seed_'+strain),1))return false;Object.assign(p,{s:strain,grown:0,dryAt:g.t,dry:0,fert:0});if(g.tut===1)g.tut=2;return true}
export function water(i){const p=S.g.pots[i];p.dryAt=S.g.t+200;if(S.g.tut===2)setTut(3);return true}
export function fertilize(i){const p=S.g.pots[i];if(p.fert||!take(S.g.inv,hasId('fert'),1))return false;p.fert=1;return true}
export function harvest(i){const g=S.g,p=g.pots[i];const st=STRAINS[p.s];let q=0;if(p.dry<90)q++;if(p.fert)q++;if(g.growLight)q++;q=Math.min(3,q);
  const n=ri(6,8)+(g.growLight?2:0)-(p.dry>200?2:0);give({id:'bud',strain:p.s,fx:[st.fx],q},n);p.s=null;p.grown=0;return {n,q}}
export function tickPots(dm){for(const p of S.g.pots){if(!p.s)continue;if(S.g.t>=p.dryAt){p.dry+=dm}else p.grown+=dm}}

// ---------- mixing / pressing ----------
export function mixPreview(it,ingId){return mixFx(it.fx,ingId)}
export function doMix(slot,ingId,n){
  const g=S.g,it=g.inv[slot];if(!it||it.id!=='bud')return null;n=Math.min(n,it.n,count(g.inv,hasId('ing_'+ingId)));if(n<=0)return null;
  const fx=mixFx(it.fx,ingId);const out={id:'bud',strain:it.strain,fx,q:it.q};
  take(g.inv,hasId('ing_'+ingId),n);it.n-=n;if(it.n<=0)g.inv[slot]=null;give(out,n);
  const k=out.strain+':'+fx.join(',');const isNew=!g.recipes[k];g.recipes[k]={strain:out.strain,fx,name:productName(out),val:Math.round(productValue(Object.assign({},out,{q:1}))),from:it.fx.join(',')+'+'+ingId};
  g.stats.mixed+=n;if(g.tut===5)setTut(6);
  return {out,isNew,n};
}
export function doPress(slot,n){const g=S.g,it=g.inv[slot];if(!it||it.id!=='bud')return null;n=Math.min(n,it.n,count(g.inv,hasId('cart')));if(n<=0)return null;
  take(g.inv,hasId('cart'),n);it.n-=n;if(it.n<=0)g.inv[slot]=null;const out={id:'vape',strain:it.strain,fx:[...it.fx],q:it.q};give(out,n);g.stats.pressed+=n;if(g.tut===6)setTut(7);return {out,n}}
export function doGrenade(slot){const g=S.g,it=g.inv[slot];if(!it||it.id!=='bud'||it.n<3||!count(g.inv,hasId('shell')))return null;
  take(g.inv,hasId('shell'),1);it.n-=3;if(it.n<=0)g.inv[slot]=null;const out={id:'grenade',strain:it.strain,fx:[...it.fx],q:it.q};give(out,1);return out}

// ---------- customers ----------
export function matchScore(c,fx){const pref=CUST[c].pref;let hit=0;for(const p of pref)if(fx.includes(p))hit++;let s=Math.min(1,hit/Math.min(2,pref.length));for(const f of fx)if(FX[f].bad)s-=.15;return clamp(s,0,1)}
export function willing(cid,it,qty){const c=CUST[cid],cs=S.g.cust[cid];let m=matchScore(cid,it.fx);let qpen=Math.max(0,c.q-it.q)*.22;
  const unit=productValue(it)*(.72+.5*m)*c.w*(1+.3*cs.add)*(isCurfew(S.g.t)?1.3:1)*(1-qpen);return unit*qty}
export function acceptChance(W,ask){return clamp((W*1.15-ask)/(W*.42),0,1)}
export function moodOf(p){return p>.85?['Thrilled','#6ef2c9']:p>.55?['Interested','#b8e86e']:p>.25?['Hesitant','#f2c230']:p>0?['Annoyed','#ff9a3c']:['Insulted','#ff5a5a']}
export function unlockCust(id,how){const cs=S.g.cust[id];if(cs.on)return;cs.on=true;cs.add=Math.max(cs.add,.1);cs.next=S.g.t+ri(30,90);
  pushMsg(id,how==='referral'?`Hey, ${CUST[id].n.split(' ')[0]} here. A friend gave me your number. I'll text when I need something.`:`That sample was good. Real good. Save my number.`);}
export function wantText(cid){const p=CUST[cid].pref;return p.length>1?`${FX[p[0]].n} or ${FX[p[1]].n}`:FX[p[0]].n}
export function newOrder(cid){
  const g=S.g,cs=g.cust[cid];const near=S.spots.map(s=>[Math.hypot(s.x-S.px,s.z-S.pz),s]).sort((a,b)=>a[0]-b[0]);
  let spot;if(g.stats.deals===0)spot=near.find(e=>e[0]>25)[1];else{const pool=near.filter(e=>e[0]>30).slice(0,5+g.rep);spot=pick(pool.length?pool:near)[1];if(spot.name==='Hospital Gate'&&g.rep<2)spot=pick(near.slice(1,5))[1]}
  const qty=clamp(1+Math.floor(cs.add*3+Math.random()*1.3),1,6);
  const o={id:++g.oid,cid,qty,spot:spot.name,sx:spot.x,sz:spot.z,t0:g.t,acceptBy:g.t+45,due:null,status:'pending',look:JSON.parse(JSON.stringify(cs.look)),tries:0};
  g.orders.unshift(o);if(g.orders.length>40)g.orders.pop();
  const lead=pick(["Need","Can you bring","Looking for","Yo, I need","Hook me up with"]);
  pushMsg(cid,`${lead} ${qty} cart${qty>1?'s':''}. ${wantText(cid)} if you've got it. Meet me at the ${spot.name}.`,{order:o.id});
  cs.next=Infinity;HOOK.sfx('phone');return o;
}
export function acceptOrder(o){const g=S.g;o.status='active';o.due=g.t+ri(75,110)+Math.round(Math.hypot(o.sx-S.px,o.sz-S.pz)/3);if(g.tut===3)setTut(4);return o}
export function declineOrder(o){o.status='declined';S.g.cust[o.cid].next=S.g.t+ri(120,240)}
export function closeOrder(o,ok){o.status=ok?'done':'failed';const cs=S.g.cust[o.cid];cs.next=S.g.t+Math.round(300-cs.add*170+ri(0,80));if(!ok){cs.add=Math.max(0,cs.add-.05);cs.loy--}}
export function tickOrders(){
  const g=S.g;const h=hourOf(g.t);
  for(const o of g.orders){if(o.status==='pending'&&g.t>o.acceptBy){o.status='expired';g.cust[o.cid].next=g.t+ri(60,180)}
    if(o.status==='active'&&g.t>o.due+30){closeOrder(o,false);pushMsg(o.cid,pick(["Forget it. I found someone else.","You stood me up. Not cool.","Waited forever. I'm out."]));HOOK.sfx('bad')}}
  if(g.tut<3&&g.t>600)setTut(3);
  if(h<7&&h>=2)return;
  const busy=new Set(g.orders.filter(o=>o.status==='pending'||o.status==='active').map(o=>o.cid));
  if(busy.size>=2+Math.floor(g.rep/2))return;
  for(const [id,cs] of Object.entries(g.cust))if(cs.on&&!busy.has(id)&&g.t>=cs.next&&g.tut>=3){newOrder(id);break}
}
export function dealDone(o,it,qty,price,m){
  const g=S.g,cs=g.cust[o.cid];g.cash+=price;g.stats.deals++;g.stats.earned+=price;
  cs.add=clamp(cs.add+.07+.12*m,0,1);cs.loy++;cs.deals++;for(const f of it.fx)if(CUST[o.cid].pref.includes(f)&&!cs.known.includes(f))cs.known.push(f);
  gainXP(price/5+m*12+qty*2);closeOrder(o,true);if(g.tut===4)setTut(5);
}
export function setTut(n){const g=S.g;g.tut=n;HOOK.sfx('ui');if(n===3){g.cust.marcus.next=g.t+3;g.cust.priya.next=g.t+100;g.cust.gus.next=g.t+170}}
export const TUT=['Open your phone (P) and read Rocco’s text.','Plant a seed: look at a grow pot in the back room and press E.','Water the pot: press E on it again. Pots dry out, keep them watered.','Wait for Marcus to text you an order, then accept it on your phone (P).','Go to the meet. Find the person matching the description and press E to deal.','Mix: add Lemon Rind to your Fog Kush buds at the mixing station.','Press your new mix into carts at the cart press.','Sell your mixes, keep pots growing, and level up your rep. Goal: $20,000 for an evac seat.'];
