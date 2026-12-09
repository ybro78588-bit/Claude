// ---------- effects ----------
// mult: price bonus. z: what a haze grenade with this effect does to the dead. p: what it does to you.
export const FX={
  calm:{n:'Calm',c:'#7fd1ff',m:.10,z:'slow',p:'calm'},
  buzzed:{n:'Buzzed',c:'#ffd23f',m:.22,z:'haste',p:'speed'},
  dreamy:{n:'Dreamy',c:'#b59bff',m:.20,z:'sleep',p:'dreamy'},
  focused:{n:'Focused',c:'#4fe3c1',m:.16,z:null,p:'focus'},
  smooth:{n:'Smooth',c:'#f7c59f',m:.30,z:'slow',p:'calm'},
  frosty:{n:'Frosty',c:'#bff4ff',m:.34,z:'freeze',p:'frost'},
  sleepy:{n:'Sleepy',c:'#6c7bd9',m:.10,z:'sleep',p:'sleepy'},
  giggly:{n:'Giggly',c:'#ff8fd6',m:.26,z:'dance',p:'giggle'},
  chatty:{n:'Chatty',c:'#ffb36b',m:.20,z:'dance',p:null},
  munchies:{n:'Munchies',c:'#e5a04b',m:.12,z:null,p:'heal'},
  spicy:{n:'Spicy',c:'#ff5a36',m:.38,z:'burn',p:'spicy'},
  tingly:{n:'Tingly',c:'#ff7ab0',m:.29,z:'slow',p:null},
  euphoric:{n:'Euphoric',c:'#ffe66d',m:.18,z:'dance',p:'euphoric'},
  sweaty:{n:'Sweaty',c:'#9bb06a',m:0,bad:1,z:null,p:null},
  paranoid:{n:'Paranoid',c:'#c2414f',m:0,bad:1,z:'flee',p:'paranoid'},
  floaty:{n:'Floaty',c:'#9fe8ff',m:.40,z:'float',p:'jump'},
  glowing:{n:'Glowing',c:'#9dff5c',m:.48,z:'glow',p:'nightvision'},
  electric:{n:'Electric',c:'#5cc8ff',m:.50,z:'shock',p:'speed'},
  cosmic:{n:'Cosmic',c:'#c86bff',m:.66,z:'float',p:'lowgrav'},
  deadwalk:{n:'Dead Walk',c:'#79b85f',m:.56,z:'ignore',p:'deadwalk'},
};
export const FXDESC={slow:'slows them down',haste:'makes them faster (oops)',sleep:'knocks them out',freeze:'freezes them solid',dance:'makes them dance',burn:'sets them burning',flee:'scares them off',float:'lifts them into the air',glow:'lights them up',shock:'shocks them',ignore:'makes them ignore you'};

// ---------- ingredients ----------
// add: effect it adds. t: transforms applied to effects already in the mix.
export const ING={
  lemon:{n:'Lemon Rind',price:3,rep:0,add:'focused',t:{sleepy:'buzzed',paranoid:'calm',munchies:'smooth'},col:'#f5d547',shape:'fruit'},
  coldbrew:{n:'Cold Brew',price:4,rep:0,add:'buzzed',t:{calm:'chatty',dreamy:'focused',sweaty:'spicy'},col:'#5a3a24',shape:'can'},
  honey:{n:'Honey Stick',price:4,rep:0,add:'smooth',t:{spicy:'euphoric',buzzed:'giggly',paranoid:'dreamy'},col:'#f0a92e',shape:'stick'},
  menthol:{n:'Menthol Crystals',price:6,rep:1,add:'frosty',t:{spicy:'tingly',calm:'floaty',sweaty:'calm'},col:'#bff4ff',shape:'jar'},
  syrup:{n:'Cough Syrup',price:5,rep:1,add:'sleepy',t:{giggly:'dreamy',buzzed:'paranoid',focused:'calm'},col:'#9a2b5e',shape:'bottle'},
  hotsauce:{n:'Hot Sauce',price:5,rep:1,add:'spicy',t:{frosty:'tingly',smooth:'sweaty',dreamy:'euphoric'},col:'#d9341f',shape:'bottle'},
  gum:{n:'Bubble Gum',price:4,rep:2,add:'giggly',t:{focused:'chatty',sleepy:'floaty',tingly:'euphoric'},col:'#ff8fd6',shape:'pack'},
  glow:{n:'Glow Stick Juice',price:9,rep:2,add:'glowing',t:{euphoric:'cosmic',calm:'paranoid',floaty:'electric'},col:'#9dff5c',shape:'vial'},
  gummies:{n:'Energy Gummies',price:6,rep:3,add:'chatty',t:{sleepy:'buzzed',dreamy:'electric',smooth:'giggly'},col:'#ff7a2e',shape:'pack'},
  lavender:{n:'Lavender Oil',price:7,rep:3,add:'calm',t:{paranoid:'smooth',electric:'floaty',spicy:'munchies',sweaty:'dreamy'},col:'#a98bdc',shape:'vial'},
  brine:{n:'Pickle Brine',price:3,rep:4,add:'munchies',t:{giggly:'sweaty',glowing:'frosty',euphoric:'spicy',chatty:'paranoid'},col:'#9bbf3a',shape:'jar'},
  acid:{n:'Battery Acid',price:12,rep:5,add:'electric',t:{calm:'deadwalk',tingly:'glowing',frosty:'cosmic'},col:'#e0ff3a',shape:'battery'},
};
export const MAXFX=8;
export function mixFx(fx,ingId){
  const ing=ING[ingId];const out=[...fx];
  for(let i=0;i<out.length;i++){const to=ing.t[out[i]];if(to&&!out.includes(to))out[i]=to}
  if(!out.includes(ing.add)&&out.length<MAXFX)out.push(ing.add);
  return out;
}

// ---------- strains ----------
export const STRAINS={
  fog:{n:'Fog Kush',seed:10,base:38,fx:'calm',rep:0,grow:240,col:'#7fb46a'},
  static:{n:'Sour Static',seed:22,base:46,fx:'buzzed',rep:1,grow:300,col:'#c6d65a'},
  ghost:{n:'Ghost OG',seed:38,base:56,fx:'dreamy',rep:3,grow:360,col:'#b7c8e8'},
  moon:{n:'Moonrock Haze',seed:60,base:72,fx:'euphoric',rep:5,grow:420,col:'#e8d27a'},
};
export const QN=['Dirt','Mid','Fire','Exotic'],QM=[.75,1,1.28,1.6],QC=['#9a8f7a','#c9c9c9','#ff9a3c','#c86bff'];

// ---------- items ----------
// cat: weapon | ing | seed | food | med | tool | misc | product
export const IT={
  fists:{n:'Fists',cat:'weapon',dmg:9,range:1.7,cd:.45,kb:3},
  bat:{n:'Baseball Bat',cat:'weapon',dmg:34,range:2.3,cd:.62,kb:6,price:60,rep:0,desc:'Reliable. Two hits drops most walkers.'},
  machete:{n:'Machete',cat:'weapon',dmg:58,range:2.2,cd:.5,kb:4,price:220,rep:1,desc:'Fast and brutal.'},
  pistol:{n:'9mm Pistol',cat:'weapon',gun:1,dmg:42,cd:.22,mag:12,price:650,rep:2,desc:'Headshots kill. Every shot is heard for blocks.'},
  ammo:{n:'9mm Rounds',cat:'misc',price:24,rep:2,pack:12,desc:'A box of 12.'},
  cart:{n:'Empty Cart',cat:'misc',price:3,rep:0,pack:5,desc:'Glass vape cartridge, 1g.'},
  shell:{n:'Haze Shell',cat:'misc',price:30,rep:2,desc:'Load with 3 buds at the cart press to make a haze grenade.'},
  grenade:{n:'Haze Grenade',cat:'throw',desc:'Throw it. The dead inside the cloud get your product’s effects.'},
  fert:{n:'Fertilizer',cat:'misc',price:12,rep:0,desc:'Use on a planted pot for +1 quality.'},
  bandage:{n:'Bandage',cat:'med',heal:20,price:8,rep:0,desc:'Restores 20 health.'},
  medkit:{n:'Med Kit',cat:'med',heal:70,price:45,rep:1,desc:'Restores 70 health.'},
  burrito:{n:'Gas Station Burrito',cat:'food',heal:12,price:6,rep:0,desc:'+12 health. Questionable.'},
  energy:{n:'Volt Energy',cat:'food',stam:1,price:5,rep:0,desc:'Sprint without tiring for a minute.'},
  ticket:{n:'Evac Seat',cat:'misc',price:20000,rep:4,desc:'A seat on the last chopper out.'},
};
for(const [k,v] of Object.entries(ING))IT['ing_'+k]={n:v.n,cat:'ing',ing:k,price:v.price,rep:v.rep,pack:5,desc:`Adds ${FX[v.add].n}. Transforms: ${Object.entries(v.t).map(([a,b])=>FX[a].n+'→'+FX[b].n).join(', ')}.`};
for(const [k,v] of Object.entries(STRAINS))IT['seed_'+k]={n:v.n+' Seed',cat:'seed',strain:k,price:v.seed,rep:v.rep,desc:`Grows ${v.n} (${FX[v.fx].n}). About ${Math.round(v.grow/60)} hours.`};

// ---------- reputation ----------
export const REP=[{n:'Street Rat',xp:0},{n:'Corner Hustler',xp:120},{n:'Cloud Dealer',xp:340},{n:'Haze Merchant',xp:700},{n:'Fog Baron',xp:1200},{n:'Smoke Kingpin',xp:1900},{n:'County Legend',xp:2800}];

// ---------- appearance vocab ----------
export const COLORS={Red:'#b8322c',Blue:'#2e62c4',Green:'#2f8f44',Yellow:'#e3b52a',Orange:'#dd6a26',Purple:'#7144b8',Pink:'#e06aa6',Black:'#232326',White:'#e9e7e1',Grey:'#83878d',Brown:'#6f4a2a',Teal:'#1d9a95',Navy:'#22305c',Olive:'#5d6b2c',Maroon:'#6a1f2b'};
export const TOPS=['Hoodie','T-shirt','Jacket','Tank top','Flannel','Vest'];
export const HATS=['Cap','Beanie','Cowboy hat','Bucket hat'];
export const ACCS=['Sunglasses','Backpack','Scarf','Face mask','Headphones','Gold chain'];
export const SKINS=['#f1c9a5','#e0ac85','#c68c5a','#a8693f','#7d4a2a','#5a341e'];
export const HAIRC=['#1c1612','#3b2618','#6b4423','#a8743a','#d8b46a','#8a8a8a','#b8402a'];

// ---------- customers ----------
// pref: effects they love. q: min quality they accept. w: wealth multiplier. area: neighbourhood hint
export const CUST={
  marcus:{n:'Marcus Bell',bio:'Ex-trucker. Talks about his rig like it’s a lost dog.',pref:['calm','focused'],q:0,w:1,start:1},
  priya:{n:'Priya Nair',bio:'Field medic. Stitches people up all day, needs to unwind.',pref:['calm','smooth','sleepy'],q:1,w:1.15,start:1},
  gus:{n:'Gus Okafor',bio:'Mechanic. Grease to the elbows. Likes it loud.',pref:['buzzed','spicy'],q:0,w:1,start:1},
  tasha:{n:'Tasha Reyes',bio:'Runs the motel front desk with a shotgun under it.',pref:['giggly','chatty'],q:1,w:1.1},
  kenji:{n:'Kenji Moto',bio:'Former line cook. Craves flavor.',pref:['munchies','spicy','smooth'],q:1,w:1.05},
  lou:{n:'Lou Brennan',bio:'Retired cop. Pretends he doesn’t know what you do.',pref:['calm','dreamy'],q:2,w:1.35},
  rosa:{n:'Rosa Delgado',bio:'Teacher who still holds class in the church basement.',pref:['focused','euphoric'],q:1,w:1.1},
  mo:{n:'Mo Haddad',bio:'Scavenger. Knows every rooftop in town.',pref:['buzzed','electric','floaty'],q:1,w:1.2},
  wren:{n:'Wren Kowalski',bio:'Paints murals over the quarantine notices.',pref:['tingly','glowing','cosmic'],q:2,w:1.25},
  vince:{n:'Vince Arlo',bio:'Ran the pawn shop. Still haggles like it’s open.',pref:['smooth','frosty'],q:1,w:.95},
  dee:{n:'Dee Hampton',bio:'Night nurse. Never sleeps. Never.',pref:['sleepy','dreamy','calm'],q:2,w:1.3},
  ozzy:{n:'Ozzy Park',bio:'Skater kid who survived on vending machines.',pref:['giggly','floaty','euphoric'],q:0,w:.9},
  harlan:{n:'Harlan Pike',bio:'Militia quartermaster. Off the books, obviously.',pref:['frosty','electric','focused'],q:3,w:1.6},
  june:{n:'June Albright',bio:'Radio host on KHZE. Broadcasts to nobody.',pref:['chatty','euphoric','cosmic'],q:2,w:1.4},
  cal:{n:'Cal Whitaker',bio:'Farmer from outside the wall. Got stuck in.',pref:['calm','munchies'],q:0,w:.9},
  nadia:{n:'Nadia Volkov',bio:'Chemist. Has opinions about your mixes.',pref:['cosmic','electric','deadwalk'],q:3,w:1.7},
};
export const CUST_LINES={
  hello:['You holding?','Hey, you the vape guy?','Make it quick, the dead are restless.','Finally. My hands are shaking.','Took you long enough.'],
  wrong:['Uh... who are you?','Wrong person, friend.','Don’t know what you’re talking about.','Back off or I scream.','I’m just waiting for my sister.'],
  good:['Oh that hits. You’re a legend.','Exactly what I needed.','Pleasure doing business.','I’ll be texting you again.','Now THAT’s a cloud.'],
  meh:['It’s... fine.','Not really my thing, but okay.','Next time bring the good stuff.'],
};
export const RUMORS=['The dead hate bright light? No. They LOVE it. Kill your flashlight if you’re being followed.','Militia sweeps start at 10 PM. Be indoors or be fast.','Somebody said frost mixes freeze the dead solid. Worth a try.','Hospital’s crawling with them. Good stuff in the dumpsters though.','Rocco’s got a chopper guy. Costs a fortune.','Narcs wear earpieces. Look at the ears before you hand anything over.','Battery acid in a cart? Nadia swears it makes the dead think you’re one of them.','Buyers change outfits every day. Read the text twice.'];
export const MALE=['Earl','Dante','Hector','Wes','Boone','Raul','Tyrell','Clint','Aaron','Pete','Luis','Ike'];
export const FEMALE=['Maya','Grace','Lena','Tori','Imani','Beth','Carmen','Joy','Sasha','Ruth','Ava','Nell'];
