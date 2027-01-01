// Runnable reference for doc/scoring.md. Illustrative label values; additive ratings are assumed.
const T={energy:[335,670,1005,1340,1675,2010,2345,2680,3015,3350],energyB:[30,90,150,210,240,270,300,330,360,390],
sugars:[3.4,6.8,10,14,17,20,24,27,31,34,37,41,44,48,51],sugarsB:[.5,2,3.5,5,6,7,8,9,10,11],sat:[1,2,3,4,5,6,7,8,9,10],
salt:Array.from({length:20},(_,i)=>(i+1)*2/10),eSat:[120,240,360,480,600,720,840,960,1080,1200],ratio:[10,16,22,28,34,40,46,52,58,64],
fibre:[3,4.1,5.2,6.3,7.4],prot:[2.4,4.8,7.2,9.6,12,14,17],protB:[1.2,1.5,1.8,2.1,2.4,2.7,3]};
const p=(v,t)=>t.filter(x=>v>x).length, pge=(v,t)=>t.filter(x=>v>=x).length;
const A={general:[[-6,100],[0,80],[2,65],[10,45],[18,25],[40,0]],fat:[[-10,100],[-6,80],[2,65],[10,45],[18,25],[30,0]],beverage:[[-4,79],[2,65],[6,45],[9,25],[18,0]]};
const lerp=(x,a)=>{if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<=a[i][0]){const[[x0,y0],[x1,y1]]=[a[i-1],a[i]];return y0+(x-x0)*(y1-y0)/(x1-x0)}return a.at(-1)[1]};
function food(d){const c=d.cat||'general',b=c=='beverage',f=c=='fat';
 if(d.water)return{pts:null,nut:100,score:100};
 const neg=(f?p(d.sat*37,T.eSat):p(d.kj,b?T.energyB:T.energy))+p(d.sug,b?T.sugarsB:T.sugars)+(f?pge(d.fat?d.sat/d.fat*100:0,T.ratio):p(d.sat,T.sat))+p(d.salt,T.salt)+(b&&d.sweet?4:0);
 const v=d.fvl||0,fv=b?(v>80?6:v>60?4:v>40?2:0):(v>80?5:v>60?2:v>40?1:0);
 let pr=p(d.prot,b?T.protB:T.prot);if(d.red)pr=Math.min(2,pr);
 const cp=b||d.cheese||(f?neg<7:neg<11);
 const pts=neg-fv-p(d.fib||0,T.fibre)-(cp?pr:0);
 const nut=Math.round(lerp(pts,A[c]));const ad=d.add||[];
 const pen=Math.min(40,ad.reduce((s,t)=>s+[0,2,8,20][t],0));
 let s=Math.max(0,nut-pen);const cap=ad.includes(3);if(cap)s=Math.min(s,49);return{neg,pts,nut,pen,cap,score:s}}
const ex={
'Rolled oats':{kj:1550,sug:1,fat:7,sat:1.2,salt:.02,fib:9,prot:13},
'Plain yoghurt, whole':{kj:270,sug:4.5,fat:3.5,sat:2.3,salt:.12,fib:0,prot:4},
'Wholemeal bread, 1 tier-1 additive':{kj:980,sug:3.5,fat:2.5,sat:.5,salt:1,fib:7,prot:10,add:[1]},
'Chocolate-hazelnut spread, 1 tier-1':{kj:2250,sug:56,fat:31,sat:10.6,salt:.1,fib:0,prot:6.3,add:[1]},
'Cola, regular, 1 tier-1 + 1 tier-2':{cat:'beverage',kj:180,sug:10.6,fat:0,sat:0,salt:0,prot:0,add:[1,2]},
'Cola, sweetened with sweeteners, 2 tier-1 + 1 tier-2':{cat:'beverage',kj:2,sug:0,fat:0,sat:0,salt:.02,prot:0,sweet:1,add:[1,1,2]},
'Orange juice 100%':{cat:'beverage',kj:180,sug:8.5,fat:0,sat:0,salt:0,fib:.5,prot:.7,fvl:100},
'Still water':{water:1},
'Olive oil, extra virgin':{cat:'fat',kj:3700,sug:0,fat:100,sat:14,salt:0,prot:0,fvl:100},
'Butter':{cat:'fat',kj:3060,sug:.6,fat:82,sat:52,salt:.03,prot:.7},
'Cooked ham, 1 tier-3 + 1 tier-1':{kj:450,sug:.8,fat:3,sat:1.1,salt:1.9,prot:20,red:1,add:[3,1]},
'Cheddar':{kj:1720,sug:.1,fat:34.9,sat:21.7,salt:1.8,prot:25,cheese:1},
'White sugar':{kj:1700,sug:100,fat:0,sat:0,salt:0,prot:0},
'Tinned chickpeas':{kj:500,sug:.5,fat:2.5,sat:.3,salt:.4,fib:6.5,prot:7,fvl:100}};
for(const[k,d]of Object.entries(ex))console.log('|',k,'|',JSON.stringify(food(d)));
const cos=t=>{const m=Math.max(0,...t),base=[100,85,60,35][m],fl=[100,60,30,0][m];const r=[...t];r.splice(r.indexOf(m),1);return Math.max(fl,base-r.reduce((s,x)=>s+[0,2,6,10][x],0))};
for(const t of [[0,0],[1],[1,1,1,0],[2,1,1],[2,2,2,1,1],[3],[3,2,2,1],[3,3,3,2]])console.log(JSON.stringify(t),cos(t));
