import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
const R=new URL("./", import.meta.url).href;
const M=await import(R+"memoria.js"), E=await import(R+"esquemas.js"), D=await import(R+"db.js"), L=await import(R+"llm.js"), {SEMILLA}=await import(R+"semilla.js");
let ok=0; const t=(n,f)=>Promise.resolve().then(f).then(()=>{ok++;console.log("✓",n)}).catch(e=>{console.log("✗",n,"\n   ",e.message);process.exitCode=1});

// ---- adaptador plantilla -> pglite
const pg=new PGlite();
const q=async(strs,...vals)=>{let s=strs[0];vals.forEach((v,i)=>{s+=`$${i+1}`+strs[i+1]});return (await pg.query(s,vals)).rows};
D._inyectarDb(q);

await t("similitud: frase idéntica = 1, distinta < 0.3",()=>{assert.equal(M.similitud("Esperar es pagar por adelantado","esperar es pagar por adelantado!"),1);assert.ok(M.similitud("Esperar es pagar por adelantado una factura","Cierra la pantalla esta noche")<0.3)});
await t("detecta frase repetida contra memoria",()=>{const r=M.detectarRedundancias("Esperar es pagar por adelantado una factura que quizá nunca llegue.",[{id:1,tipo:"frase",texto:"Esperar es pagar por adelantado una factura que quizá nunca llegue."}]);assert.equal(r.length,1);assert.equal(r[0].similitud,1)});
await t("no marca falsos positivos entre ideas distintas",()=>{const r=M.detectarRedundancias("Revisas el teléfono cada minuto.",[{id:1,tipo:"frase",texto:"Cierra la pantalla esta noche sin culpa."}]);assert.equal(r.length,0)});
await t("clichés se detectan con acentos y mayúsculas",()=>assert.deepEqual(E.detectarCliches("Nunca te rindas y CREE EN TI"),["nunca te rindas","cree en ti"]));
await t("semilla v5 detecta 2 filósofos; v6 solo 1",()=>{const f=(i)=>M.filosofosCitados(E.textoDeSegmentos(SEMILLA.guiones[i].segmentos));assert.deepEqual(f(0),["Séneca","Epicteto"]);assert.deepEqual(f(1),["Séneca"])});
for(const [i,g] of SEMILLA.guiones.entries()) await t(`validarGuion semilla v${i?6:5}`,()=>{const v=E.validarGuion(g);console.log("    palabras:",E.palabras(E.textoDeSegmentos(g.segmentos)),"est.",E.estimarDuracionS(E.textoDeSegmentos(g.segmentos)),"s",v.errores);assert.ok(v.ok,v.errores.join())});
await t("validarGuion rechaza guion sin autor/obra en cita",()=>{const g={...SEMILLA.guiones[1],cita:{tipo:"cita",autor:"Séneca"}};assert.equal(E.validarGuion(g).ok,false)});
await t("extraerJson tolera ```json",()=>assert.equal(E.extraerJson("hola\n```json\n{\"a\":1}\n```").a,1));

// ---- SQL real (Postgres WASM)
await t("esquema se crea y es idempotente",async()=>{await D.ensureStudioSchema();await D.ensureStudioSchema()});
let c,g1,g2;
await t("crear concepto y versiones autoincrementales",async()=>{c=await D.crearConcepto(SEMILLA.concepto);g1=await D.crearGuion({conceptoId:c.id,...SEMILLA.guiones[0]});g2=await D.crearGuion({conceptoId:c.id,...SEMILLA.guiones[1]});assert.equal(g1.version,1);assert.equal(g2.version,2);assert.equal(g2.estado,"borrador");assert.equal(g2.segmentos.length,5)});
await t("listarConceptos agrupa versiones",async()=>{const l=await D.listarConceptos();assert.equal(l[0].guiones.length,2)});
await t("aprobar llena la memoria y es idempotente",async()=>{await D.aprobarGuion(g2.id);const a=(await D.listarMemoria()).length;await D.aprobarGuion(g2.id);const b=(await D.listarMemoria()).length;assert.equal(a,b);assert.ok(a>5);const m=await D.listarMemoria();assert.ok(m.some(x=>x.tipo==="filosofo"&&x.texto==="Séneca"));assert.ok(m.some(x=>x.tipo==="cierre"))});
await t("descartar vacía la memoria de ese guion",async()=>{await D.descartarGuion(g2.id);assert.equal((await D.listarMemoria()).length,0);assert.equal((await D.getGuion(g2.id)).estado,"descartado")});
await t("CHECK de estado impide valores inválidos",async()=>{await assert.rejects(()=>pg.query("UPDATE studio_guiones SET estado='publicado' WHERE id=1"))});

// ---- LLM con fixtures (NO es Claude en vivo)
const fakeGuion=JSON.stringify({titulo:"Fixture",segmentos:SEMILLA.guiones[1].segmentos,cita:SEMILLA.guiones[1].cita,notas:"x"});
const llmOk=async()=>({ok:true,text:"```json\n"+fakeGuion+"\n```"});
await t("generarVersion parsea y valida (fixture)",async()=>{const g=await L.generarVersion({concepto:SEMILLA.concepto,enfoque:"emocional",memoria:[],llm:llmOk});assert.equal(g.segmentos[0].rol,"hook")});
await t("generarVersion rechaza JSON roto y errores del API",async()=>{await assert.rejects(()=>L.generarVersion({concepto:SEMILLA.concepto,enfoque:"emocional",llm:async()=>({ok:true,text:"nada"})}));await assert.rejects(()=>L.generarVersion({concepto:SEMILLA.concepto,enfoque:"emocional",llm:async()=>({ok:false,status:500,errorBody:"x"})}),/500/)});
const crit=(p)=>Object.fromEntries(Object.entries(E.RUBRICA).map(([k,v])=>[k,{puntos:Math.min(v.max,p),nota:"n"}]));
await t("evaluarGuion recalcula total e ignora el del modelo",async()=>{const e=await L.evaluarGuion({guion:g2,llm:async()=>({ok:true,text:JSON.stringify({criterios:crit(99),total:3,redundancias:[],riesgos:[],mejoras:[]})})});assert.equal(e.total,100);assert.equal(e.veredicto,"aprobar")});
await t("evaluarGuion bloquea cliché aunque el modelo dé 100",async()=>{const g={...g2,segmentos:[...g2.segmentos.slice(0,4),{rol:"cierre",texto:"Nunca te rindas, cree en ti, y ya."}]};const e=await L.evaluarGuion({guion:g,llm:async()=>({ok:true,text:JSON.stringify({criterios:crit(99)})})});assert.equal(e.veredicto,"rechazar");assert.ok(e.bloqueos[0].includes("Cliché"))});
await t("evaluarGuion bloquea 2 filósofos (v5)",async()=>{const e=await L.evaluarGuion({guion:g1,llm:async()=>({ok:true,text:JSON.stringify({criterios:crit(99)})})});assert.equal(e.veredicto,"rechazar");assert.ok(e.bloqueos.join().includes("filósofo"))});
await t("evaluarGuion rechaza puntos fuera de rango",async()=>{const mal=crit(5);mal.hook.puntos=999;await assert.rejects(()=>L.evaluarGuion({guion:g2,llm:async()=>({ok:true,text:JSON.stringify({criterios:mal})})}),/Evaluación inválida/)});
const escOk=[...Array(6)].map((_,i)=>({segmento:Math.min(5,i+1),narracion:"x",imagen:"A man seen from behind at a rainy window",refuerza:"Apoya la idea de ensayar respuestas",duracion_s:7,encuadre:"wide",iluminacion:"cold blue",movimiento:"slow push-in",transicion:"fade"}));
await t("desglosarEscenas valida y arma prompts (fixture)",async()=>{const est=E.estimarDuracionS(E.textoDeSegmentos(g2.segmentos));const sc=escOk.map(e=>({...e,duracion_s:Number((est/6).toFixed(1))}));const r=await L.desglosarEscenas({guion:g2,llm:async()=>({ok:true,text:JSON.stringify({escenas:sc})})});assert.equal(r.length,6);assert.ok(r[0].prompt.includes("no text"))});
await t("desglosarEscenas rechaza escena sin 'refuerza' (relleno)",async()=>{const sc=escOk.map(e=>({...e,duracion_s:6.5}));delete sc[2].refuerza;await assert.rejects(()=>L.desglosarEscenas({guion:g2,llm:async()=>({ok:true,text:JSON.stringify({escenas:sc})})}),/refuerza/)});
await t("desglosarEscenas rechaza duración que no cuadra",async()=>{const sc=escOk.map(e=>({...e,duracion_s:2}));await assert.rejects(()=>L.desglosarEscenas({guion:g2,llm:async()=>({ok:true,text:JSON.stringify({escenas:sc})})}),/no cuadra/)});
await t("reemplazar/editar escenas persiste",async()=>{const est=E.estimarDuracionS(E.textoDeSegmentos(g2.segmentos));const sc=escOk.map(e=>({...e,duracion_s:Number((est/6).toFixed(1)),prompt:"p"}));const l=await D.reemplazarEscenas(g2.id,sc);assert.equal(l.length,6);const u=await D.actualizarEscena(l[0].id,{...l[0],imagen:"otra",estado:"editada"});assert.equal(u.imagen,"otra");const l2=await D.reemplazarEscenas(g2.id,sc);assert.equal(l2.length,6)});
console.log(`\n${ok} pruebas OK`);
