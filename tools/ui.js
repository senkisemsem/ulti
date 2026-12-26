// Végigjátszik néhány leosztást böngészőben: node tools/ui.js 390 760
const path=require('path'),fs=require('fs'),out=path.join(__dirname,'..','kepek');fs.mkdirSync(out,{recursive:true});
const {chromium}=require('playwright');
const [w,h,seed]=process.argv.slice(2).map(Number);
(async()=>{const br=await chromium.launch({executablePath:process.env.CH||undefined});const p=await br.newPage({viewport:{width:w,height:h},deviceScaleFactor:1.5});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+path.join(__dirname,'..','index.html'));await p.evaluate(()=>{const g=JSON.parse(localStorage['ulti.v1']);g.opt.fast=true;g.S=Ulti.deal({first:2,scores:[0,0,0],round:0},{});localStorage['ulti.v1']=JSON.stringify(g)});await p.reload();
const shot={};const snap=async n=>{if(shot[n])return;shot[n]=1;await p.waitForTimeout(350);await p.screenshot({path:out+`/s_${w}_${n}.png`})};let deals=0;const t0=Date.now();
while(Date.now()-t0<42000&&deals<4){const s=await p.evaluate(()=>{const q=id=>!!document.getElementById(id);const b=document.body;return{bid:q('bGo'),auc:q('aPass'),tr:q('t1'),k:q('kGo'),end:q('eNext'),play:[...document.querySelectorAll('#hand .card:not(:disabled)')].length,cards:document.querySelectorAll('.table .c').length,over:document.documentElement.scrollWidth>innerWidth,low:document.getElementById('hand').getBoundingClientRect().bottom>innerHeight+1,scr:(m=>m.scrollHeight-m.clientHeight)(document.getElementById('mid'))}});
 if(s.over||s.low)errs.push('kilóg '+JSON.stringify(s));if(s.scr>1&&!s.cards&&!shot['scr'+s.scr]){shot['scr'+s.scr]=1;console.log('görgetni kell',JSON.stringify(s))}
 if(s.bid){await snap('bid');await p.click('#bTip');await p.waitForTimeout(400);await snap('bidtip');if(await p.isEnabled('#bGo'))await p.click('#bGo')}
 else if(s.auc){await snap('auc');await p.click('#aPass')}else if(s.tr){await snap('trump');await p.click('#t1')}
 else if(s.k){await snap('kontra');await p.click('#kGo')}else if(s.end){await snap('end');deals++;if(deals<4)await p.click('#eNext')}
 else if(s.play){if(s.cards===2)await snap('play');await p.locator('#hand .card:not(:disabled)').first().click({timeout:2000}).catch(()=>{})}
 else await p.waitForTimeout(80)}
await p.click('#bRules');await p.waitForTimeout(400);await snap('rules');await p.click('#dClose');await p.click('#bScore');await p.waitForTimeout(400);await snap('score');
console.log(w,h,'osztás',deals,'hibák',errs);await br.close()})();
