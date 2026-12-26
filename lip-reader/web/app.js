"use strict";
const $ = (id) => document.getElementById(id);
let sentences = {}, stream = null, recorder = null, chunks = [], blob = null, mime = "";
const token = new URLSearchParams(location.search).get("token") || localStorage.getItem("benchToken") || "";
if (token) localStorage.setItem("benchToken", token);
const hdr = token ? { "X-Token": token } : {};
const status = (t) => ($("status").textContent = t);

function pickMime() {   // iPhone (Safari) graba MP4; Chrome/Firefox, WebM
  for (const m of ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"]) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  return "";
}
function fillSentences() {
  const l = $("lang").value; $("sent").innerHTML = "";
  (sentences[l] || []).forEach((s) => { const o = document.createElement("option"); o.value = s.id; o.textContent = s.id + " · " + s.text.slice(0, 28) + "…"; $("sent").appendChild(o); });
  showSentence();
}
function showSentence() { const s = (sentences[$("lang").value] || []).find((x) => x.id === $("sent").value); $("text").textContent = s ? s.text : ""; }

async function camOn() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
    $("cam").srcObject = stream; $("cam").classList.remove("rec"); status("Cámara lista."); $("rec").disabled = false;
  } catch (e) { status("No se pudo abrir la cámara/micrófono: " + e.message + " (en iPhone hace falta HTTPS y permiso en Safari)"); }
}
function startRec() {
  if (!stream) return status("Activa la cámara primero.");
  mime = pickMime(); chunks = []; blob = null;
  recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  recorder.onstop = () => {
    blob = new Blob(chunks, { type: recorder.mimeType || mime || "video/webm" });
    $("cam").srcObject = null; $("cam").src = URL.createObjectURL(blob); $("cam").muted = false; $("cam").controls = true; $("cam").classList.add("rec");
    $("send").disabled = false; status("Grabado (" + (blob.size / 1e6).toFixed(1) + " MB). Revisa y envía.");
  };
  recorder.start(); $("rec").disabled = true; $("stop").disabled = false; $("send").disabled = true; status("Grabando… di la frase.");
}
function stopRec() { recorder.stop(); $("stop").disabled = true; $("rec").disabled = false; }

async function send() {
  if (!blob) return;
  if (!$("consent").checked) return status("Marca el consentimiento de la persona filmada.");
  const adapters = [$("ad-w").checked && "whisper_audio", $("ad-a").checked && "astra_visual"].filter(Boolean);
  if (!adapters.length) return status("Elige al menos un modelo.");
  const type = (blob.type || "video/webm").split(";")[0];
  status("Subiendo…");
  let r = await fetch(`/api/clip?sentence=${$("sent").value}&lang=${$("lang").value}`, { method: "POST", headers: { ...hdr, "Content-Type": type }, body: blob });
  const up = await r.json(); if (!r.ok) return status("Error al subir: " + (up.error || r.status));
  status("Evaluando (puede tardar; en CPU, minutos)…");
  r = await fetch(`/api/evaluate?clip=${up.clip_id}&adapters=${adapters.join(",")}&consent=1`, { method: "POST", headers: hdr });
  const ev = await r.json(); if (!r.ok) return status("Error al evaluar: " + (ev.error || r.status));
  $("ref").textContent = "Frase pedida: " + ev.reference;
  const tb = $("res").querySelector("tbody");
  for (const [name, v] of Object.entries(ev.results)) {
    const tr = document.createElement("tr");
    [name, v.error ? "ERROR: " + v.error : v.text, v.wer == null ? "—" : (v.wer * 100).toFixed(0) + " %"].forEach((t) => { const td = document.createElement("td"); td.textContent = t; tr.appendChild(td); });
    tb.prepend(tr);
  }
  status("Listo.");
}
$("lang").onchange = fillSentences; $("sent").onchange = showSentence;
$("cam-on").onclick = camOn; $("rec").onclick = startRec; $("stop").onclick = stopRec; $("send").onclick = send;
fetch("/api/sentences", { headers: hdr }).then((r) => r.json()).then((s) => { sentences = s; fillSentences(); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
