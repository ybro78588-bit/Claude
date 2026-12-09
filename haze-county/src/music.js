// Procedural lo-fi trap beat: kick, clap, hats with rolls, gliding 808, dusty keys, vinyl crackle.
import {AU} from './audio.js';
const M={bus:null,mode:'off',step:0,next:0,timer:null,bpm:82,want:0,cur:0,filt:null,crack:null};
const mtof=m=>440*Math.pow(2,(m-69)/12);
// Am9 · Fmaj9 · Dm9 · E7(b9)
const CH=[[57,60,64,67,71],[53,57,60,64,67],[50,53,57,60,64],[52,56,59,62,65]],ROOT=[33,29,26,28];
const KICK=[1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0],HAT=[1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,1];
function impulse(c,sec){const n=c.sampleRate*sec,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}return b}
export function musicInit(){
  if(!AU.ctx||M.bus)return;const c=AU.ctx;
  M.bus=c.createGain();M.bus.gain.value=0;M.filt=c.createBiquadFilter();M.filt.type='lowpass';M.filt.frequency.value=16000;M.filt.Q.value=.7;
  const rev=c.createConvolver();rev.buffer=impulse(c,2.4);const rs=c.createGain();rs.gain.value=.22;
  M.mix=c.createGain();M.mix.connect(M.filt);M.mix.connect(rs);rs.connect(rev);rev.connect(M.filt);M.filt.connect(M.bus);M.bus.connect(AU.master);
  const cr=c.createBufferSource();cr.buffer=AU.nb;cr.loop=true;const cf=c.createBiquadFilter();cf.type='highpass';cf.frequency.value=3500;const cg=c.createGain();cg.gain.value=.012;cr.connect(cf);cf.connect(cg);cg.connect(M.mix);cr.start();
  M.timer=setInterval(sched,25);M.next=c.currentTime+.1;
}
export function setMusic(mode){M.mode=mode}
function env(g,t,a,v,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
function osc(type,f,t,dur,v,dest,o={}){const c=AU.ctx,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.tt||dur));if(o.det)s.detune.value=o.det;env(g,t,o.a||.005,v,dur);s.connect(g);if(o.lp){const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=o.lp;g.connect(l);l.connect(dest)}else g.connect(dest);s.start(t);s.stop(t+dur+.1)}
function nz(t,dur,v,dest,type,f,q=1){const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.nb;s.playbackRate.value=1+Math.random()*.2;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();env(g,t,.002,v,dur);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*1.5);s.stop(t+dur+.05)}
function sched(){
  const c=AU.ctx;if(!c||!M.bus)return;
  const target=M.mode==='off'?0:M.mode==='safe'?.5:M.mode==='high'?.62:.7;
  M.bus.gain.setTargetAtTime(target*.55,c.currentTime,.8);
  const fq=M.mode==='high'?900+700*Math.sin(c.currentTime*.6):M.mode==='safe'?5200:16000;M.filt.frequency.setTargetAtTime(fq,c.currentTime,.3);
  if(M.mode==='off'&&M.bus.gain.value<.002){M.next=c.currentTime+.05;return}
  const sd=60/M.bpm/4;
  while(M.next<c.currentTime+.15){play(M.step,M.next,sd);M.step=(M.step+1)%64;M.next+=sd}
}
function play(step,t,sd){
  const bar=step>>4,s=step&15,d=M.mix,full=M.mode!=='safe';
  if(s===0){for(const n of CH[bar]){osc('triangle',mtof(n),t,sd*15,.045,d,{a:.02,det:(Math.random()-.5)*14,lp:1500});osc('sine',mtof(n+12),t,sd*6,.012,d,{a:.01,lp:3000})}}
  if(s===8&&bar%2===1)for(const n of CH[bar].slice(2))osc('triangle',mtof(n+12),t,sd*3,.02,d,{lp:2200});
  if(KICK[s]||(bar===3&&s===13)){osc('sine',150,t,.32,.55,d,{to:42,tt:.12});if(full)osc('sine',mtof(ROOT[bar]),t,sd*(s===0?7:3.5),.32,d,{a:.01,to:s===10&&bar===1?mtof(ROOT[bar]+7):undefined,tt:.3})}
  if(s===8){nz(t,.18,.32,d,'bandpass',1500,.8);nz(t+.012,.12,.2,d,'bandpass',2300,1.2);osc('triangle',190,t,.08,.12,d)}
  if(full&&s===4&&bar===2)nz(t,.15,.12,d,'bandpass',1800,.8);
  if(HAT[s]){nz(t,.035,s%4===0?.09:.06,d,'highpass',8000);if(bar===3&&s>=12){nz(t+sd/3,.03,.05,d,'highpass',9000);nz(t+sd*2/3,.03,.05,d,'highpass',9000)}}
  if(Math.random()<.02)nz(t,.01,.2,d,'highpass',2500);
}
