// WebAudio synth: every sound is generated, nothing loaded.
export const AU={ctx:null,master:null,sfx:null,amb:null,on:true,vol:.8,nb:null,amb2:null};
export function audioInit(){
  if(AU.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AU.ctx=new C()}catch(e){return}
  const c=AU.ctx;AU.master=c.createGain();AU.master.connect(c.destination);AU.sfx=c.createGain();AU.sfx.connect(AU.master);AU.amb=c.createGain();AU.amb.connect(AU.master);AU.amb.gain.value=.5;setVol();
  const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AU.nb=b;
  // ambience: wind + night drone
  const w=c.createBufferSource();w.buffer=b;w.loop=true;const wf=c.createBiquadFilter();wf.type='lowpass';wf.frequency.value=380;const wg=c.createGain();wg.gain.value=.18;w.connect(wf);wf.connect(wg);wg.connect(AU.amb);w.start();AU.wind={f:wf,g:wg};
  const o=c.createOscillator();o.type='sawtooth';o.frequency.value=55;const of=c.createBiquadFilter();of.type='lowpass';of.frequency.value=160;const og=c.createGain();og.gain.value=0;o.connect(of);of.connect(og);og.connect(AU.amb);o.start();AU.drone={g:og,o};
  const cr=c.createBufferSource();cr.buffer=b;cr.loop=true;const cf=c.createBiquadFilter();cf.type='bandpass';cf.frequency.value=4800;cf.Q.value=8;const cg=c.createGain();cg.gain.value=0;cr.connect(cf);cf.connect(cg);cg.connect(AU.amb);cr.start();AU.crick={g:cg};
  if(c.state==='suspended')c.resume();
}
export function setVol(){if(AU.master)AU.master.gain.value=AU.on?AU.vol:0}
const now=()=>AU.ctx.currentTime;
export function tone(type,f,dur,v=.2,o={}){if(!AU.ctx)return;const c=AU.ctx,t=now()+(o.delay||0);const os=c.createOscillator(),g=c.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);let n=os;if(o.lp){const f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=o.lp;os.connect(f2);n=f2}n.connect(g);g.connect(o.dest||AU.sfx);if(o.pan!=null&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=o.pan;g.disconnect();g.connect(p);p.connect(o.dest||AU.sfx)}os.start(t);os.stop(t+dur+.05)}
export function noise(dur,v=.2,o={}){if(!AU.ctx)return;const c=AU.ctx,t=now()+(o.delay||0);const s=c.createBufferSource();s.buffer=AU.nb;const f=c.createBiquadFilter();f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f||1200,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+dur);if(o.q)f.Q.value=o.q;const g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);let out=g;if(o.pan!=null&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=o.pan;g.connect(p);out=p}out.connect(o.dest||AU.sfx);s.start(t,Math.random()*1.5);s.stop(t+dur+.05)}
export function sfx(n,v=1,pan=null){
  if(!AU.ctx||!AU.on)return;const P={pan};
  switch(n){
    case 'step':noise(.07,.05*v,{f:700+Math.random()*300,type:'bandpass',q:1.2,...P});break;
    case 'stepg':noise(.09,.045*v,{f:420+Math.random()*200,type:'lowpass',...P});break;
    case 'swing':noise(.22,.12*v,{f:2200,to:500,type:'bandpass',q:2});break;
    case 'hit':noise(.12,.35*v,{f:900,to:200,...P});tone('sine',110,.14,.35*v,{to:50,...P});break;
    case 'crit':noise(.18,.45*v,{f:1400,to:180,...P});tone('square',90,.2,.2*v,{to:40,...P});break;
    case 'kill':noise(.35,.3*v,{f:600,to:80,...P});tone('sine',70,.3,.3*v,{to:30,...P});break;
    case 'gun':noise(.45,.85*v,{f:3200,to:120,a:.001,...P});tone('square',140,.12,.35*v,{to:40,...P});break;
    case 'click':tone('square',1800,.03,.08*v);break;
    case 'reload':tone('square',600,.05,.1,{});tone('square',900,.05,.1,{delay:.35});tone('square',400,.08,.12,{delay:.9});break;
    case 'hurt':noise(.2,.35*v,{f:500,to:200});tone('sawtooth',160,.25,.12*v,{to:90});break;
    case 'groan':{const f=70+Math.random()*60;tone('sawtooth',f,.9,.16*v,{to:f*.7,lp:500,a:.15,...P});tone('sawtooth',f*1.5,.8,.06*v,{to:f,lp:700,a:.2,...P});break}
    case 'screech':tone('sawtooth',380,.7,.15*v,{to:160,lp:1600,...P});noise(.5,.12*v,{f:2000,type:'bandpass',q:3,...P});break;
    case 'zhit':noise(.12,.3*v,{f:700,to:150,...P});break;
    case 'ui':tone('sine',880,.06,.07);break;
    case 'open':tone('sine',520,.08,.08);tone('sine',780,.08,.06,{delay:.05});break;
    case 'close':tone('sine',600,.06,.06);tone('sine',420,.07,.06,{delay:.04});break;
    case 'phone':tone('sine',1320,.09,.12);tone('sine',1760,.12,.12,{delay:.11});break;
    case 'cash':tone('square',1046,.06,.08);tone('square',1568,.12,.08,{delay:.07});noise(.15,.08,{f:5000,type:'highpass',delay:.02});break;
    case 'buy':tone('triangle',660,.08,.12);tone('triangle',990,.1,.1,{delay:.07});break;
    case 'bad':tone('square',220,.18,.1);tone('square',160,.25,.1,{delay:.15});break;
    case 'level':[523,659,784,1046].forEach((f,i)=>tone('triangle',f,.22,.13,{delay:i*.1}));break;
    case 'door':noise(.25,.2,{f:300,to:120});tone('sine',90,.2,.15,{to:60});break;
    case 'mix':for(let i=0;i<8;i++)tone('sine',300+Math.random()*500,.08,.05,{delay:i*.12,to:900});break;
    case 'press':noise(.12,.3,{f:400});tone('square',90,.15,.2,{to:50,delay:.05});tone('sine',1400,.05,.06,{delay:.3});break;
    case 'plant':noise(.25,.18,{f:600,to:200});break;
    case 'water':noise(.8,.12,{f:2400,type:'bandpass',q:.8});break;
    case 'harvest':noise(.3,.15,{f:3000,type:'highpass'});tone('triangle',700,.1,.08,{delay:.1});break;
    case 'puff':noise(.6,.16,{f:900,to:300,type:'bandpass',q:.7,a:.1});break;
    case 'exhale':noise(1.1,.14,{f:700,to:250,a:.2});break;
    case 'cough':for(let i=0;i<3;i++)noise(.12,.25,{f:600,to:300,delay:i*.18});break;
    case 'laugh':for(let i=0;i<4;i++)tone('triangle',440+i*20,.1,.1,{delay:i*.12,to:520});break;
    case 'whistle':tone('sine',1800,.18,.15,{to:2400});tone('sine',2400,.25,.15,{delay:.2,to:1500});break;
    case 'siren':for(let i=0;i<4;i++)tone('sawtooth',700,.4,.07,{delay:i*.4,to:1000,lp:1800});break;
    case 'bust':tone('square',300,.3,.15);tone('square',200,.5,.15,{delay:.3});break;
    case 'throw':noise(.2,.12,{f:1500,to:400,type:'bandpass'});break;
    case 'pop':noise(.4,.4,{f:1200,to:200});tone('sine',180,.3,.2,{to:60});noise(1.6,.12,{f:3000,type:'highpass',delay:.1,a:.1});break;
    case 'heli':for(let i=0;i<10;i++)noise(.08,.25*v,{f:300,delay:i*.09});break;
    case 'thunder':noise(2.2,.5*v,{f:300,to:60,a:.03});break;
    case 'eat':noise(.15,.12,{f:1200,type:'bandpass'});noise(.15,.12,{f:1000,type:'bandpass',delay:.25});break;
    case 'zip':noise(.3,.1,{f:3500,type:'bandpass',q:2});break;
    case 'search':noise(.5,.12,{f:1600,type:'bandpass',q:.6});noise(.3,.1,{f:900,delay:.3});break;
    case 'scream':tone('sawtooth',520,.6,.14,{to:300,lp:2200});break;
    case 'heart':tone('sine',55,.15,.4);tone('sine',50,.18,.35,{delay:.22});break;
  }
}
export function sfxAt(n,x,z,lx,lz,ang,v=1,range=40){
  const dx=x-lx,dz=z-lz,d=Math.hypot(dx,dz);if(d>range)return;
  const k=Math.pow(1-d/range,1.6);const a=Math.atan2(dx,dz)-ang;sfx(n,v*k,-Math.sin(a)*.8);
}
export function ambient(dark,inside,rain){
  if(!AU.ctx)return;const t=now();
  AU.wind.g.gain.setTargetAtTime(inside?.04:.12+dark*.1,t,.5);AU.wind.f.frequency.setTargetAtTime(inside?200:300+dark*200,t,.5);
  AU.drone.g.gain.setTargetAtTime(dark*.05,t,1);AU.crick.g.gain.setTargetAtTime(inside?0:dark*.035*(Math.sin(t*7)>0?1:.2),t,.05);
}
