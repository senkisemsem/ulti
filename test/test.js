const U=require('../src/engine.js'),A=require('assert');let n=0;const eq=(a,b,m)=>{A.deepStrictEqual(a,b,m);n++};
const K1=o=>({p:1,h:1,u:1,a:1,d:1,b:1,...o});
const f=o=>({solo:0,ptsS:50,ptsD:40,trS:5,n:10,ac:[2,1,1],sev:-1,sevWon:false,hOK:true,...o});
const P=(c,o,k)=>U.pay(U.bid(c),f(o),K1(k));
// értékek a forrástáblából
for(const[c,v]of Object.entries({PR:2,'4':4,A:5,U:5,B0:5,D:6,N0:6,'4A':8,'4U':8,'4R':8,'2':8,UA:9,AR:10,UR:10,'4D':10,UD:10,B1:10,'4UA':12,'2A':12,'2U':12,N1:12,DR:12,O:12,'4UD':14,'2D':14,'2UA':16,'2R':16,UAR:18,'2UD':18,'4UO':20,B2:20,'2UO':24,OR:24,N2:24,'4UDR':28,'2DR':28,'2UAR':32,'2UDR':36,'4UOR':40,'2UOR':48}))eq(U.bid(c).value,v,c);
eq(U.TOP,42);eq(Object.keys(U.RANK).length,54);
eq(P('PR'),2);eq(P('PR',{ptsS:40,ptsD:50}),-2);eq(P('PR',{},{p:2}),4);
eq(P('PR',{ptsS:110}),4);eq(P('PR',{ptsD:110,ptsS:0}),-4);
eq(P('PR',{trS:10,ac:[3,0,0]}),6);
eq(P('PR',{sev:0,sevWon:true}),6);eq(P('PR',{sev:0}),2-8);eq(P('PR',{sev:1,sevWon:true}),-2);eq(P('PR',{sev:1}),10);
eq(P('PR',{ac:[4,0,0]}),6);eq(P('PR',{ac:[0,4,0]}),-2);
eq(P('UR',{sev:-1}),2-8-8,'pagat példa: -14');eq(P('U',{sev:0,sevWon:true}),5);
eq(P('U',{},{u:2}),1-8-4,'büntetés nem duplázódik');
eq(P('4',{ptsS:100}),4);eq(P('4',{ptsS:100,hOK:false}),-4);eq(P('4',{ptsS:90}),-4);
eq(P('B1',{trS:0}),10);eq(P('B1',{trS:1},{b:4}),-40);eq(P('N2',{trS:10}),24);
eq(P('2UOR',{ptsS:110,trS:10,sev:0,sevWon:true}),48);
// lépéskényszer: S állapot kézzel
const mk=(bid,trump,trick,hand,solo=0)=>({bid,trump,solo,trick,hands:[hand,[],[]]});
const c=(s,r)=>s*8+r;
eq(U.legal(mk('PR',0,[{seat:1,card:c(1,4)}],[c(1,3),c(1,2),c(0,0)]),0),[c(1,3)],'felülütés');
eq(U.legal(mk('PR',0,[{seat:1,card:c(1,3)}],[c(1,6),c(1,2),c(0,0)]),0),[c(1,6),c(1,2)],'aduban a tízes a király fölött');
eq(U.legal(mk('B0',-1,[{seat:1,card:c(1,3)}],[c(1,6),c(1,2),c(0,0)]),0),[c(1,6)],'színtelenben a tízes az alsó alatt');
eq(U.legal(mk('PR',0,[{seat:1,card:c(1,3)}],[c(2,6),c(0,0)]),0),[c(0,0)],'adukényszer');
eq(U.legal(mk('UR',0,[],[c(2,6),c(0,0)]),0),[c(2,6)],'ulti hetes marad');eq(U.legal(mk('UR',0,[{seat:1,card:c(1,3)}],[c(2,6),c(0,0)]),0),[c(0,0)]);
eq(U.legal(mk('PR',0,[{seat:1,card:c(1,3)},{seat:2,card:c(0,2)}],[c(1,7),c(1,1)]),0),[c(1,7),c(1,1)],'már aduval ütött');
// licit, rárablás
let S=U.deal(null,{},()=>.3);const o=S.first;A.throws(()=>U.apply(S,{t:'bid',code:'P',drop:S.hands[o].slice(0,2)}));A.throws(()=>U.apply(S,{t:'bid',code:'PR',drop:[S.hands[o][0],S.hands[o][0]]}));
S=U.apply(S,{t:'bid',code:'PR',drop:S.hands[o].slice(0,2)});eq(S.turn,(o+1)%3);S=U.apply(S,{t:'pass'});S=U.apply(S,{t:'pass'});eq([S.phase,S.turn],['auction',o]);
S=U.apply(S,{t:'take'});eq(S.hands[o].length,12);A.throws(()=>U.apply(S,{t:'bid',code:'PR',drop:S.hands[o].slice(0,2)}));
S=U.apply(S,{t:'bid',code:'U',drop:S.hands[o].slice(0,2)});for(let i=0;i<3;i++)S=U.apply(S,{t:'pass'});eq([S.phase,S.turn,S.solo],['trump',o,o]);
S=U.apply(S,{t:'trump',suit:2});eq(S.turn,o);
// a nézet nem szivárogtat
const V=U.view(S,(o+1)%3);eq([V.hands.filter(Boolean).length,V.talon,V.hTrue],[1,null,undefined]);
// kontra menet
S=U.apply(S,{t:'play',card:U.legal(S,o)[0]});S=U.apply(S,{t:'play',card:U.legal(S,S.turn)[0]});S=U.apply(S,{t:'play',card:U.legal(S,S.turn)[0]});
eq(S.phase,'kontra');const lead=S.lead;S=U.apply(S,{t:'kontra',items:[1]});S=U.apply(S,{t:'kontra',items:[0]});eq(S.turn,o);
S=U.apply(S,{t:'kontra',items:[1]});eq(S.turn,(o+1)%3);S=U.apply(S,{t:'kontra',items:[]});S=U.apply(S,{t:'kontra',items:[1]});eq(S.k.map(x=>x.lv),[1,3]);
S=U.apply(S,{t:'kontra',items:[]});eq([S.phase,S.turn],['play',lead]);
// az első védő mindent megkontráz: a felvevőnek akkor is jár a rekontra
function toK(code){let S=U.deal(null,{});const o=S.first;S=U.apply(S,{t:'bid',code,drop:S.hands[o].slice(0,2)});for(let i=0;i<3;i++)S=U.apply(S,{t:'pass'});if(S.phase==='trump')S=U.apply(S,{t:'trump',suit:1});for(let i=0;i<3;i++)S=U.apply(S,{t:'play',card:U.legal(S,S.turn)[0]});return S}
for(const code of ['U','PR','4UA','B0','N1']){let S;do S=toK(code);while(S.phase!=='kontra');
 S=U.apply(S,{t:'kontra',items:U.kEligible(S,S.turn)});if(U.bid(code).nt)S=U.apply(S,{t:'kontra',items:[]});eq([S.phase,S.turn],['kontra',S.solo],code)}
// véletlen kontramenetek: senki válasza nem marad ki
for(let i=0;i<3000;i++){let S=toK(['U','4UA','B0','PR','UAR'][i%5]);if(S.phase!=='kontra')continue;let g=0,lastRaise=-1;
 while(S.phase==='kontra'){const p=S.turn,it=U.kEligible(S,p).filter(()=>Math.random()<.75);A(U.kEligible(S,p).length);const lv=S.k.map(x=>x.lv);S=U.apply(S,{t:'kontra',items:it});if(p===S.solo)lv.forEach((v,j)=>{if(S.k[j].lv===v&&v%2&&v<6)A(S.k[j].done)});A(++g<30)}
 A(S.k.every(x=>x.done||x.lv===6));n++}
console.log(n+' ellenőrzés rendben');
