const { chromium } = require('playwright');
const path=require('path');
(async()=>{
  const [,, htmlFile, pdfOut, shotDir, ...pages]=process.argv;
  const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:816,height:1056},deviceScaleFactor:1});
  await pg.goto('file://'+path.resolve(htmlFile)); await pg.evaluate(()=>document.fonts.ready); await pg.waitForTimeout(500);
  const over=await pg.evaluate(()=>[...document.querySelectorAll('.page')].map((p,i)=>{const inner=p.querySelector('.inner'); if(!inner) return null; let ov=0; for(const ch of inner.children){const r=ch.getBoundingClientRect(),pr=p.getBoundingClientRect(); if(r.bottom>pr.bottom-34) ov=Math.max(ov,Math.round(r.bottom-(pr.bottom-34)));} return ov?{page:i+1,over:ov}:null;}).filter(Boolean));
  console.log('OVERFLOW',JSON.stringify(over));
  if(pdfOut!=='-') await pg.pdf({path:pdfOut,width:'8.5in',height:'11in',printBackground:true,preferCSSPageSize:true});
  if(shotDir!=='-'){ const els=await pg.$$('.page'); for(const n of pages){ const i=+n-1; if(els[i]) await els[i].screenshot({path:path.join(shotDir,`p${String(n).padStart(2,'0')}.png`)}); } }
  await b.close();
})();
