// Prueba de punta a punta en un navegador REAL con cámara simulada (Playwright). Requiere el servidor corriendo:
//   python3 server/bench_server.py --port 8766 --clips /tmp/clips_e2e   y luego   node tests/e2e_navegador.js
// Ajusta la ruta de la captura (screenshot). Con cámara simulada no hay voz: el WER esperado de Whisper es 100 %.
const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await b.newContext({permissions:['camera','microphone'],viewport:{width:430,height:900}});
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto('http://localhost:8766/',{waitUntil:'networkidle'});
 console.log('frases:',await p.locator('#sent option').count(),'| primera:',await p.locator('#text').textContent());
 await p.click('#cam-on'); await p.waitForTimeout(1500);
 console.log('estado tras cámara:',await p.locator('#status').textContent());
 await p.click('#rec'); await p.waitForTimeout(3000); await p.click('#stop'); await p.waitForTimeout(1500);
 console.log('estado tras grabar:',await p.locator('#status').textContent());
 await p.click('#send'); await p.waitForTimeout(500);
 console.log('sin consentimiento:',await p.locator('#status').textContent());
 await p.check('#consent'); await p.click('#send');
 await p.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Listo')||document.querySelector('#status').textContent.startsWith('Error'),null,{timeout:240000});
 console.log('final:',await p.locator('#status').textContent());
 console.log('tabla:',(await p.locator('#res tbody').innerText()).replace(/\n/g,' | '));
 console.log('ref:',await p.locator('#ref').textContent());
 await p.screenshot({path:'/tmp/claude-0/s/203018177614/scratchpad/lips/web.png',fullPage:true});
 console.log('errores de página:',errs);
 await b.close();})();
