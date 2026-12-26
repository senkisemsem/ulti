const U=require('../src/engine.js');const N=+process.argv[2]||100,ms=+process.argv[3]||60;
// létra ellenőrzése
let pv=0;for(const r of U.LADDER)for(const c of r.split(' ')){const v=U.bid(c).value;if(v<pv)console.log('nem monoton',c,v,pv);pv=Math.max(pv,v)}
const st={},tm={};let S=null,k=0,slow=0,zero=0,sum=0;const cal={},raw={};
for(let i=0;i<N;i++){S=U.deal(S,{});let g=0;
 while(S.phase!=='end'){const t=Date.now(),ph=S.phase;const a=U.decide(U.view(S,S.turn),ms);const d=Date.now()-t;(tm[ph]??=[]).push(d);
  if(ph=='bid')S.raw=a.raw;if(ph=='kontra'&&a.p)for(const[id,p]of a.p)(S.cal??=[]).push([id,p,S.turn===S.solo]);S=U.apply(S,a);if(++g>200)throw 'loop';
  const cnt=S.hands.flat().length+S.talon.length+S.trick.length+S.tricks.length*3;if(cnt!==32)throw 'cards '+cnt}
 const r=S.result;if(r.delta.reduce((a,b)=>a+b)!==0)throw 'zero';
 const f=U.facts(S),b=U.bid(r.bid),K1={p:1,h:1,u:1,a:1,d:1,b:1};const q=raw[r.bid]??=[0,0,0];q[0]++;q[1]+=S.raw;q[2]+=U.pay(b,f,K1);for(const[id,p,so]of S.cal||[]){const o=[];const ok={p:f.ptsS>f.ptsD,h:f.hOK&&f.ptsS>=100,u:f.sev===f.solo&&f.sevWon,a:f.ac[f.solo]===4,d:f.trS===f.n,b:f.trS===0}[id];const c=cal[(so?'S ':'D ')+id+' '+Math.min(4,Math.floor(p*5))]??=[0,0];c[0]++;c[1]+=ok}
 const x=st[r.bid]??={n:0,w:0,s:0,k:0};x.n++;x.w+=r.won;x.s+=r.delta[r.solo];x.k+=S.k.some(q=>q.lv>0);sum+=r.delta[r.solo]}
console.table(Object.fromEntries(Object.entries(st).sort((a,b)=>U.RANK[a[0]]-U.RANK[b[0]]).map(([c,x])=>[c+' '+U.bid(c).name,{n:x.n,win:(x.w/x.n).toFixed(2),avg:(x.s/x.n).toFixed(1),kontra:x.k}])));
console.log('felvevő átlag',sum/N,S.scores);for(const p in tm){const a=tm[p].sort((x,y)=>x-y);console.log(p,a.length,'med',a[a.length>>1],'max',a.at(-1))}

console.log('jósolt/valós (kontra nélkül)');for(const c in raw)if(raw[c][0]>4)console.log(c,raw[c][0],(raw[c][1]/raw[c][0]).toFixed(2),(raw[c][2]/raw[c][0]).toFixed(2));console.log(Object.entries(cal).sort().map(([k,[n,o]])=>k+': '+n+' '+(o/n).toFixed(2)).join('\n'))
