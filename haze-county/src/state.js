// Shared mutable game state. Modules import S and read/write fields.
export const S={
  mode:'title',          // title | play | dead | win
  ui:null,               // name of open panel or null
  phone:false,
  rt:0,                  // real seconds since load
  scene:null,camera:null,renderer:null,
  quality:'high',
  g:null,                // save-able game data
  actors:[],             // people + zombies + soldiers
  inter:[],              // interactables
  spots:[],              // meet spots
  lights:[],             // light pool sources
  noises:[],
  fx:[],                 // transient effects
  look:null,             // what the crosshair is on
  debug:{},
};
export const KEYS={};
export const MOUSE={dx:0,dy:0,l:false,r:false,lp:false,rp:false};
// cross-module callbacks, filled in by ui/main
export const BUS={say(){},hurt(){},bust(){},toast(){},big(){},kill(){},snatch(){},sfx3(){},flash(){},flash3(){},blood(){},noise(x,z,r){S.noises.push({x,z,r,t:S.rt})},pickup(){},hype(){}};
