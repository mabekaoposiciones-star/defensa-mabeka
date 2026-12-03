import * as D from './data.js';
import { cargarModelos, AnalizadorVideo, AnalizadorAudio, Transcriptor, transcripcionDisponible, analizarTexto } from './analisis.js';

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtMin = m => (Math.round(m * 10) / 10).toString().replace('.', ',');
const load = (k, d) => { try { const v = localStorage.getItem('dm2-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('dm2-' + k, JSON.stringify(v)); return true; } catch (e) { toast('No se ha podido guardar: el almacenamiento del navegador está lleno.'); return false; } };
const hoyISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fecha = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const fechaCorta = iso => fecha(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const movil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3200); }
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- vídeos en IndexedDB ---------- */
const idb = {
  db: null,
  open() { if (this.db) return Promise.resolve(this.db); return new Promise((ok, ko) => { try { const r = indexedDB.open('defensa-mabeka', 1); r.onupgradeneeded = () => r.result.createObjectStore('videos'); r.onsuccess = () => ok(this.db = r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); },
  async op(mode, fn) { const db = await this.open(); return new Promise((ok, ko) => { const tx = db.transaction('videos', mode); const st = tx.objectStore('videos'); const r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); }); },
  put(id, blob) { return this.op('readwrite', s => s.put(blob, id)); },
  get(id) { return this.op('readonly', s => s.get(id)); },
  del(id) { return this.op('readwrite', s => s.delete(id)); }
};
const MAX_VIDEOS = 8;

/* ---------- configuración ---------- */
const DEF = { nombre: '', opcion: 'A', tipo: 'PD', conv: 'murcia', min: 30, fase: null, blk: { PD: [], PI: [] }, apertura: '', cierre: '', emerg: '', nee: '',
  b: { tema: '', l: ['', '', '', '', ''] }, bmin: 3, analizar: true, transcribir: !movil && transcripcionDisponible(), ocultar: false, avance: 'manual', leer: true, camara: 'user',
  carta: { id: 'ap', seg: null, est: 'uno', libre: '', kw: null }, incl: { PD: null, PI: null }, rapido: false,
  rutina: 'Respiración 4-2-6 cinco veces.\nPosición de anclaje 30 segundos: pies a la altura de los hombros, manos juntas a la cintura.\nFrase de apertura en voz baja.', temas: D.TEMAS_MINUTO.slice(0, 10).join('\n'), cinco: ['', '', '', '', ''] };
let cfg = Object.assign({}, DEF, load('cfg', {}));
cfg.blk = Object.assign({ PD: [], PI: [] }, cfg.blk); cfg.b = Object.assign({}, DEF.b, cfg.b); cfg.carta = Object.assign({}, DEF.carta, cfg.carta); cfg.incl = Object.assign({ PD: null, PI: null }, cfg.incl);
const guardarCfg = () => save('cfg', cfg);

function bloques(tipo = cfg.tipo) {
  const base = D.BLOQUES[tipo], ov = cfg.blk[tipo] || [];
  return base.map((b, i) => Object.assign({}, b, { t: b.t, enlace: '' }, ov[i] || {}));
}
function setBloque(i, k, v) { const ov = cfg.blk[cfg.tipo] || (cfg.blk[cfg.tipo] = []); ov[i] = Object.assign({}, ov[i], { [k]: v }); guardarCfg(); }

/* ---------- plan semanal ---------- */
function semanaActual() {
  const hoy = fecha(hoyISO());
  const S = D.SEMANAS;
  if (hoy < fecha(S[0].ini)) return { estado: 'antes', s: S[0] };
  for (const s of S) { const a = fecha(s.ini), b = new Date(a); b.setDate(b.getDate() + 7); if (hoy >= a && hoy < b) return { estado: 'en', s }; }
  if (hoy >= fecha('2027-03-22') && hoy < fecha('2027-03-29')) return { estado: 'santa', s: S.find(x => x.w === 11) };
  return { estado: 'fin', s: S[S.length - 1] };
}
const faseActual = () => cfg.fase ?? semanaActual().s.f;
const FASE = n => D.FASES[n];

/* ---------- sesiones ---------- */
let sesiones = load('ses', []);
const guardarSes = () => { while (!save('ses', sesiones) && sesiones.length > 5) { const s = sesiones.find(x => x.raw && x.raw.a && x.raw.a.niveles && x.raw.a.niveles.length); if (s) s.raw.a.niveles = []; else sesiones.shift(); } };
const sesion = id => sesiones.find(s => s.id === id);

/* ---------- modos de práctica ---------- */
function bloquesCortos(seg, tituloDesarrollo) {
  if (cfg.opcion === 'B') {
    const L = cfg.b.l, n = ['Apertura', 'Idea 1', 'Idea 2', 'Idea 3', 'Cierre'], w = [0.12, 0.25, 0.25, 0.25, 0.13];
    return n.map((x, i) => ({ n: x, p: Math.round(seg * w[i]), kw: L[i] || (i === 0 ? cfg.b.tema : '') }));
  }
  return [{ n: 'Apertura', p: Math.round(seg * 0.15), kw: cfg.apertura || 'Frase de apertura sin mirar el papel' },
    { n: tituloDesarrollo || 'Desarrollo', p: Math.round(seg * 0.7), kw: '' },
    { n: 'Cierre', p: Math.round(seg * 0.15), kw: cfg.cierre || 'Frase de cierre sin mirar el papel' }];
}
function bloquesDefensa(totalMin) {
  const B = bloques(); const suma = B.reduce((a, b) => a + (+b.t || 0), 0) || 1; const f = totalMin / suma;
  return B.map(b => ({ n: b.n, p: Math.round((+b.t || 0) * 60 * (Math.abs(suma - totalMin) > 0.5 ? f : 1)), kw: b.id === 'ap' ? (cfg.apertura || b.kw) : b.id === 'ci' ? (cfg.cierre || b.kw) : b.kw, enlace: b.enlace }));
}
function bloquesTarea(n) {
  const b = bloques().find(x => x.tarea === n);
  return [{ n: 'Apertura breve', p: 30, kw: 'Frase de enlace con la dimensión que defiendes' }, { n: b.n, p: 360, kw: b.kw, enlace: b.enlace }, { n: 'Cierre breve', p: 30, kw: 'Una frase que cierre el bloque' }];
}
// Catálogo de partes sueltas para practicar «a la carta»
function piezas() {
  const L = [];
  const B = bloques();
  L.push({ id: 'ap', g: 'Mi defensa', n: 'Apertura', kw: cfg.apertura || 'Les presento un… para… en…', seg: 60 });
  L.push({ id: 'frase', g: 'Mi defensa', n: 'Mi programación en una frase', kw: 'Documento, etapa, contexto y número de unidades', seg: 30 });
  L.push({ id: 'hilo', g: 'Mi defensa', n: 'Un hilo completo con mi NEE estrella', kw: (cfg.nee ? cfg.nee + ': ' : '') + 'necesidad → objetivo → competencia → criterio → saber', seg: 120 });
  L.push({ id: 'ci', g: 'Mi defensa', n: 'Cierre', kw: cfg.cierre || 'En resumen, el plan responde a… con… y lo evalúo con…', seg: 45 });
  L.push({ id: 'emerg', g: 'Mi defensa', n: 'Cierre de emergencia', kw: cfg.emerg || 'Una frase de 15 segundos', seg: 20 });
  B.forEach((b, i) => {
    if (!b.tarea) return;
    const g = 'Bloque ' + b.n;
    L.push({ id: 'b' + b.tarea, g, n: 'Todo el bloque · ' + b.n.replace(/^\d · /, ''), kw: b.kw, seg: 360, enlace: b.enlace });
    b.chk.forEach((x, j) => L.push({ id: 'c' + b.tarea + '-' + j, g, n: x.replace(/\.$/, ''), kw: x.replace(/\.$/, ''), seg: 120 }));
  });
  for (const op of ['A', 'B']) D.SEMANAS.forEach(w => { const t = w[op]; if (t[0] === 'sim' || t[0] === 'preg') return; L.push({ id: op + w.w, g: op === 'A' ? 'Refuerzos del plan · opción A' : 'Temario y casos · opción B', n: 'Semana ' + w.w + ' · ' + t[1].replace(/^(Refuerzo T\d · |ENTREGA TAREA \d · )/, ''), kw: '', seg: Math.min(t[2], 420) }); });
  L.push({ id: 'libre', g: 'Otro', n: 'Otro tema (lo escribo yo)', kw: '', seg: 180 });
  return L;
}
const pieza = id => piezas().find(p => p.id === id) || piezas()[0];
function bloquesCarta() {
  const c = cfg.carta, p = pieza(c.id), seg = c.seg || p.seg, n = c.id === 'libre' ? (c.libre || 'Mi tema') : p.n;
  const kw = c.kw != null && c.kw !== '' ? c.kw : p.kw;
  if (c.est === 'adc' && seg >= 60) return [{ n: 'Apertura', p: Math.round(seg * 0.15), kw: 'Una frase que presente lo que vas a contar' }, { n, p: Math.round(seg * 0.7), kw, enlace: p.enlace }, { n: 'Cierre', p: Math.round(seg * 0.15), kw: 'Una frase que lo cierre' }];
  return [{ n, p: seg, kw, enlace: p.enlace }];
}
const inclDe = () => cfg.incl[cfg.tipo] || bloques().map(b => b.id);
function preguntasDia(forzar) {
  const k = 'preg-' + hoyISO(); let q = load(k, null);
  if (!q || forzar) { const blq = D.BATERIA.slice().sort(() => Math.random() - 0.5).slice(0, 3); q = blq.map(b => [b[0], pick(b[2])]); save(k, q); }
  return q;
}
function construirModo(modo, extra) {
  const sem = semanaActual().s; const tarea = cfg.opcion === 'A' ? sem.A : sem.B;
  switch (modo) {
    case 'semana': {
      const [tipo, txt, seg] = tarea;
      if (cfg.opcion === 'A') {
        const m = txt.match(/Tarea oral (\d)/); if (m) return Object.assign(construirModo('tarea' + m[1]), { titulo: 'Semana ' + sem.w + ' · ' + txt });
        if (seg >= 1200) return Object.assign(construirModo('completa'), { titulo: 'Semana ' + sem.w + ' · ' + txt });
      }
      if (tipo === 'preg') return Object.assign(construirModo('preguntas', { seg: 60 }), { titulo: 'Semana ' + sem.w + ' · ' + txt });
      return { modo, titulo: 'Semana ' + sem.w + ' · ' + txt, bloques: bloquesCortos(seg, txt.replace(/^(Refuerzo T\d · |ENTREGA TAREA \d · )/, '')) };
    }
    case 'corta': return { modo, titulo: 'Práctica corta (' + cfg.bmin + ' min)' + (cfg.opcion === 'B' && cfg.b.tema ? ' · ' + cfg.b.tema : ''), bloques: bloquesCortos(cfg.bmin * 60, cfg.b.tema || 'Desarrollo') };
    case 'apertura': return { modo, titulo: 'Apertura y cierre sin papel', bloques: [{ n: 'Apertura', p: 75, kw: cfg.apertura || 'Escribe tu frase de apertura en «Mi guion»' }, { n: 'Cierre', p: 45, kw: cfg.cierre || 'Escribe tu frase de cierre en «Mi guion»' }] };
    case 'tarea1': case 'tarea2': case 'tarea3': case 'tarea4': return { modo, titulo: 'Tarea oral ' + modo.slice(-1) + ' · ' + bloques().find(x => x.tarea === +modo.slice(-1)).n.replace(/^\d · /, ''), bloques: bloquesTarea(+modo.slice(-1)) };
    case 'completa': {
      const inc = inclDe(), B = bloques(), todos = inc.length === B.length;
      if (todos) return { modo, titulo: 'Defensa completa (' + cfg.min + ' min)', bloques: bloquesDefensa(cfg.min) };
      const sel = bloquesDefensa(cfg.min).map((x, i) => Object.assign(x, { p: Math.round((+B[i].t || 0) * 60), id: B[i].id })).filter(x => inc.includes(x.id));
      return { modo, titulo: 'Defensa por partes: ' + sel.map(x => x.n.replace(/^\d · /, '').split(',')[0]).join(' + '), bloques: sel.length ? sel : bloquesDefensa(cfg.min) };
    }
    case 'carta': { const b = bloquesCarta(); const seg = b.reduce((a, x) => a + x.p, 0); return { modo, titulo: (cfg.carta.id === 'libre' ? (cfg.carta.libre || 'Mi tema') : pieza(cfg.carta.id).n) + ' (' + fmt(seg) + ')', bloques: b }; }
    case 'preguntas': { const q = (extra && extra.qs) || preguntasDia(); const seg = (extra && extra.seg) || 120; return { modo, titulo: q.length === 1 ? 'Pregunta del tribunal' : q.length + ' preguntas del tribunal', bloques: q.map((x, i) => ({ n: 'Pregunta ' + (i + 1), p: seg, kw: x[1], q: x[1] })) }; }
  }
}
const MODOS = [
  ['carta', 'A la carta', 'Cualquier parte suelta, con la duración que quieras. Empiezas en un momento.'],
  ['semana', 'Lo de esta semana', 'La grabación que marca tu plan.'],
  ['corta', 'Práctica corta', 'Apertura, 3 ideas y cierre. Las metas se cuentan en 3 minutos.'],
  ['apertura', 'Apertura y cierre', '2 minutos para decirlas sin mirar el papel.'],
  ['tarea1', 'Tarea oral 1', 'Presentación y contextualización · 6-7 min.'],
  ['tarea2', 'Tarea oral 2', 'Elementos del currículo · 6-7 min.'],
  ['tarea3', 'Tarea oral 3', 'Metodología · 6-7 min.'],
  ['tarea4', 'Tarea oral 4', 'Evaluación · 6-7 min.'],
  ['completa', 'Defensa completa o por partes', 'Todos los bloques o solo los que elijas.'],
  ['preguntas', 'Preguntas del tribunal', '3 preguntas de bloques distintos · 2 min cada una.']
];
let modoSel = 'semana', modoExtra = null;

/* ---------- navegación ---------- */
const VISTAS = ['inicio', 'guion', 'ensayo', 'revision', 'tribunal', 'entrena', 'progreso'];
let revId = null, pasadaInicial = null;
function route() {
  const v = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'inicio';
  VISTAS.forEach(x => $('#v-' + x).classList.toggle('on', x === v));
  $$('#nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + v));
  ({ inicio: vInicio, guion: vGuion, ensayo: vEnsayo, revision: vRevision, tribunal: vTribunal, entrena: vEntrena, progreso: vProgreso })[v]();
  window.scrollTo(0, 0);
  const a = $('#nav a[aria-current]'); if (a) a.scrollIntoView({ inline: 'center', block: 'nearest' });
}
addEventListener('hashchange', route);
function ir(v) { if (location.hash === '#' + v) route(); else location.hash = v; }

/* =========================================================
   MI PLAN
   ========================================================= */
function vInicio() {
  const sa = semanaActual(), s = sa.s, f = faseActual(), F = FASE(f);
  const tarea = cfg.opcion === 'A' ? s.A : s.B;
  const estado = { antes: 'El plan empieza el lunes 11 de enero de 2027. Mientras tanto, puedes practicar ya: esta es la primera grabación.', santa: 'Semana Santa: esta semana no hay grabación. Descansa.', fin: 'Has terminado el plan. Sigue con simulacros y preguntas del tribunal.', en: '' }[sa.estado];
  const tipoTxt = { sim: 'Simulacro con tus preparadoras', ent: 'Semana de entrega', ref: 'Grabación de refuerzo', preg: 'Preguntas sorpresa' }[tarea[0]];
  $('#v-inicio').innerHTML = `
  ${cfg.nombre ? '' : `<div class="card" style="margin-bottom:16px"><label for="i-nom">¿Cómo te llamas? Saldrá en tus informes.</label><div class="row"><input id="i-nom" style="flex:1 1 220px" placeholder="Tu nombre"><button class="pri" id="i-nomok">Guardar</button></div></div>`}
  <h2>${cfg.nombre ? 'Hola, ' + esc(cfg.nombre.split(' ')[0]) : 'Mi plan de exposición oral'}</h2>
  <p class="intro">La seguridad al hablar no se tiene: se entrena. Una práctica corta cada semana, grabada en vídeo, con una sola cosa que mejorar cada vez.</p>
  <div class="hero">
    <div class="week">
      <h3>Semana ${s.w} · ${fechaCorta(s.ini)} · Fase ${s.f}</h3>
      ${estado ? `<p style="font-weight:800">${estado}</p>` : ''}
      <div class="what">${esc(tarea[1])}</div>
      <div class="meta"><span>${tipoTxt}</span><span>${fmt(tarea[2])} min</span><span>Opción ${cfg.opcion}</span></div>
      <div class="row"><button class="go" id="i-grabar">Grabar ahora</button><button id="i-otra">Otra práctica</button></div>
    </div>
    <div class="card stack">
      <div><h3>Mi opción</h3>
        <div class="opt" style="margin-top:8px">
          <button data-op="A" aria-pressed="${cfg.opcion === 'A'}"><b>A · Con programación</b>Haces las Tareas 1 a 8 del cuaderno y grabas cada tarea.</button>
          <button data-op="B" aria-pressed="${cfg.opcion === 'B'}"><b>B · Sin programación</b>Cada semana grabas un contenido del temario o un caso práctico.</button>
        </div></div>
      <div><h3>Mi fase</h3>
        <div class="phases">${D.FASES.map(x => `<button data-f="${x.n}" aria-pressed="${x.n === f}" title="${esc(x.t)}">${x.n}</button>`).join('')}</div>
        <p class="note">${cfg.fase === null ? 'Va según el calendario del plan.' : 'La has elegido tú. <button class="sm ghost" id="i-faseauto">Volver al calendario</button>'}</p></div>
    </div>
  </div>
  <div class="grid g2" style="margin-top:16px">
    <div class="card">
      <span class="tag">Fase ${F.n} · ${fechaCorta(F.ini)} – ${fechaCorta(F.fin)}</span>
      <h3 style="margin-top:8px;font-size:24px">${esc(F.t)}</h3>
      ${F.n === 0 ? `<p>${esc(F.que)}</p><p class="note">En esta fase la app mide todos los indicadores: serán tu punto de partida.</p>` : `
      <h4 style="margin-top:12px">Tus reglas</h4><ul class="dots-l">${F.reglas.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <p class="note"><b>Por qué:</b> ${esc(F.porque)}</p>
      <div class="msg">🎯 ${F.metas.map(esc).join('<br>🎯 ')}</div>
      <p class="note">Cuando pasas a la fase siguiente, sigues cumpliendo las reglas de las anteriores.</p>`}
      ${F.extra.length ? `<div class="row" style="margin-top:8px"><a href="#entrena"><button class="sm">Ejercicios extra de esta fase</button></a></div>` : ''}
    </div>
    <div class="card">
      <h3>Tu rutina de cada semana</h3>
      <ol style="padding-inline-start:20px">${D.RUTINA.map(r => `<li style="margin:6px 0">${esc(r)}</li>`).join('')}</ol>
      <p class="msg p">Si una semana no puedes hacer la práctica, no pasa nada: la fase se alarga una semana. Avisa por Classroom.</p>
      <h4 style="margin-top:14px">Cómo te puntuamos</h4>
      <div class="score4" style="margin-top:8px"><div><b>1</b>No se cumple la regla</div><div><b>2</b>Se cumple a veces</div><div><b>3</b>Casi siempre</div><div><b>4</b>Siempre: meta alcanzada</div></div>
      <p class="note" style="margin-top:8px">Tú te puntúas primero. Después tus preparadoras te dan su puntuación, con el minuto del vídeo. Un 2 no es un suspenso: es el punto exacto desde el que vas a mejorar.</p>
    </div>
  </div>
  <details style="margin-top:16px"><summary>Calendario completo · Opción ${cfg.opcion}</summary>
    <div class="scroll"><table class="stack-t"><thead><tr><th>Semana</th><th>Fase</th><th>Qué grabas</th><th class="num">Duración</th><th></th></tr></thead><tbody>
    ${D.SEMANAS.map(x => { const t = cfg.opcion === 'A' ? x.A : x.B; return `<tr ${x.w === s.w ? 'style="background:var(--tint)"' : ''}><td><b>${x.w}</b> · ${fechaCorta(x.ini)}</td><td>${x.f}</td><td>${esc(t[1])}</td><td class="num">${fmt(t[2])}</td><td>${t[0] === 'sim' || t[0] === 'preg' ? '' : `<button class="sm ghost" data-prac="${cfg.opcion}${x.w}">Practicar</button>`}</td></tr>`; }).join('')}
    </tbody></table></div><p class="note">Semana Santa (22-28 de marzo de 2027): no hay grabación.</p></details>`;
  const nom = $('#i-nomok'); if (nom) nom.onclick = () => { const v = $('#i-nom').value.trim(); if (v) { cfg.nombre = v; guardarCfg(); vInicio(); } };
  $$('[data-op]').forEach(b => b.onclick = () => { cfg.opcion = b.dataset.op; guardarCfg(); vInicio(); });
  $$('[data-f]').forEach(b => b.onclick = () => { cfg.fase = +b.dataset.f; guardarCfg(); vInicio(); });
  const fa = $('#i-faseauto'); if (fa) fa.onclick = () => { cfg.fase = null; guardarCfg(); vInicio(); };
  $('#i-grabar').onclick = () => { modoSel = 'semana'; modoExtra = null; ir('ensayo'); };
  $('#i-otra').onclick = () => { modoSel = 'carta'; modoExtra = null; ir('ensayo'); };
  $$('#v-inicio [data-prac]').forEach(b => b.onclick = () => practicar(b.dataset.prac));
}

/* =========================================================
   MI GUION
   ========================================================= */
function vGuion() {
  const el = $('#v-guion');
  const conv = D.CONVOCATORIAS.find(c => c.id === cfg.conv) || D.CONVOCATORIAS[0];
  const B = bloques(); const suma = B.reduce((a, b) => a + (+b.t || 0), 0);
  el.innerHTML = `
  <h2>Mi guion</h2>
  <p class="intro">En la grabación solo verás tus palabras clave, nunca frases: así entrenas hablar sin leer. Memoriza palabra por palabra solo la apertura y el cierre.</p>
  <div class="opt" style="max-width:640px;margin-bottom:16px">
    <button data-op="A" aria-pressed="${cfg.opcion === 'A'}"><b>A · Con programación</b>Defensa por bloques, como las tareas orales.</button>
    <button data-op="B" aria-pressed="${cfg.opcion === 'B'}"><b>B · Sin programación</b>Guion de 5 líneas para temas y casos.</button>
  </div>
  ${cfg.opcion === 'B' ? `
  <div class="card stack" style="max-width:760px">
    <div><h3>Guion de 5 líneas</h3><p class="note">Prepáralo antes de grabar: apertura, 3 ideas y cierre. No escribas el texto entero: lo que entrenamos es hablar, no leer.</p></div>
    <div><label for="g-tema">Qué vas a explicar</label><input id="g-tema" value="${esc(cfg.b.tema)}" placeholder="Ej.: El DUA: sus tres principios"></div>
    ${['Apertura', 'Idea 1', 'Idea 2', 'Idea 3', 'Cierre'].map((n, i) => `<div><label for="g-l${i}">${n}</label><input id="g-l${i}" data-l="${i}" value="${esc(cfg.b.l[i])}" placeholder="2-5 palabras clave"></div>`).join('')}
    <div style="max-width:200px"><label for="g-bmin">Duración de la práctica (min)</label><input id="g-bmin" type="number" min="1" max="15" value="${cfg.bmin}"></div>
    <div class="row"><button class="pri" id="g-go">Grabar esta práctica</button></div>
  </div>` : `
  <div class="grid g2">
    <div class="card stack">
      <div class="grid g2" style="gap:12px">
        <div><label for="g-tipo">Mi documento</label><select id="g-tipo"><option value="PD" ${cfg.tipo === 'PD' ? 'selected' : ''}>Programación didáctica</option><option value="PI" ${cfg.tipo === 'PI' ? 'selected' : ''}>Programa de intervención</option></select></div>
        <div><label for="g-conv">Mi convocatoria</label><select id="g-conv">${D.CONVOCATORIAS.map(c => `<option value="${c.id}" ${c.id === cfg.conv ? 'selected' : ''}>${esc(c.n)}${c.id !== 'otra' ? ' · ' + c.min + ' min' : ''}</option>`).join('')}</select></div>
      </div>
      <div class="msg p">${esc(conv.nota)}</div>
      <div style="max-width:220px"><label for="g-min">Tiempo de la defensa (min)</label><input id="g-min" type="number" min="5" max="60" value="${cfg.min}"></div>
      <p class="note">${esc(D.CONV_AVISO)}</p>
    </div>
    <div class="card stack">
      <div><label for="g-ap">Frase de apertura (palabra por palabra)</label><textarea id="g-ap" placeholder="Les presento un… para… en…">${esc(cfg.apertura)}</textarea></div>
      <div><label for="g-ci">Frase de cierre (palabra por palabra)</label><textarea id="g-ci" placeholder="En resumen, el plan responde a… con… y lo evalúo con…">${esc(cfg.cierre)}</textarea></div>
      <div><label for="g-em">Cierre de emergencia (si se acaba el tiempo)</label><input id="g-em" value="${esc(cfg.emerg)}" placeholder="Una frase de 15 segundos"></div>
      <div><label for="g-nee">Mi NEE estrella (el hilo de toda la defensa)</label><input id="g-nee" value="${esc(cfg.nee)}" placeholder="Ej.: necesidad de anticipar los cambios"></div>
    </div>
  </div>
  <h3 style="margin:22px 0 10px">Mis bloques</h3>
  <div id="g-blks">${B.map((b, i) => `<div class="blk">
    <div class="blk-h"><div class="blk-n">${esc(b.n)}${b.tarea ? ` <span class="tag soft">Tarea oral ${b.tarea}</span>` : ''}<div class="row" style="margin-top:6px;gap:6px"><button class="sm" data-prac="${b.tarea ? 'b' + b.tarea : b.id}" data-seg="${b.tarea ? 360 : ''}">Practicar este bloque</button></div></div>
    <div><label for="g-t${i}">Minutos</label><input id="g-t${i}" type="number" step="0.5" min="0" data-i="${i}" data-k="t" value="${b.t}"></div></div>
    <label for="g-kw${i}" style="margin-top:8px">Palabras clave (las verás en grande al grabar)</label><input id="g-kw${i}" data-i="${i}" data-k="kw" value="${esc(b.kw)}">
    ${b.tarea ? `<label for="g-en${i}" style="margin-top:8px">Frase de enlace para empezar este bloque</label><input id="g-en${i}" data-i="${i}" data-k="enlace" value="${esc(b.enlace)}" placeholder="A continuación, explicaré…">` : ''}
    <details style="margin-top:10px"><summary>Lo que puntúa el tribunal${b.chk.length ? ' y qué decir' : ''}</summary>
      <ul class="dots-l">${b.ind.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${b.chk.length ? `<h4 style="margin-top:8px">Qué decir</h4><ul class="clean">${b.chk.map((x, j) => { const k = 'chk-' + cfg.tipo + '-' + i + '-' + j; return `<li class="row" style="gap:6px;flex-wrap:nowrap"><label class="check" style="flex:1"><input type="checkbox" data-chk="${k}" ${load(k, false) ? 'checked' : ''}><span>${esc(x)}</span></label><button class="sm ghost" data-prac="c${b.tarea}-${j}" title="Practicar solo esto">▶ 2 min</button></li>`; }).join('')}</ul>` : ''}
    </details></div>`).join('')}</div>
  <p class="sum" id="g-sum"></p>
  <div class="row"><button id="g-rep">Ajustar los minutos a ${cfg.min} min</button><button class="pri" id="g-go">Grabar la defensa completa</button></div>
  <div class="grid g2" style="margin-top:20px">
    <div class="card"><h3>Recuerda en cada tarea oral</h3><ul class="dots-l">${D.RECUERDA.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Errores frecuentes en las correcciones</h3><ul class="dots-l">${D.ERRORES_FRECUENTES.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </div>`}`;
  $$('#v-guion [data-op]').forEach(b => b.onclick = () => { cfg.opcion = b.dataset.op; guardarCfg(); vGuion(); });
  if (cfg.opcion === 'B') {
    $('#g-tema').oninput = e => { cfg.b.tema = e.target.value; guardarCfg(); };
    $$('[data-l]').forEach(i => i.oninput = () => { cfg.b.l[+i.dataset.l] = i.value; guardarCfg(); });
    $('#g-bmin').oninput = e => { cfg.bmin = Math.max(1, Math.min(15, +e.target.value || 3)); guardarCfg(); };
    $('#g-go').onclick = () => { modoSel = 'corta'; modoExtra = null; ir('ensayo'); };
    return;
  }
  const sum = () => { const s = bloques().reduce((a, b) => a + (+b.t || 0), 0); const d = s - cfg.min; $('#g-sum').innerHTML = `Has repartido <span style="color:var(--mag)">${fmtMin(s)} min</span> de ${cfg.min} min. ` + (Math.abs(d) < 0.01 ? 'Cuadra justo: deja algo de margen.' : d > 0 ? `<span class="ko">Te pasas ${fmtMin(d)} min.</span>` : `Te quedan ${fmtMin(-d)} min de margen.`); };
  sum();
  $('#g-tipo').onchange = e => { cfg.tipo = e.target.value; guardarCfg(); vGuion(); };
  $('#g-conv').onchange = e => { cfg.conv = e.target.value; const c = D.CONVOCATORIAS.find(x => x.id === cfg.conv); if (c && c.id !== 'otra') cfg.min = c.min; guardarCfg(); vGuion(); };
  $('#g-min').oninput = e => { cfg.min = Math.max(5, Math.min(60, +e.target.value || 30)); guardarCfg(); sum(); };
  for (const [id, k] of [['g-ap', 'apertura'], ['g-ci', 'cierre'], ['g-em', 'emerg'], ['g-nee', 'nee']]) $('#' + id).oninput = e => { cfg[k] = e.target.value; guardarCfg(); };
  $$('#g-blks [data-i]').forEach(inp => inp.oninput = () => { setBloque(+inp.dataset.i, inp.dataset.k, inp.dataset.k === 't' ? Math.max(0, +inp.value || 0) : inp.value); sum(); });
  $$('[data-chk]').forEach(c => c.onchange = () => save(c.dataset.chk, c.checked));
  $$('#v-guion [data-prac]').forEach(b => b.onclick = () => practicar(b.dataset.prac, +b.dataset.seg || null));
  $('#g-rep').onclick = () => { const B2 = bloques(); const s = B2.reduce((a, b) => a + (+b.t || 0), 0) || 1; const objetivo = cfg.min - 0.5; B2.forEach((b, i) => setBloque(i, 't', Math.max(0.5, Math.round((+b.t || 0) * objetivo / s * 2) / 2))); vGuion(); };
  $('#g-go').onclick = () => { modoSel = 'completa'; modoExtra = null; ir('ensayo'); };
}

/* =========================================================
   GRABAR (configuración)
   ========================================================= */
function vEnsayo() {
  const m = construirModo(modoSel, modoExtra);
  const total = m.bloques.reduce((a, b) => a + b.p, 0);
  const F = FASE(faseActual());
  $('#v-ensayo').innerHTML = `
  <h2>Grabar una práctica</h2>
  <p class="intro">Coloca el móvil a 2 metros, a la altura de tus ojos, en horizontal. El móvil es el tribunal: cuando la regla diga «mira al tribunal», mira a la cámara.</p>
  <div class="modes">${MODOS.map(([id, t, d]) => `<button data-m="${id}" aria-pressed="${id === modoSel}"><b>${t}</b>${esc(d)}</button>`).join('')}</div>
  <div class="grid g2" style="margin-top:18px">
    <div class="card">
      <span class="tag mag">Fase ${F.n} · ${esc(F.t)}</span>
      <h3 style="margin-top:8px">${esc(m.titulo)}</h3>
      ${modoSel === 'carta' ? cartaHTML() : ''}
      ${modoSel === 'completa' ? `<p class="note" style="margin-top:8px">Marca los bloques que quieres practicar hoy.</p><ul class="clean" style="margin-top:4px">${bloques().map(b => `<li><label class="check"><input type="checkbox" data-incl="${b.id}" ${inclDe().includes(b.id) ? 'checked' : ''}><span><b>${esc(b.n)}</b> · ${fmtMin(b.t)} min${b.kw ? `<br><span class="note">${esc(b.kw)}</span>` : ''}</span></label></li>`).join('')}</ul><div class="row"><button class="sm ghost" id="e-todos">Todos</button><button class="sm ghost" id="e-ninguno">Ninguno</button></div>` :
      `<ol class="plan-l clean" style="margin-top:8px">${m.bloques.map(b => `<li><span><b>${esc(b.n)}</b>${b.kw ? `<br><span class="note">${esc(b.kw)}</span>` : ''}</span><span>${fmt(b.p)}</span></li>`).join('')}</ol>`}
      <p class="sum">Total previsto: ${fmt(total)}</p>
      ${F.metas.length ? `<div class="msg">🎯 ${F.metas.map(esc).join('<br>🎯 ')}</div>` : ''}
      <button class="pri" id="e-go" style="width:100%;min-height:56px;font-size:18px;margin-top:6px">Empezar a grabar</button>
      <label class="check" style="margin-top:8px"><input type="checkbox" id="e-rap" ${cfg.rapido ? 'checked' : ''}><span><b>Inicio rápido</b> <span class="note">· sin calibrar la mirada ni cuenta atrás. Empieza a grabar al momento; la mirada se mide algo peor.</span></span></label>
      ${cfg.rapido ? '' : '<p class="note">Antes de empezar, la app te pedirá que mires a la cámara 3 segundos para calibrar la mirada. Puedes saltarlo.</p>'}
    </div>
    <div class="card stack">
      <div class="toggles">
        <label class="check"><input type="checkbox" id="e-an" ${cfg.analizar ? 'checked' : ''}><span><b>Analizar mirada, postura y manos</b><br><span class="note">Cuenta las veces que miras a la cámara, cuánto lees seguido, si te tocas la cara o el pelo y si empiezas y terminas en la posición inicial.</span></span></label>
        <label class="check"><input type="checkbox" id="e-tr" ${cfg.transcribir ? 'checked' : ''} ${transcripcionDisponible() ? '' : 'disabled'}><span><b>Contar muletillas y frases de enlace</b><br><span class="note">${transcripcionDisponible() ? 'Usa el reconocimiento de voz del navegador (mejor en Chrome de ordenador). En algunos móviles Android interfiere con la grabación: si el vídeo sale sin sonido, desactívalo.' : 'Tu navegador no tiene reconocimiento de voz. Cuenta las muletillas en la revisión.'}</span></span></label>
        <label class="check"><input type="checkbox" id="e-oc" ${cfg.ocultar ? 'checked' : ''}><span><b>No verme mientras grabo</b><br><span class="note">Solo verás el reloj y tus palabras clave. Ayuda a no distraerte con tu imagen.</span></span></label>
        ${modoSel === 'preguntas' ? `<label class="check"><input type="checkbox" id="e-le" ${cfg.leer ? 'checked' : ''}><span><b>El tribunal lee la pregunta en voz alta</b></span></label>` : ''}
      </div>
      <div><label for="e-av">Cambio de apartado</label><select id="e-av">
        <option value="manual" ${cfg.avance === 'manual' ? 'selected' : ''}>Lo marco yo: toco la pantalla o pulso espacio, → o un mando de presentaciones</option>
        <option value="auto" ${cfg.avance === 'auto' ? 'selected' : ''}>Reloj guía: avanza solo con los minutos previstos</option></select>
        <p class="note">Si el móvil está lejos, usa el reloj guía. Después podrás ajustar en la revisión el minuto exacto de cada cambio.</p></div>
      <div><label for="e-cam">Cámara</label><select id="e-cam"><option value="user" ${cfg.camara === 'user' ? 'selected' : ''}>Frontal</option><option value="environment" ${cfg.camara === 'environment' ? 'selected' : ''}>Trasera (mejor imagen; no te ves)</option></select></div>
      <details><summary>Antes de grabar</summary><ul class="clean">${D.ANTES_GRABAR.map((x, i) => `<li><label class="check"><input type="checkbox"><span>${esc(x)}</span></label></li>`).join('')}</ul></details>
    </div>
  </div>`;
  $$('[data-m]').forEach(b => b.onclick = () => { modoSel = b.dataset.m; modoExtra = null; vEnsayo(); });
  $('#e-an').onchange = e => { cfg.analizar = e.target.checked; guardarCfg(); };
  const tr = $('#e-tr'); if (tr) tr.onchange = e => { cfg.transcribir = e.target.checked; guardarCfg(); };
  $('#e-oc').onchange = e => { cfg.ocultar = e.target.checked; guardarCfg(); };
  const le = $('#e-le'); if (le) le.onchange = e => { cfg.leer = e.target.checked; guardarCfg(); };
  $('#e-av').onchange = e => { cfg.avance = e.target.value; guardarCfg(); };
  $('#e-cam').onchange = e => { cfg.camara = e.target.value; guardarCfg(); };
  $('#e-go').onclick = () => grabar(construirModo(modoSel, modoExtra));
  $('#e-rap').onchange = e => { cfg.rapido = e.target.checked; guardarCfg(); vEnsayo(); };
  $$('[data-incl]').forEach(c => c.onchange = () => { const ids = $$('[data-incl]').filter(x => x.checked).map(x => x.dataset.incl); cfg.incl[cfg.tipo] = ids.length ? ids : null; guardarCfg(); vEnsayo(); });
  const todos = $('#e-todos'); if (todos) { todos.onclick = () => { cfg.incl[cfg.tipo] = null; guardarCfg(); vEnsayo(); }; $('#e-ninguno').onclick = () => { cfg.incl[cfg.tipo] = [bloques()[1].id]; guardarCfg(); vEnsayo(); }; }
  enlazarCarta();
}
const DURS = [[30, '30 s'], [60, '1 min'], [120, '2 min'], [180, '3 min'], [300, '5 min'], [420, '7 min']];
function cartaHTML() {
  const c = cfg.carta, P = piezas(), p = pieza(c.id), seg = c.seg || p.seg;
  const grupos = [...new Set(P.map(x => x.g))].filter(g => cfg.opcion === 'B' ? !g.startsWith('Bloque') && g !== 'Refuerzos del plan · opción A' : g !== 'Temario y casos · opción B');
  return `<div class="stack" style="margin-top:10px">
    <div><label for="c-pz">¿Qué quieres practicar?</label><select id="c-pz">${grupos.map(g => `<optgroup label="${esc(g)}">${P.filter(x => x.g === g).map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.n.length > 90 ? x.n.slice(0, 88) + '…' : x.n)}</option>`).join('')}</optgroup>`).join('')}</select></div>
    ${c.id === 'libre' ? `<div><label for="c-lib">Tu tema</label><input id="c-lib" value="${esc(c.libre)}" placeholder="Ej.: la coordinación con la familia"></div>` : ''}
    <div><label>Duración</label><div class="row" style="gap:6px">${DURS.map(([v, t]) => `<button class="sm ${seg === v ? 'pri' : 'ghost'}" data-dur="${v}">${t}</button>`).join('')}<input id="c-min" type="number" min="0.5" max="40" step="0.5" style="width:90px" value="${seg / 60}" aria-label="Minutos"><span class="note">min</span></div></div>
    <div><label for="c-kw">Palabras clave que verás al grabar <span class="note">(opcional)</span></label><input id="c-kw" value="${esc(c.kw != null && c.kw !== '' ? c.kw : p.kw)}" placeholder="2-5 palabras"></div>
    ${seg >= 60 ? `<label class="check"><input type="checkbox" id="c-adc" ${c.est === 'adc' ? 'checked' : ''}><span>Con apertura y cierre <span class="note">· para entrenar las frases de enlace y las pausas</span></span></label>` : ''}
  </div>`;
}
function enlazarCarta() {
  const pz = $('#c-pz'); if (!pz) return;
  const c = cfg.carta, upd = () => { guardarCfg(); vEnsayo(); };
  pz.onchange = () => { c.id = pz.value; c.seg = null; c.kw = null; upd(); };
  $$('[data-dur]').forEach(b => b.onclick = () => { c.seg = +b.dataset.dur; upd(); });
  $('#c-min').onchange = e => { const v = +e.target.value; if (v > 0) { c.seg = Math.round(Math.min(40, v) * 60); upd(); } };
  $('#c-kw').onchange = e => { c.kw = e.target.value; upd(); };
  const lib = $('#c-lib'); if (lib) lib.onchange = e => { c.libre = e.target.value; upd(); };
  const adc = $('#c-adc'); if (adc) adc.onchange = e => { c.est = e.target.checked ? 'adc' : 'uno'; upd(); };
}
function practicar(id, seg) { cfg.carta = Object.assign({}, DEF.carta, { id, seg: seg || null }); guardarCfg(); modoSel = 'carta'; modoExtra = null; ir('ensayo'); }

/* =========================================================
   ESCENARIO DE GRABACIÓN
   ========================================================= */
let R = null; // grabación en curso
const ov = (html) => { const o = $('#st-overlay'); o.innerHTML = html; o.classList.toggle('on', !!html); };
function elegirMime() {
  const c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (!window.MediaRecorder) return null;
  return c.find(x => { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } }) || '';
}
async function grabar(m) {
  const st = $('#stage');
  st.hidden = false; st.className = (cfg.ocultar ? 'hidecam ' : '') + (cfg.camara === 'environment' ? 'nomirror' : '');
  document.body.style.overflow = 'hidden';
  R = { m, bloques: m.bloques, idx: 0, cambios: [0], estado: 'prep' };
  $('#st-reclbl').textContent = 'Preparando…'; $('#st-mul').hidden = true;
  pintarStage(0);
  ov(`<div>Pidiendo permiso para la cámara y el micrófono…</div><p>Si el navegador pregunta, pulsa «Permitir».</p><div><button class="st-end" id="ov-cancel">Cancelar</button></div>`);
  $('#ov-cancel').onclick = cancelar;
  try {
    R.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cfg.camara, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    ov(`<div>No se puede usar la cámara</div><p>${e && e.name === 'NotAllowedError' ? 'Has denegado el permiso. Actívalo en los ajustes del navegador para esta página y vuelve a intentarlo.' : 'Tu navegador no deja usar la cámara aquí. Abre la app en Chrome o Safari. También puedes grabarte con la cámara del móvil y subir el vídeo en «Revisar».'}</p><div><button class="st-end" id="ov-cancel">Volver</button></div>`);
    $('#ov-cancel').onclick = cancelar; return;
  }
  if (!R) return stopTracks();
  const cam = $('#cam'); cam.srcObject = R.stream; try { await cam.play(); } catch (e) {}
  R.av = new AnalizadorVideo();
  if (cfg.analizar && cfg.rapido) {
    cargarModelos().then(ok => { if (ok && R && R.estado === 'rec' && !R.av.activo) R.av.iniciar(cam, R.reloj); });
  } else if (cfg.analizar) {
    const ok = await cargarModelos(t => t && ov(`<div>${esc(t)}</div><p>La primera vez tarda un poco. Después funciona sin conexión.</p>`));
    if (!R) return;
    if (ok) {
      ov(`<div>Mira a la cámara</div><p>Como si miraras al tribunal. Quédate quieta 3 segundos.</p><div class="prog"><b id="ov-prog"></b></div><div><button class="st-end" id="ov-skip">Saltar</button></div>`);
      $('#ov-skip').onclick = e => { e.stopPropagation(); if (R) R.saltar = true; };
      await new Promise(r => setTimeout(r, 900));
      const okc = R.saltar ? false : await R.av.calibrar(cam, 2.6, p => { const b = $('#ov-prog'); if (b) b.style.width = Math.round(p * 100) + '%'; }, () => !R || R.saltar);
      if (!R) return;
      if (!okc && !R.saltar) { ov(`<div>No te veo bien la cara</div><p>Acércate un poco o pon más luz de frente. La grabación funciona igual, pero la mirada se medirá peor.</p>`); await new Promise(r => setTimeout(r, 2500)); }
    } else { ov(`<div>El análisis de vídeo no está disponible</div><p>Se grabará el vídeo igual. Podrás revisarlo con las tres pasadas.</p>`); await new Promise(r => setTimeout(r, 2500)); }
  }
  if (!R) return;
  if (!cfg.rapido) for (const n of [3, 2, 1]) { if (R.ya) break; ov(`<div>Posición inicial</div><p>Pies a la altura de los hombros y manos juntas a la cintura.</p><div class="big">${n}</div><div><button class="st-next" id="ov-ya">Empezar ya</button></div>`); $('#ov-ya').onclick = e => { e.stopPropagation(); if (R) R.ya = true; }; await new Promise(r => setTimeout(r, 1000)); if (!R) return; }
  ov('');
  iniciarGrabacion();
}
function stopTracks() { const c = $('#cam'); if (c.srcObject) { c.srcObject.getTracks().forEach(t => t.stop()); c.srcObject = null; } }
function cancelar() {
  if (R) { try { R.rec && R.rec.state !== 'inactive' && R.rec.stop(); } catch (e) {} if (R.av) R.av.activo = false; if (R.aa) R.aa.activo = false; if (R.tr) R.tr.detener(); if (R.ctx) R.ctx.close().catch(() => {}); clearInterval(R.tick); }
  R = null; stopTracks(); try { speechSynthesis.cancel(); } catch (e) {}
  $('#stage').hidden = true; ov(''); document.body.style.overflow = '';
}
function iniciarGrabacion() {
  const mime = elegirMime();
  R.chunks = [];
  try { R.rec = mime === null ? null : new MediaRecorder(R.stream, mime ? { mimeType: mime, videoBitsPerSecond: 2_000_000 } : undefined); } catch (e) { R.rec = null; }
  if (R.rec) { R.rec.ondataavailable = e => e.data && e.data.size && R.chunks.push(e.data); R.rec.start(1000); R.mime = R.rec.mimeType || mime || 'video/webm'; }
  else toast('Este navegador no puede grabar vídeo. Se medirá todo, pero sin vídeo.');
  R.t0 = performance.now(); R.estado = 'rec';
  const reloj = () => (performance.now() - R.t0) / 1000;
  R.reloj = reloj;
  if (cfg.analizar && R.av.disponible && !R.av.activo) R.av.iniciar($('#cam'), reloj);
  try { R.ctx = new (window.AudioContext || window.webkitAudioContext)(); R.aa = new AnalizadorAudio(R.ctx, R.ctx.createMediaStreamSource(R.stream)); R.aa.iniciar(reloj); } catch (e) { R.aa = null; }
  if (cfg.transcribir && transcripcionDisponible()) { R.tr = new Transcriptor(); R.mulVivo = 0; $('#st-mul').hidden = false; R.tr.iniciar(reloj, it => { R.mulVivo += analizarTexto([it]).mul.length; $('#st-mul').textContent = R.mulVivo + ' muletillas'; }); }
  $('#stage').classList.add('rec'); $('#st-reclbl').textContent = 'Grabando';
  leerPregunta();
  R.tick = setInterval(() => pintarStage(reloj()), 200);
}
function leerPregunta() {
  const b = R.bloques[R.idx];
  if (b && b.q && cfg.leer && window.speechSynthesis) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(b.q); u.lang = 'es-ES'; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {} }
}
function pintarStage(t) {
  if (!R) return;
  const B = R.bloques, i = R.idx, b = B[i], ini = R.cambios[i] || 0, el = t - ini;
  if (R.estado === 'rec' && cfg.avance === 'auto' && i < B.length - 1 && el >= b.p) { siguiente(); return; }
  $('#st-block').textContent = (B.length > 1 ? (i + 1) + '/' + B.length + ' · ' : '') + b.n;
  $('#st-time').textContent = fmt(el);
  $('#st-plan').textContent = 'de ' + fmt(b.p) + ' previstos';
  $('#st-kw').textContent = b.q ? b.q : (b.kw || '');
  const st = $('#stage'); const over = el > b.p, near = !over && b.p - el <= 30;
  st.classList.toggle('over', over); st.classList.toggle('near', near);
  let guia = '';
  if (over && i < B.length - 1) guia = 'Tiempo cumplido: cierra el apartado, pausa de 2 segundos y pasa al siguiente.';
  else if (over) guia = cfg.emerg ? 'Cierre de emergencia: ' + cfg.emerg : 'Tiempo cumplido: cierra ya.';
  else if (near) guia = i < B.length - 1 ? 'Quedan ' + fmt(b.p - el) + '. Después: ' + B[i + 1].n : 'Quedan ' + fmt(b.p - el) + '. Prepara tu cierre.';
  else if (b.enlace && el < 8) guia = 'Enlace: ' + b.enlace;
  $('#st-guide').textContent = guia;
  const total = B.reduce((a, x) => a + x.p, 0);
  $('#st-total').textContent = 'Total ' + fmt(t) + ' / ' + fmt(total);
  $('#st-bar').innerHTML = B.map((x, j) => { const a = R.cambios[j], e = j < i ? R.cambios[j + 1] - a : j === i ? el : 0; return `<i style="flex:${Math.max(x.p, 10)}" class="${e > x.p ? 'over' : ''}"><b style="width:${Math.min(100, x.p ? e / x.p * 100 : 0)}%"></b></i>`; }).join('');
  $('#st-next').textContent = i < B.length - 1 ? 'Siguiente →' : 'Terminar';
  const g = $('#st-gaze'); g.style.display = R.av && R.av.activo ? '' : 'none';
  if (R.av && R.av.activo) { g.className = 'st-gaze ' + R.av.estado; g.lastChild.textContent = { front: 'miras al tribunal', down: 'miras abajo', away: 'miras a un lado', none: 'no te veo' }[R.av.estado]; }
}
function siguiente() {
  if (!R || R.estado !== 'rec') return;
  if (R.idx >= R.bloques.length - 1) return terminar();
  R.idx++; R.cambios.push(+R.reloj().toFixed(2)); pintarStage(R.reloj()); leerPregunta();
}
async function terminar() {
  if (!R || R.estado !== 'rec') return;
  R.estado = 'fin'; clearInterval(R.tick);
  const dur = R.reloj();
  ov('<div>Guardando tu práctica…</div>');
  try { speechSynthesis.cancel(); } catch (e) {}
  const v = R.av.activo ? R.av.detener(dur) : null;
  const a = R.aa ? R.aa.detener() : null;
  const textos = R.tr ? R.tr.detener() : [];
  let blob = null;
  if (R.rec && R.rec.state !== 'inactive') { await new Promise(r => { R.rec.onstop = r; R.rec.stop(); }); blob = new Blob(R.chunks, { type: R.mime }); }
  if (R.ctx) R.ctx.close().catch(() => {});
  stopTracks();
  const ses = { id: Date.now().toString(36), fecha: new Date().toISOString(), modo: R.m.modo, titulo: R.m.titulo, fase: faseActual(), opcion: cfg.opcion,
    bloques: R.bloques.map(b => ({ n: b.n, p: b.p })), cambios: R.cambios, dur: +dur.toFixed(2), raw: { v, a, textos }, taps: [], notas: [], auto: {}, hoja: {}, rub: {}, video: false, mime: R.mime || '' };
  if (blob && blob.size) { try { await idb.put(ses.id, blob); ses.video = true; await podarVideos(ses.id); } catch (e) { toast('No se ha podido guardar el vídeo en el navegador. Descárgalo en la revisión.'); R.blobTemporal = blob; } }
  sesiones.push(ses); guardarSes();
  blobTemp = ses.video ? null : blob;
  R = null; $('#stage').hidden = true; ov(''); document.body.style.overflow = '';
  revId = ses.id; pasadaInicial = null; ir('revision');
}
let blobTemp = null;
async function podarVideos(keep) {
  const con = sesiones.filter(s => s.video && s.id !== keep);
  while (con.length >= MAX_VIDEOS) { const s = con.shift(); try { await idb.del(s.id); } catch (e) {} s.video = false; }
  guardarSes();
}
$('#st-next').onclick = e => { e.stopPropagation(); siguiente(); };
$('#st-end').onclick = e => { e.stopPropagation(); if (R && R.estado === 'rec') terminar(); else cancelar(); };
$('#stage').addEventListener('click', e => { if (R && R.estado === 'rec' && cfg.avance === 'manual' && !e.target.closest('button')) siguiente(); });
document.addEventListener('keydown', e => {
  if ($('#stage').hidden || !R) return;
  if (['Space', 'ArrowRight', 'PageDown', 'Enter'].includes(e.code)) { e.preventDefault(); siguiente(); }
  if (e.code === 'Escape') { e.preventDefault(); if (R.estado === 'rec') terminar(); else cancelar(); }
});

/* =========================================================
   CÁLCULO DE RESULTADOS
   ========================================================= */
function compilar(s) {
  const dur = s.dur, v0 = s.raw && s.raw.v, caraPoca = !!(v0 && v0.pctCara != null && v0.pctCara < 0.3), v = caraPoca ? null : v0, a = s.raw && s.raw.a, textos = (s.raw && s.raw.textos) || [];
  const tx = analizarTexto(textos);
  const n = s.bloques.length;
  const cambios = s.cambios.slice(0, n);
  const blq = s.bloques.map((b, i) => ({ n: b.n, p: b.p, a: cambios[i], b: i < cambios.length - 1 ? cambios[i + 1] : (i === cambios.length - 1 ? dur : null) }));
  const per3 = x => dur > 20 ? x * 180 / dur : x;
  const downs = v ? v.segsMirada.filter(x => x.s === 'down') : [];
  const downIn = (ia, ib) => downs.reduce((acc, x) => acc + Math.max(0, Math.min(x.b, ib) - Math.max(x.a, ia)), 0);
  const tapsDe = k => s.taps.filter(x => x.k === k);
  const camb = cambios.slice(1);
  const pausas = a ? a.pausas : [];
  const pausaCambios = a && camb.length ? { ok: camb.filter(t => pausas.some(p => p.a <= t + 3 && p.a + p.d >= t - 4)).length, total: camb.length, sin: camb.filter(t => !pausas.some(p => p.a <= t + 3 && p.a + p.d >= t - 4)) } : null;
  const enl = textos.length && camb.length ? { ok: camb.filter(t => tx.enl.some(e => e >= t - 3 && e <= t + 20)).length, total: camb.length, sin: camb.filter(t => !tx.enl.some(e => e >= t - 3 && e <= t + 20)) } : null;
  const mulAuto = textos.length ? tx.mul : null;
  const mulN = mulAuto ? mulAuto.length : (tapsDe('mul').length || null);
  const toquesAuto = v0 ? v0.toques : [];
  const toqN = toquesAuto.length + tapsDe('toque').length;
  return {
    dur, plan: s.bloques.reduce((x, b) => x + b.p, 0), blq,
    v: !!v, caraPoca, poseV: v0, miradas: v ? v.miradas : null, miradas3: v ? per3(v.miradas) : null, pctFrente: v ? v.pctFrente : null,
    lecturaMax: v ? v.lecturaMax : null, lecturas: v ? v.lecturas.filter(x => x.d >= 5) : [],
    toques: toquesAuto, toques3: v0 || tapsDe('toque').length ? per3(toqN) : null,
    posIni: v0 ? v0.posIni : null, posFin: v0 ? v0.posFin : null, desp: v0 ? v0.desplazamientos : [], fuera: v0 ? v0.fuera : [],
    ap: v && cambios.length >= 2 ? downIn(blq[0].a, blq[0].b ?? dur) : null,
    ci: v && blq.length >= 2 && blq[n - 1].b != null && /cierre/i.test(blq[n - 1].n) ? downIn(blq[n - 1].a, blq[n - 1].b) : null,
    pausas, pausaCambios, enl, mul: mulAuto || [], mulN, mul3: mulN != null ? per3(mulN) : null,
    enum: tx.enu.length, dedos: tapsDe('dedos').length, palabras: tx.palabras, ppm: textos.length && dur > 30 ? Math.round(tx.palabras / (dur / 60)) : null,
    transcrito: textos.length > 0
  };
}
const ratioSug = r => r == null ? null : r >= 0.999 ? 4 : r >= 0.66 ? 3 : r >= 0.33 ? 2 : 1;
const est = sug => sug == null ? null : sug >= 4 ? 'ok' : sug >= 3 ? 'mid' : 'ko';
function indicadores(s, M) {
  const L = [];
  const add = (id, fase, n, meta, val, sug) => L.push({ id, fase, n, meta, val, sug, est: est(sug) });
  // Fase 1
  const sinCara = M.caraPoca ? 'No se te ve bien la cara en el vídeo: luz de frente y móvil a 2 m, a la altura de los ojos' : 'Sin datos de vídeo';
  let sugAp = null, valAp = sinCara;
  if (M.ap != null) { const okA = M.ap < 1.5, okC = M.ci == null ? null : M.ci < 1.5; sugAp = okC == null ? (okA ? 4 : 1) : (okA && okC ? 4 : okA || okC ? 2 : 1); valAp = `Apertura: ${M.ap.toFixed(1)} s mirando abajo` + (M.ci != null ? ` · Cierre: ${M.ci.toFixed(1)} s` : ''); }
  add('apcie', 1, 'Apertura y cierre sin papel', 'Sin mirar el papel', valAp, sugAp);
  add('enlace', 1, 'Frase de enlace en cada cambio de apartado', 'En todos los cambios', M.enl ? `${M.enl.ok} de ${M.enl.total} ${M.enl.total === 1 ? 'cambio' : 'cambios'}` : (M.blq.length < 2 ? 'Sin cambios de apartado' : 'Activa «contar muletillas y frases de enlace» o cuéntalo en la pasada 3'), M.enl ? ratioSug(M.enl.ok / M.enl.total) : null);
  // Fase 2
  add('pausa', 2, 'Pausa en cada cambio de apartado', 'Pausa de 2 s en todos', M.pausaCambios ? `${M.pausaCambios.ok} de ${M.pausaCambios.total} ${M.pausaCambios.total === 1 ? 'cambio' : 'cambios'}` : 'Sin datos', M.pausaCambios ? ratioSug(M.pausaCambios.ok / M.pausaCambios.total) : null);
  add('mul', 2, 'Muletillas en 3 minutos', '5 o menos', M.mul3 != null ? `${fmtMin(M.mul3)} en 3 min (${M.mulN} en total${M.transcrito ? '' : ', contadas por ti'})` : 'Cuéntalas en la pasada 2', M.mul3 == null ? null : M.mul3 <= 5 ? 4 : M.mul3 <= 7 ? 3 : M.mul3 <= 10 ? 2 : 1);
  // Fase 3
  add('mira', 3, 'Veces que miras al tribunal en 3 minutos', '10 o más', M.miradas3 != null ? `${fmtMin(M.miradas3)} en 3 min · ${Math.round(M.pctFrente * 100)} % del tiempo mirando a la cámara` : sinCara, M.miradas3 == null ? null : (M.miradas3 >= 10 || M.pctFrente >= 0.8) ? 4 : M.miradas3 >= 7 ? 3 : M.miradas3 >= 4 ? 2 : 1);
  add('lect', 3, 'Tiempo máximo leyendo seguido', '5 s como máximo', M.lecturaMax != null ? `${M.lecturaMax.toFixed(1)} s` + (M.lecturas.length ? ` · ${M.lecturas.length} veces más de 5 s` : '') : sinCara, M.lecturaMax == null ? null : M.lecturaMax <= 5 ? 4 : M.lecturaMax <= 8 ? 3 : M.lecturaMax <= 12 ? 2 : 1);
  // Fase 4
  const pv = [M.posIni, M.posFin].filter(x => x != null);
  add('pos', 4, 'Posición inicial al empezar y al terminar', 'Manos juntas a la cintura', pv.length ? `Al empezar: ${M.posIni == null ? '—' : M.posIni ? 'sí' : 'no'} · Al terminar: ${M.posFin == null ? '—' : M.posFin ? 'sí' : 'no'}` : 'Sin datos (que se te vea de las rodillas hacia arriba)', pv.length ? (pv.every(Boolean) ? 4 : pv.some(Boolean) ? 2 : 1) : null);
  add('dedos', 4, 'Enumeraciones marcadas con los dedos', 'Todas', M.dedos || M.enum ? `${M.dedos} marcadas${M.enum ? ' de ' + M.enum + ' enumeraciones detectadas' : ''}` : 'Cuéntalas en la pasada 1', M.enum ? ratioSug(Math.min(1, M.dedos / M.enum)) : null);
  add('toque', 4, 'Gestos de tocarte el pelo, la ropa o el bolígrafo en 3 minutos', 'Cero', M.toques3 != null ? `${fmtMin(M.toques3)} en 3 min` : 'Sin datos de vídeo', M.toques3 == null ? null : M.toques3 < 0.5 ? 4 : M.toques3 <= 1 ? 3 : M.toques3 <= 3 ? 2 : 1);
  // Fase 5
  const dev = M.dur - M.plan, tol = M.plan >= 600 ? 60 : Math.max(20, M.plan * 0.15);
  add('tiempo', 5, 'Terminas dentro del tiempo', M.plan >= 600 ? 'Margen de 1 minuto como máximo' : 'Cerca del tiempo previsto', `${fmt(M.dur)} de ${fmt(M.plan)} (${dev >= 0 ? '+' : '−'}${fmt(Math.abs(dev))})`, Math.abs(dev) <= tol ? 4 : Math.abs(dev) <= tol * 2 ? 3 : Math.abs(dev) <= tol * 3 ? 2 : 1);
  return L;
}
function puntos(s, M) {
  const f = s.fase, C = [];
  const add = (fase, t, txt, sev) => C.push({ pr: (fase === f ? 0 : fase < f ? 1 : 2) * 10 - sev, t, txt });
  if (M.ap != null && M.ap >= 1.5) add(1, M.blq[0].a, `En la apertura miras el papel ${M.ap.toFixed(0)} s. Apréndela palabra por palabra y dila mirando a la cámara.`, 3);
  if (M.ci != null && M.ci >= 1.5) add(1, M.blq[M.blq.length - 1].a, `En el cierre miras el papel ${M.ci.toFixed(0)} s. Dilo de memoria, mirando a la cámara.`, 3);
  if (M.enl) M.enl.sin.forEach(t => { const b = M.blq.find(x => Math.abs(x.a - t) < 0.01); add(1, t, `Empiezas «${b ? b.n : 'el apartado'}» sin frase de enlace. Ejemplo: «A continuación, explicaré…».`, 2); });
  if (M.pausaCambios) M.pausaCambios.sin.forEach(t => add(2, t, 'Cambias de apartado sin pausa. Cuenta «uno, dos» en silencio antes de la frase de enlace.', 2));
  if (M.mul3 != null && M.mul3 > 5) { let best = null; for (const m of M.mul) { const n = M.mul.filter(x => x.t >= m.t && x.t < m.t + 30).length; if (!best || n > best.n) best = { t: m.t, n }; } const top = [...new Set(M.mul.map(x => x.m))].slice(0, 3).map(x => '«' + x + '»').join(', '); add(2, best ? best.t : 0, `${fmtMin(M.mul3)} muletillas en 3 minutos${top ? ' (' + top + ')' : ''}. Meta: 5 o menos. Cambia la muletilla por una pausa en silencio.`, 3); }
  if (M.lecturas.length) { const w = M.lecturas.reduce((a, b) => b.d > a.d ? b : a); add(3, w.a, `Lees el papel ${w.d.toFixed(0)} s seguidos. Meta: 5 s como máximo. Mira el papel solo al cambiar de apartado.`, 3); }
  if (M.miradas3 != null && M.miradas3 < 10 && M.pctFrente < 0.8) add(3, 0, `Miras a la cámara ${fmtMin(M.miradas3)} veces en 3 minutos. Meta: 10 o más. Reparte la mirada: izquierda, centro, derecha.`, 2);
  if (M.posIni === false) add(4, 0, 'Empiezas sin la posición inicial. Antes de hablar: pies a la altura de los hombros y manos juntas a la cintura.', 2);
  if (M.posFin === false) add(4, Math.max(0, M.dur - 4), 'Terminas sin volver a la posición inicial: manos juntas a la cintura.', 1);
  M.toques.forEach(t => add(4, t, 'Te tocas la cara o el pelo. Cuando termines un gesto, vuelve a la posición inicial.', 2));
  M.desp.forEach(t => add(4, t, 'Te desplazas. Quédate quieta con los pies a la altura de los hombros (salvo para señalar la pizarra).', 1));
  M.blq.forEach(b => { if (b.b != null && b.p >= 60 && b.b - b.a > b.p * 1.25) add(5, b.a, `«${b.n}» dura ${fmt(b.b - b.a)} y tenías ${fmt(b.p)}. Quita detalle a ese bloque.`, 2); });
  const dev = M.dur - M.plan; if (M.plan >= 120 && Math.abs(dev) > Math.max(60, M.plan * 0.15)) add(5, Math.min(M.dur, M.plan), dev > 0 ? `Te pasas ${fmt(dev)} del tiempo. El tribunal puede cortarte: ensaya con tu cierre de emergencia.` : `Terminas ${fmt(-dev)} antes de tiempo. Añade un ejemplo de aula en tus bloques más cortos.`, 2);
  if (M.caraPoca) add(3, 0, 'En casi todo el vídeo no se te ve la cara. Pon el móvil a 2 metros, a la altura de tus ojos, con luz de frente.', 4);
  if (!M.caraPoca) M.fuera.forEach(x => add(3, x.a, `Durante ${x.d.toFixed(0)} s no se te ve la cara. Si escribes en la pizarra, vuelve a mirar al tribunal al terminar.`, 0));
  C.sort((a, b) => a.pr - b.pr || a.t - b.t);
  const out = []; for (const c of C) { if (out.some(o => o.txt === c.txt)) continue; out.push(c); if (out.length === 3) break; }
  return out.sort((a, b) => a.t - b.t);
}

/* =========================================================
   REVISAR
   ========================================================= */
let pasada = 3, vidURL = null;
async function vRevision() {
  const el = $('#v-revision');
  if (!sesiones.length) {
    el.innerHTML = `<h2>Revisar</h2><div class="empty" style="margin-top:16px">Todavía no hay prácticas.<br><br><a href="#ensayo"><button class="pri">Grabar la primera</button></a></div>${subirHTML()}`;
    enlazarSubir(); return;
  }
  const s = sesion(revId) || sesiones[sesiones.length - 1]; revId = s.id;
  const M = compilar(s), IND = indicadores(s, M), P = puntos(s, M), f = s.fase, F = FASE(f);
  const indFase = f === 0 || f === 5 ? IND : IND.filter(x => x.fase === f);
  if (pasadaInicial) { pasada = pasadaInicial; pasadaInicial = null; }
  el.innerHTML = `
  <div class="row between"><h2>Revisar</h2><select id="r-sel" style="max-width:420px">${sesiones.slice().reverse().map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${new Date(x.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} · ${esc(x.titulo)}</option>`).join('')}</select></div>
  <p class="intro">${esc(s.titulo)} · Fase ${f} (${esc(F.t)}) · ${fmt(s.dur)} grabados. Mira el vídeo tres veces, fijándote en una sola cosa en cada pasada, y termina eligiendo una única mejora.</p>
  <div class="rev">
    <div class="stack">
      <div class="player ${pasada === 2 ? 'audio' : ''}" id="r-pl"><video id="r-vid" controls playsinline preload="metadata"></video><div class="lbl">Pasada 2 · Solo voz<br><span style="font:700 15px 'Nunito Sans'">Escucha sin mirar la imagen</span></div></div>
      <div id="r-novid" class="note" hidden></div>
      <div class="tl" id="r-tl" title="Toca para ir a ese minuto"></div>
      <div class="legend"><span><i style="background:#f08a1c"></i>lectura &gt;5 s</span><span><i style="background:var(--bad)"></i>toque</span><span><i style="background:var(--pur)"></i>muletilla</span><span><i style="background:#c79c00"></i>sin pausa</span><span><i style="background:#1c8ef0"></i>desplazamiento</span><span><i style="background:var(--lime)"></i>nota</span></div>
      <div class="card">
        <h3>Las tres pasadas</h3>
        <div class="passes" style="margin-top:10px">${D.PASADAS.map(p => `<button data-pa="${p.n}" aria-pressed="${p.n === pasada}">${p.n} · ${p.t}</button>`).join('')}</div>
        <p class="note" style="margin-top:8px"><b>Me fijo en:</b> ${esc(D.PASADAS[pasada - 1].f)}. Pulsa un botón cada vez que lo veas: queda marcado en su minuto.</p>
        <div class="taps">${D.PASADAS[pasada - 1].taps.map(([k, t]) => `<button data-tap="${k}">${esc(t)} <b>${s.taps.filter(x => x.k === k).length}</b></button>`).join('')}</div>
        <div class="row" style="margin-top:10px"><input id="r-nota" style="flex:1 1 200px" placeholder="Nota en este minuto"><button class="sm" id="r-addn">Añadir nota</button></div>
        ${s.notas.length || s.taps.length ? `<details style="margin-top:10px"><summary>Mis marcas (${s.notas.length + s.taps.length})</summary><ul class="clean">${[...s.notas.map(x => ({ ...x, tipo: 'n' })), ...s.taps.map(x => ({ ...x, tipo: 't' }))].sort((a, b) => a.t - b.t).map(x => `<li class="row" style="padding:4px 0"><button class="min" data-go="${x.t}">${fmt(x.t)}</button><span style="flex:1">${esc(x.tipo === 'n' ? x.x : tapNombre(x.k))}</span><button class="sm ghost" data-delm="${x.tipo}:${x.t}:${esc(x.k || '')}" aria-label="Borrar">✕</button></li>`).join('')}</ul></details>` : ''}
      </div>
      <div class="card">
        <h3>Tiempos por apartado</h3>
        <div class="scroll"><table><thead><tr><th>Apartado</th><th class="num">Empieza</th><th class="num">Previsto</th><th class="num">Real</th><th></th></tr></thead><tbody>
        ${M.blq.map((b, i) => { const r = b.b == null ? null : b.b - b.a; const d = r == null ? 0 : r - b.p; return `<tr><td>${esc(b.n)}</td><td class="num">${b.a == null ? '—' : fmt(b.a)}</td><td class="num">${fmt(b.p)}</td><td class="num ${r == null ? '' : d > Math.max(20, b.p * 0.2) ? 'ko' : d < -Math.max(20, b.p * 0.3) ? 'mid' : 'ok'}">${r == null ? 'no llegaste' : fmt(r)}</td><td>${i > 0 ? `<button class="sm ghost" data-cb="${i}">Empieza aquí</button>` : ''}</td></tr>`; }).join('')}
        <tr><td><b>Total</b></td><td></td><td class="num"><b>${fmt(M.plan)}</b></td><td class="num"><b>${fmt(M.dur)}</b></td><td></td></tr></tbody></table></div>
        <p class="note">«Empieza aquí» marca el inicio de ese apartado en el minuto en que está parado el vídeo. Úsalo si cambiaste de apartado sin tocar la pantalla.</p>
      </div>
    </div>
    <div class="stack">
      <div class="card">
        <h3>Tus 3 puntos para la próxima práctica</h3>
        ${P.length ? `<ul class="clean points">${P.map(p => `<li><button class="min" data-go="${p.t}">${fmt(p.t)}</button><span>${esc(p.txt)}</span></li>`).join('')}</ul>` : `<p class="msg p">No hay nada que corregir en lo que mide la app. Revisa tú la pasada de contenido.</p>`}
        <p class="note" style="margin-top:8px">Cada punto dice una sola cosa. Las medidas de la app son orientativas: si no coinciden con lo que ves en el vídeo, manda lo que ves tú.</p>
      </div>
      <div class="card">
        <h3>Hoja de autoevaluación · Fase ${f}</h3>
        <p class="note">${f === 0 || f === 5 ? 'Puntúa todos los indicadores.' : 'Puntúa solo los indicadores de tu fase.'} El borde verde es la puntuación que sugiere la app.</p>
        <div class="scroll"><table class="ind"><tbody>${indFase.map(x => `<tr class="${x.fase === f ? 'cur' : ''}"><td><b>${esc(x.n)}</b><br><span class="note">Meta: ${esc(x.meta)}</span><br><span class="${x.est || ''}">${esc(x.val)}</span></td><td><div class="lv">${[1, 2, 3, 4].map(n => `<button data-ind="${x.id}" data-v="${n}" aria-pressed="${s.hoja['i_' + x.id] === n}" class="${x.sug === n ? 'sug' : ''}">${n}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div>
        ${f !== 0 && f !== 5 ? `<details style="margin-top:10px"><summary>Otros indicadores</summary><div class="scroll"><table class="ind"><tbody>${IND.filter(x => x.fase !== f).map(x => `<tr><td>${esc(x.n)}<br><span class="${x.est || ''} note">${esc(x.val)}</span></td></tr>`).join('')}</tbody></table></div></details>` : ''}
        <div class="stack" style="margin-top:12px">
          <div><label for="r-bien">Lo que he hecho bien esta semana</label><textarea id="r-bien">${esc(s.hoja.bien || '')}</textarea></div>
          <div><label for="r-cuesta">La regla que más me ha costado cumplir</label><input id="r-cuesta" value="${esc(s.hoja.cuesta || '')}"></div>
          <label class="check"><input type="checkbox" id="r-extra" ${s.hoja.extra ? 'checked' : ''}><span>He hecho el ejercicio extra de mi fase esta semana</span></label>
          <div><label for="r-mej">Mi única mejora para el próximo ensayo</label><input id="r-mej" value="${esc(s.hoja.mejora || '')}" placeholder="${esc(P[0] ? P[0].txt.split('.')[0] : 'Una sola cosa')}"></div>
        </div>
      </div>
      ${s.modo !== 'corta' && s.modo !== 'apertura' && s.modo !== 'preguntas' && s.opcion !== 'B' ? `<details class="card" ${s.modo === 'completa' ? 'open' : ''}><summary><h3 style="display:inline">Rúbrica de la defensa</h3></summary>
        <p class="note">Puntúa de 1 a 4. Nota = suma de (nivel ÷ 4 × peso), sobre 10.</p>
        <div class="scroll"><table class="ind"><tbody>${D.RUBRICA.map((r, i) => `<tr><td><b>${esc(r.n)}</b> <span class="note">· peso ${String(r.p).replace('.', ',')}</span><br><span class="note">4: ${esc(r.d[0])} · 1: ${esc(r.d[3])}</span></td><td><div class="lv">${[1, 2, 3, 4].map(n => `<button data-rub="${i}" data-v="${n}" aria-pressed="${s.rub[i] === n}" title="${esc(r.d[4 - n])}">${n}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div>
        <p class="sum">Nota: <span id="r-nota10">${notaRub(s)}</span> / 10</p></details>` : ''}
      <div class="card">
        <h3>Enviar a tus preparadoras</h3>
        <p class="note">Sube el vídeo y el informe a Classroom antes del domingo a las 22:00.</p>
        <div class="row" style="margin-top:10px"><button class="pri" id="r-dl">Descargar el vídeo</button><button id="r-share" hidden>Compartir</button><button id="r-copy">Copiar informe</button></div>
        <textarea id="r-txt" hidden style="margin-top:10px;min-height:200px"></textarea>
        <div class="row" style="margin-top:12px"><button class="sm ghost" id="r-del">Borrar esta práctica</button></div>
      </div>
      ${(s.raw && s.raw.textos && s.raw.textos.length) ? `<details class="card"><summary><h3 style="display:inline">Transcripción</h3> <span class="note">· ${M.palabras} palabras${M.ppm ? ' · ' + M.ppm + ' palabras/min' : ''}</span></summary><div class="transcript" style="margin-top:10px">${s.raw.textos.map(t => `<p><button class="min" data-go="${t.t}">${fmt(t.t)}</button> ${marcarMul(t.x)}</p>`).join('')}</div><p class="note">El reconocimiento de voz no capta todos los «eh». Tómalo como orientación.</p></details>` : ''}
    </div>
  </div>
  ${subirHTML()}`;
  // vídeo
  const vid = $('#r-vid');
  if (vidURL) { URL.revokeObjectURL(vidURL); vidURL = null; }
  let blob = null;
  if (s.video) { try { blob = await idb.get(s.id); } catch (e) {} }
  if (!blob && blobTemp && revId === s.id) blob = blobTemp;
  if (blob) { vidURL = URL.createObjectURL(blob); vid.src = vidURL; }
  else { $('#r-pl').hidden = true; const n = $('#r-novid'); n.hidden = false; n.innerHTML = 'El vídeo de esta práctica ya no está guardado en este navegador (se guardan los ' + MAX_VIDEOS + ' últimos). Puedes subirlo para revisarlo: <input type="file" accept="video/*" id="r-reup" style="margin-top:6px">'; $('#r-reup').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await idb.put(s.id, f); s.video = true; s.mime = f.type; guardarSes(); vRevision(); } catch (er) { toast('No se ha podido guardar.'); } }; }
  vid.muted = pasada === 1;
  pintarTL(s, M);
  vid.ontimeupdate = () => { const ph = $('#r-tl .ph'); if (ph) ph.style.left = (vid.currentTime / Math.max(1, s.dur) * 100) + '%'; };
  const seek = t => { if (vid.src) { vid.currentTime = Math.max(0, t - 1); vid.play().catch(() => {}); $('#r-pl').scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
  $('#r-tl').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * s.dur + 1); };
  $$('[data-go]').forEach(b => b.onclick = () => seek(+b.dataset.go));
  $('#r-sel').onchange = e => { revId = e.target.value; vRevision(); };
  $$('[data-pa]').forEach(b => b.onclick = () => { pasada = +b.dataset.pa; const t = vid.currentTime; vRevision().then(() => { const v2 = $('#r-vid'); if (v2) v2.currentTime = t; }); });
  $$('[data-tap]').forEach(b => b.onclick = () => { s.taps.push({ t: +vid.currentTime.toFixed(1), k: b.dataset.tap }); guardarSes(); b.querySelector('b').textContent = s.taps.filter(x => x.k === b.dataset.tap).length; pintarTL(s, compilar(s)); });
  $('#r-addn').onclick = () => { const x = $('#r-nota').value.trim(); if (!x) return; s.notas.push({ t: +vid.currentTime.toFixed(1), x }); guardarSes(); const t = vid.currentTime; vRevision().then(() => { $('#r-vid').currentTime = t; }); };
  $$('[data-delm]').forEach(b => b.onclick = () => { const [tipo, t, k] = b.dataset.delm.split(':'); if (tipo === 'n') s.notas = s.notas.filter(x => String(x.t) !== t); else { const i = s.taps.findIndex(x => String(x.t) === t && x.k === k); if (i >= 0) s.taps.splice(i, 1); } guardarSes(); vRevision(); });
  $$('[data-cb]').forEach(b => b.onclick = () => { const i = +b.dataset.cb, t = +vid.currentTime.toFixed(1); const c = s.cambios.slice(); while (c.length <= i) c.push(s.dur); c[i] = t; for (let j = 1; j < c.length; j++) if (c[j] < c[j - 1]) c[j] = c[j - 1]; s.cambios = c; guardarSes(); vRevision().then(() => { $('#r-vid').currentTime = t; }); });
  $$('[data-ind]').forEach(b => b.onclick = () => { s.hoja['i_' + b.dataset.ind] = +b.dataset.v; guardarSes(); $$(`[data-ind="${b.dataset.ind}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $$('[data-rub]').forEach(b => b.onclick = () => { s.rub[b.dataset.rub] = +b.dataset.v; guardarSes(); $$(`[data-rub="${b.dataset.rub}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#r-nota10').textContent = notaRub(s); });
  $('#r-bien').oninput = e => { s.hoja.bien = e.target.value; guardarSes(); };
  $('#r-cuesta').oninput = e => { s.hoja.cuesta = e.target.value; guardarSes(); };
  $('#r-mej').oninput = e => { s.hoja.mejora = e.target.value; guardarSes(); };
  $('#r-extra').onchange = e => { s.hoja.extra = e.target.checked; guardarSes(); };
  const nombreArchivo = () => { const d = new Date(s.fecha); const ext = /mp4/.test(s.mime || (blob && blob.type) || '') ? 'mp4' : (/quicktime/.test(blob && blob.type || '') ? 'mov' : 'webm'); return `MABEKA_${(cfg.nombre || 'practica').split(' ')[0]}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}_${s.modo}.${ext}`; };
  $('#r-dl').disabled = !blob;
  $('#r-dl').onclick = () => { if (!blob) return; const a = document.createElement('a'); a.href = vidURL; a.download = nombreArchivo(); document.body.appendChild(a); a.click(); a.remove(); toast('Descargando el vídeo…'); };
  if (blob && navigator.canShare) { try { const file = new File([blob], nombreArchivo(), { type: blob.type || 'video/webm' }); if (navigator.canShare({ files: [file] })) { const b = $('#r-share'); b.hidden = false; b.onclick = () => navigator.share({ files: [file], title: 'Mi práctica de defensa' }).catch(() => {}); } } catch (e) {} }
  $('#r-copy').onclick = async () => { const t = informe(s, M, IND, P); try { await navigator.clipboard.writeText(t); toast('Informe copiado. Pégalo en Classroom.'); } catch (e) { const a = $('#r-txt'); a.hidden = false; a.value = t; a.select(); toast('Selecciona el texto y cópialo.'); } };
  let armado = false; $('#r-del').onclick = async () => { if (!armado) { armado = true; $('#r-del').textContent = '¿Seguro? Pulsa otra vez'; setTimeout(() => { armado = false; const b = $('#r-del'); if (b) b.textContent = 'Borrar esta práctica'; }, 4000); return; } try { await idb.del(s.id); } catch (e) {} sesiones = sesiones.filter(x => x.id !== s.id); guardarSes(); revId = null; vRevision(); };
  enlazarSubir();
}
const tapNombre = k => { for (const p of D.PASADAS) for (const [kk, t] of p.taps) if (kk === k) return t; return k; };
const marcarMul = x => { let h = esc(x); for (const m of D.MULETILLAS.slice().sort((a, b) => b.length - a.length)) h = h.replace(new RegExp('(^|[^\\p{L}])(' + m.replace(/ /g, '\\s') + ')(?=[^\\p{L}]|$)', 'giu'), '$1<mark>$2</mark>'); return h; };
function notaRub(s) { let n = 0, c = 0; D.RUBRICA.forEach((r, i) => { if (s.rub[i]) { n += s.rub[i] / 4 * r.p; c++; } }); return c ? (Math.round(n * 100) / 100).toString().replace('.', ',') : '—'; }
const notaRubNum = s => { let n = 0, c = 0; D.RUBRICA.forEach((r, i) => { if (s.rub[i]) { n += s.rub[i] / 4 * r.p; c++; } }); return c === D.RUBRICA.length ? n : null; };
function pintarTL(s, M) {
  const tl = $('#r-tl'); if (!tl) return; const T = Math.max(1, s.dur); const x = t => Math.min(100, Math.max(0, t / T * 100)) + '%';
  const segs = M.blq.filter(b => b.a != null).map((b, i) => `<div class="seg" style="left:${x(b.a)};width:${(((b.b ?? s.dur) - b.a) / T * 100)}%"><span>${i + 1}</span></div>`).join('');
  const mk = [...M.lecturas.map(l => ['papel', l.a, 'Lectura ' + l.d.toFixed(0) + ' s']), ...M.toques.map(t => ['toque', t, 'Toque']), ...M.mul.map(m => ['mul', m.t, '«' + m.m + '»']), ...(M.pausaCambios ? M.pausaCambios.sin.map(t => ['sinpausa', t, 'Cambio sin pausa']) : []), ...M.desp.map(t => ['camina', t, 'Desplazamiento']), ...M.fuera.map(f => ['fuera', f.a, 'No se ve la cara']), ...s.notas.map(n => ['nota', n.t, n.x]), ...s.taps.map(t => ['tap', t.t, tapNombre(t.k)])];
  tl.innerHTML = segs + mk.map(([k, t, ti]) => `<i class="mk ${k}" style="left:${x(t)}" title="${fmt(t)} · ${esc(ti)}"></i>`).join('') + '<div class="ph" style="left:0"></div>';
}
function informe(s, M, IND, P) {
  const F = FASE(s.fase), d = new Date(s.fecha);
  const L = ['DEFENSA MABEKA · INFORME DE PRÁCTICA', 'Nombre: ' + (cfg.nombre || '—'), 'Fecha: ' + d.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }), 'Práctica: ' + s.titulo, 'Fase ' + s.fase + ' · ' + F.t + ' · Opción ' + (s.opcion || cfg.opcion), 'Duración: ' + fmt(M.dur) + ' de ' + fmt(M.plan) + ' previstos', '', 'INDICADORES (lo que mide la app · mi puntuación)'];
  IND.filter(x => s.fase === 0 || s.fase === 5 || x.fase === s.fase || s.hoja['i_' + x.id]).forEach(x => L.push('- ' + x.n + ' (meta: ' + x.meta + '): ' + x.val + ' · mi puntuación: ' + (s.hoja['i_' + x.id] || '—')));
  L.push('', 'TIEMPOS POR APARTADO'); M.blq.forEach(b => L.push('- ' + b.n + ': ' + (b.b == null ? 'no llegué' : fmt(b.b - b.a)) + ' de ' + fmt(b.p)));
  if (P.length) { L.push('', 'MIS 3 PUNTOS'); P.forEach(p => L.push('- Minuto ' + fmt(p.t) + ' · ' + p.txt)); }
  const notas = s.notas.slice().sort((a, b) => a.t - b.t); if (notas.length) { L.push('', 'MIS NOTAS'); notas.forEach(n => L.push('- Minuto ' + fmt(n.t) + ' · ' + n.x)); }
  L.push('', 'Lo que he hecho bien: ' + (s.hoja.bien || '—'), 'La regla que más me ha costado: ' + (s.hoja.cuesta || '—'), 'Ejercicio extra de mi fase: ' + (s.hoja.extra ? 'Sí' : 'No'), 'Mi única mejora para el próximo ensayo: ' + (s.hoja.mejora || '—'));
  if (notaRub(s) !== '—') L.push('Rúbrica de la defensa: ' + notaRub(s) + ' / 10');
  L.push('', 'Las medidas automáticas de la app son orientativas.');
  return L.join('\n');
}

/* ---------- subir y analizar un vídeo grabado con el móvil ---------- */
function subirHTML() {
  return `<details class="card" style="margin-top:18px"><summary><h3 style="display:inline">Analizar un vídeo grabado con el móvil</h3></summary>
  <p class="note">Si te has grabado con la cámara del móvil, súbelo aquí. La app mide la mirada, la postura, las manos y las pausas, y podrás revisarlo con las tres pasadas. Los cambios de apartado se marcan después, con «Empieza aquí».</p>
  <div class="grid g2" style="margin-top:10px"><div><label for="u-modo">¿Qué practicaste?</label><select id="u-modo">${MODOS.filter(m => m[0] !== 'preguntas').map(([id, t]) => `<option value="${id}">${t}</option>`).join('')}</select></div>
  <div><label for="u-file">Vídeo</label><input type="file" id="u-file" accept="video/*"></div></div>
  <label class="check" style="margin-top:6px"><input type="checkbox" id="u-rapido"><span>Analizar al doble de velocidad (más rápido, algo menos preciso)</span></label>
  <div id="u-prog" class="note"></div></details>`;
}
function enlazarSubir() {
  const f = $('#u-file'); if (!f) return;
  f.onchange = async e => { const file = e.target.files[0]; if (!file) return; f.disabled = true; try { await analizarArchivo(file, $('#u-modo').value, $('#u-rapido').checked); } finally { f.disabled = false; } };
}
async function analizarArchivo(file, modo, rapido) {
  const prog = $('#u-prog'); const P = t => { if (prog) prog.innerHTML = t; };
  P('Cargando el analizador…');
  const ok = await cargarModelos(t => t && P(esc(t)));
  const v = document.createElement('video'); v.playsInline = true; v.muted = false; v.preload = 'auto'; v.src = URL.createObjectURL(file);
  v.style.cssText = 'width:100%;max-width:420px;border-radius:12px;margin-top:8px'; prog.after(v);
  await new Promise((r, j) => { v.onloadedmetadata = r; v.onerror = () => j(new Error('formato')); }).catch(() => null);
  if (!v.duration || !isFinite(v.duration)) { P('No se puede leer este vídeo en el navegador. Prueba con otro formato (MP4).'); v.remove(); return; }
  const dur = v.duration;
  let ctx = null, aa = null;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); aa = new AnalizadorAudio(ctx, ctx.createMediaElementSource(v)); } catch (e) { aa = null; }
  const av = new AnalizadorVideo();
  if (ok) {
    P('Calibrando la mirada con los primeros segundos…');
    v.muted = true; await v.play().catch(() => {}); await av.calibrar(v, Math.min(2.5, dur / 4)); v.pause(); v.currentTime = 0; await new Promise(r => setTimeout(r, 300));
  }
  v.muted = false; // el audio va solo al analizador (no se oye), pero no puede estar silenciado
  v.playbackRate = rapido ? 2 : 1;
  const reloj = () => v.currentTime;
  if (ok) av.iniciar(v, reloj, rapido ? 12 : 8);
  if (aa) aa.iniciar(reloj);
  await v.play().catch(() => {});
  await new Promise(r => { const t = setInterval(() => { P(`Analizando… ${fmt(v.currentTime)} de ${fmt(dur)}. No cierres esta pantalla.`); if (v.ended || v.currentTime >= dur - 0.05) { clearInterval(t); r(); } }, 500); });
  const vr = ok ? av.detener(dur) : null; const ar = aa ? aa.detener() : null; if (ctx) ctx.close().catch(() => {});
  v.remove();
  const m = construirModo(modo);
  const ses = { id: Date.now().toString(36), fecha: new Date().toISOString(), modo, titulo: m.titulo + ' (vídeo subido)', fase: faseActual(), opcion: cfg.opcion, bloques: m.bloques.map(b => ({ n: b.n, p: b.p })), cambios: [0], dur: +dur.toFixed(2), raw: { v: vr, a: ar, textos: [] }, taps: [], notas: [], auto: {}, hoja: {}, rub: {}, video: false, mime: file.type };
  try { await idb.put(ses.id, file); ses.video = true; await podarVideos(ses.id); } catch (e) { toast('El vídeo es demasiado grande para guardarlo en el navegador; el análisis sí se guarda.'); }
  sesiones.push(ses); guardarSes(); revId = ses.id; P(''); toast('Análisis terminado'); vRevision();
}

/* =========================================================
   TRIBUNAL
   ========================================================= */
function vTribunal() {
  const q = preguntasDia(); const hechas = load('bat', {});
  const total = D.BATERIA.reduce((a, b) => a + b[2].length, 0), nh = Object.values(hechas).filter(Boolean).length;
  let filtro = load('batf', 'todas');
  const pinta = () => {
    $('#v-tribunal').innerHTML = `
    <h2>Preguntas del tribunal</h2>
    <p class="intro">Las preguntas son la ocasión de demostrar que entiendes lo que has escrito. Escucha entera la pregunta, haz una pausa y responde breve. ${esc(D.PAR)}</p>
    <div class="grid g2">
      <div class="card" style="border:3px solid var(--mag)">
        <span class="tag mag">Entrenamiento de hoy</span>
        <p class="note" style="margin-top:8px">Tres preguntas al azar de bloques distintos. Respóndelas en dos minutos cada una, con el Método P.A.R., y grábate.</p>
        <ol style="padding-inline-start:20px">${q.map(x => `<li class="qbig" style="font-size:19px">${esc(x[1])} <span class="tag soft">${x[0]}</span></li>`).join('')}</ol>
        <div class="row"><button class="pri" id="t-go">Responder grabándome (3 × 2 min)</button><button id="t-otras">Otras tres</button></div>
        <p class="note" style="margin-top:8px">Una vez por semana, pide a alguien que te las haga sin avisar, en el orden que quiera.</p>
      </div>
      <div class="card"><h3>Expresiones para cada momento</h3><p class="note">No hace falta que te las aprendas. Léelas en voz alta y quédate con las que te salgan naturales.</p>
        ${D.EXPRESIONES.map(([m, l]) => `<details><summary>${esc(m)}</summary><ul class="dots-l">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Diez preguntas sobre tu programación y cómo responderlas</h3>
      <p class="note">Tómalas como orientación: tu respuesta tiene que hablar de tu caso.</p>
      ${D.DIEZ.map(([p, t, c]) => `<details><summary>${esc(p)} <span class="tag soft">${esc(t)}</span></summary><p>${esc(c)}</p><button class="sm" data-una="${esc(p)}">Practicarla (2 min)</button></details>`).join('')}</div>
    <div class="card" style="margin-top:16px">
      <div class="row between"><h3>Batería de ${total} preguntas</h3><span class="tag lime">${nh} de ${total} contestadas</span></div>
      <p class="note">Marca cada una cuando la hayas contestado en voz alta y te hayas grabado.</p>
      <div class="row" style="margin:10px 0"><select id="t-f" style="max-width:340px"><option value="todas">Todos los bloques</option>${D.BATERIA.map(b => `<option value="${b[0]}" ${filtro === b[0] ? 'selected' : ''}>${b[0]} · ${esc(b[1])}</option>`).join('')}<option value="pend" ${filtro === 'pend' ? 'selected' : ''}>Solo las pendientes</option></select></div>
      ${D.BATERIA.filter(b => filtro === 'todas' || filtro === 'pend' || b[0] === filtro).map(b => { const qs = b[2].map((x, j) => [x, b[0] + j]).filter(([, k]) => filtro !== 'pend' || !hechas[k]); return qs.length ? `<h4 style="margin-top:14px">${b[0]} · ${esc(b[1])}</h4><ul class="clean qlist">${qs.map(([x, k]) => `<li><input type="checkbox" data-bat="${k}" ${hechas[k] ? 'checked' : ''} aria-label="Contestada"><span>${esc(x)}</span><button class="sm ghost" data-una="${esc(x)}" data-blq="${b[0]}">Practicar</button></li>`).join('')}</ul>` : ''; }).join('')}
    </div>`;
    $('#t-go').onclick = () => { modoSel = 'preguntas'; modoExtra = { qs: preguntasDia() }; ir('ensayo'); };
    $('#t-otras').onclick = () => { preguntasDia(true); vTribunal(); };
    $('#t-f').onchange = e => { filtro = e.target.value; save('batf', filtro); pinta(); };
    $$('[data-bat]').forEach(c => c.onchange = () => { const h = load('bat', {}); h[c.dataset.bat] = c.checked; save('bat', h); });
    $$('[data-una]').forEach(b => b.onclick = () => { modoSel = 'preguntas'; modoExtra = { qs: [[b.dataset.blq || '·', b.dataset.una]] }; ir('ensayo'); });
  };
  pinta();
}

/* =========================================================
   ENTRENA (ejercicios extra)
   ========================================================= */
let exTimer = null;
function pararEx() { clearInterval(exTimer); clearTimeout(exTimer); exTimer = null; }
const EJ = {
  minuto: ['Explícalo en 1 minuto', 1, () => `<p>Explica en voz alta un tema de tu día a día con apertura, 3 partes y cierre.</p><div class="wcard" id="x-tema">${esc(pick(D.TEMAS_MINUTO))}</div><div class="big" id="x-t">0:00</div><div class="row"><button class="pri" id="x-go">Empezar</button><button id="x-otro">Otro tema</button></div><p class="note" id="x-res">Meta: terminas entre 50 y 70 segundos y se oyen las 3 partes.</p>`,
    () => { let t0 = null; $('#x-otro').onclick = () => { $('#x-tema').textContent = pick(D.TEMAS_MINUTO); }; $('#x-go').onclick = e => { if (!t0) { t0 = performance.now(); e.target.textContent = 'Parar'; exTimer = setInterval(() => $('#x-t').textContent = fmt((performance.now() - t0) / 1000), 200); } else { pararEx(); const s = (performance.now() - t0) / 1000; t0 = null; e.target.textContent = 'Empezar'; $('#x-res').innerHTML = s >= 50 && s <= 70 ? `<span class="ok">${Math.round(s)} s: ¡meta cumplida!</span>` : `<span class="ko">${Math.round(s)} s.</span> La meta es entre 50 y 70 segundos.`; } }; }],
  tarjeta: ['La tarjeta de 5 palabras', 1, () => `<p>Resume la tarea de la semana en 5 palabras clave. Expón mirando solo la tarjeta.</p><div class="grid g3" style="gap:6px">${cfg.cinco.map((w, i) => `<input data-c5="${i}" value="${esc(w)}" placeholder="Palabra ${i + 1}">`).join('')}</div><div class="wcard" id="x-card" style="margin-top:10px">${cfg.cinco.filter(Boolean).map(esc).join(' · ') || 'Tu tarjeta'}</div><p class="note">Meta: no te quedas en blanco más de 5 segundos.</p>`,
    () => $$('[data-c5]').forEach(i => i.oninput = () => { cfg.cinco[+i.dataset.c5] = i.value; guardarCfg(); $('#x-card').textContent = cfg.cinco.filter(Boolean).join(' · ') || 'Tu tarjeta'; })],
  respira: ['Respiración antes de hablar', 2, () => `<p>De pie: inspira por la nariz contando 4, aguanta contando 2 y suelta el aire por la boca contando 6. Cinco veces. Pon una mano en la tripa: es la tripa la que se mueve, no los hombros.</p><div class="breath" id="x-b">Listo</div><div class="row" style="justify-content:center"><button class="pri" id="x-go">Empezar</button></div>`,
    () => { $('#x-go').onclick = () => { pararEx(); const b = $('#x-b'); let c = 0; const ciclo = () => { if (!document.body.contains(b)) return; if (c++ >= 5) { b.style.transitionDuration = '1s'; b.style.transform = 'scale(.55)'; b.textContent = '¡Hecho!'; return; } b.style.transitionDuration = '4s'; b.style.transform = 'scale(1)'; b.textContent = 'Inspira 4 · ' + c + '/5'; exTimer = setTimeout(() => { b.textContent = 'Aguanta 2'; exTimer = setTimeout(() => { b.style.transitionDuration = '6s'; b.style.transform = 'scale(.55)'; b.textContent = 'Suelta 6'; exTimer = setTimeout(ciclo, 6000); }, 2000); }, 4000); }; ciclo(); }; }],
  marcas: ['Lectura con marcas', 2, () => `<p>Copia una página de tu tema. Marca con / donde harás una pausa corta y con // donde harás una pausa de 2 segundos. Léela en voz alta y grábala solo en audio.</p><textarea id="x-txt" placeholder="Pega aquí el texto y añade / y //">${esc(load('marcas', ''))}</textarea><div class="marcas" id="x-m" style="margin-top:10px"></div><p class="note">Meta: respetas todas las marcas.</p>`,
    () => { const r = () => { const t = $('#x-txt').value; save('marcas', t); $('#x-m').innerHTML = esc(t).replace(/\/\//g, '<span class="p2">‖ pausa 2 s</span>').replace(/\//g, '<span class="p1">/</span>').replace(/\n/g, '<br>'); }; $('#x-txt').oninput = r; r(); }],
  trabalenguas: ['Trabalenguas con lápiz', 2, () => `<p>Di el trabalenguas durante 1 minuto con un lápiz sujeto entre los dientes. Después dilo sin el lápiz. Así entrenas la vocalización.</p><div class="wcard" id="x-tl">${esc(pick(D.TRABALENGUAS))}</div><div class="big" id="x-t">1:00</div><div class="row"><button class="pri" id="x-go">Empezar 1 minuto</button><button id="x-otro">Otro</button></div>`,
    () => { $('#x-otro').onclick = () => { $('#x-tl').textContent = pick(D.TRABALENGUAS); }; $('#x-go').onclick = () => cuentaAtras(60, '#x-t'); }],
  posits: ['Los tres pósits', 3, () => `<p>Pega 3 pósits en la pared a la altura de tus ojos: izquierda, centro y derecha. Expón la tarea de la semana y cambia de pósit en cada frase. Aquí tienes el ritmo: unos 3 segundos en cada uno.</p><div class="posits"><i>IZQ.</i><i>CENTRO</i><i>DCHA.</i></div><div class="row"><button class="pri" id="x-go">Empezar el ritmo</button></div>`,
    () => { $('#x-go').onclick = e => { if (exTimer) { pararEx(); $$('.posits i').forEach(p => p.classList.remove('on')); e.target.textContent = 'Empezar el ritmo'; return; } e.target.textContent = 'Parar'; let i = 0; const P = $$('.posits i'); const go = () => { P.forEach((p, j) => p.classList.toggle('on', j === i % 3)); i++; }; go(); exTimer = setInterval(go, 3000); }; }],
  publico: ['El público que cuenta', 3, () => `<p>Expón 3 minutos ante una persona de confianza. Ella cuenta las veces que la miras: puede usar este contador.</p><div class="big" id="x-t">3:00</div><div class="row"><button class="pri" id="x-go">Empezar 3 minutos</button><button class="lime" id="x-mas" style="min-height:64px;flex:1">+1 me mira <b id="x-n">0</b></button></div><p class="note" id="x-res">Meta: 10 o más.</p>`,
    () => { let n = 0; $('#x-mas').onclick = () => { n++; $('#x-n').textContent = n; }; $('#x-go').onclick = () => { n = 0; $('#x-n').textContent = 0; cuentaAtras(180, '#x-t', () => { $('#x-res').innerHTML = n >= 10 ? `<span class="ok">${n} miradas: ¡meta cumplida!</span>` : `<span class="ko">${n} miradas.</span> La meta es 10 o más.`; }); }; }],
  sinsonido: ['El vídeo sin sonido', 4, () => `<p>Mira tu grabación de la semana con el volumen quitado. Cuenta las veces que te tocas el pelo, la ropa o el bolígrafo. Así ves solo tu cuerpo, sin pensar en lo que dices.</p><button class="pri" id="x-go">Abrir mi último vídeo en la pasada 1</button>`,
    () => { $('#x-go').onclick = () => { pasadaInicial = 1; revId = null; ir('revision'); }; }],
  ancla: ['El ancla de 30 segundos', 4, () => `<p>Antes de empezar a hablar, quédate 30 segundos de pie en la posición inicial (pies a la altura de los hombros y manos juntas a la cintura) mientras haces la respiración 4-2-6. Hazlo también antes de cada simulacro.</p><div class="big" id="x-t">0:30</div><button class="pri" id="x-go">Empezar</button>`,
    () => { $('#x-go').onclick = () => cuentaAtras(30, '#x-t'); }],
  sorpresa: ['El tema sorpresa', 5, () => `<p>Escribe 10 temas (no hace falta que sean de educación). Saca uno y habla 1 minuto cumpliendo las reglas de todas las fases.</p><textarea id="x-temas" style="min-height:120px">${esc(cfg.temas)}</textarea><div class="wcard" id="x-tema" style="margin-top:10px">Saca un tema</div><div class="big" id="x-t">1:00</div><div class="row"><button class="pri" id="x-go">Sacar tema y empezar</button></div><p class="note">Meta: apertura, una frase de enlace y cierre.</p>`,
    () => { $('#x-temas').oninput = e => { cfg.temas = e.target.value; guardarCfg(); }; $('#x-go').onclick = () => { const L = cfg.temas.split('\n').map(x => x.trim()).filter(Boolean); if (!L.length) return; $('#x-tema').textContent = pick(L); cuentaAtras(60, '#x-t'); }; }],
  publico2: ['Público nuevo', 5, () => `<p>Expón ante 2 o 3 personas que no conozcas mucho (compañeras del grupo, familiares de otras personas). Así te acostumbras a un tribunal de desconocidos.</p>`, () => {}],
  rutina: ['Tu rutina del día del examen', 5, () => `<p>Escribe lo que harás los 10 minutos antes de entrar y repítelo igual antes de cada simulacro.</p><textarea id="x-rut" style="min-height:120px">${esc(cfg.rutina)}</textarea>`,
    () => { $('#x-rut').oninput = e => { cfg.rutina = e.target.value; guardarCfg(); }; }]
};
function cuentaAtras(seg, sel, fin) { pararEx(); const t0 = performance.now(); const el = $(sel); exTimer = setInterval(() => { const r = seg - (performance.now() - t0) / 1000; if (!document.body.contains(el)) return pararEx(); el.textContent = fmt(Math.max(0, r)); if (r <= 0) { pararEx(); el.textContent = '¡Tiempo!'; try { navigator.vibrate && navigator.vibrate(300); } catch (e) {} fin && fin(); } }, 200); }
function vEntrena() {
  pararEx();
  const f = faseActual();
  const orden = Object.keys(EJ).sort((a, b) => (EJ[a][1] === f ? -1 : 0) - (EJ[b][1] === f ? -1 : 0) || EJ[a][1] - EJ[b][1]);
  const dia = load('dia', {});
  $('#v-entrena').innerHTML = `
  <h2>Entrena</h2>
  <p class="intro">Ejercicios extra de 10 minutos, una vez a la semana. No son parte de la defensa, pero entrenan la voz, la mirada o los nervios. Los de tu fase van primero.</p>
  <div class="grid g3">${orden.map(k => `<div class="card ex"><div class="row between"><h3>${esc(EJ[k][0])}</h3><span class="tag ${EJ[k][1] === f ? 'mag' : 'soft'}">${EJ[k][1] === f ? 'Tu fase' : 'Fase ' + EJ[k][1]}</span></div><div id="ex-${k}"><button class="sm" data-ex="${k}">Abrir</button></div></div>`).join('')}</div>
  <div class="grid g2" style="margin-top:18px">
    <div class="card"><h3>Mitos de la defensa</h3><p class="note">Cuando escuches un mito nuevo, pregúntate: ¿lo dice mi convocatoria?, ¿lo dicen los criterios publicados?, ¿me ayuda a defender mejor mi caso?</p>${D.MITOS.map(([m, r, q]) => `<div class="myth"><b>${esc(m)}</b><span>${esc(r)}</span><span class="note">Qué hacer: ${esc(q)}</span></div>`).join('')}</div>
    <div class="stack">
      <div class="card"><h3>El día de la defensa</h3>${D.DIA_EXAMEN.map(([t, l], i) => `<details><summary>${esc(t)}</summary><ul class="clean">${l.map((x, j) => `<li><label class="check"><input type="checkbox" data-dia="${i}-${j}" ${dia[i + '-' + j] ? 'checked' : ''}><span>${esc(x)}</span></label></li>`).join('')}</ul></details>`).join('')}<button class="sm ghost" id="x-diareset" style="margin-top:10px">Desmarcar todo</button></div>
      <div class="card"><h3>Material: cinco preguntas antes de meterlo en la mochila</h3><ul class="dots-l">${D.MATERIAL.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">Material de apoyo no es chuleta: que muestre lo que hacen los alumnos, no lo que tú tienes que contar. Ensaya siempre con el material en la mano y graba al menos un ensayo así.</p></div>
    </div>
  </div>`;
  $('#v-entrena').onclick = e => { const b = e.target.closest('[data-ex]'); if (!b) return; pararEx(); const k = b.dataset.ex; $$('#v-entrena [id^=ex-]').forEach(c => { if (c.id !== 'ex-' + k && !c.querySelector('[data-ex]')) c.innerHTML = `<button class="sm" data-ex="${c.id.slice(3)}">Abrir</button>`; }); $('#ex-' + k).innerHTML = EJ[k][2](); EJ[k][3](); };
  $$('[data-dia]').forEach(c => c.onchange = () => { const d = load('dia', {}); d[c.dataset.dia] = c.checked; save('dia', d); });
  $('#x-diareset').onclick = () => { save('dia', {}); vEntrena(); };
}

/* =========================================================
   PROGRESO
   ========================================================= */
function vProgreso() {
  const el = $('#v-progreso');
  if (!sesiones.length) { el.innerHTML = `<h2>Mi progreso</h2><div class="empty" style="margin-top:16px">Cada práctica que grabes queda en tu registro. En junio, mira atrás: verás todo lo que has avanzado.<br><br><a href="#ensayo"><button class="pri">Grabar la primera</button></a></div>`; return; }
  const filas = sesiones.map(s => { const M = compilar(s); return { s, M, I: Object.fromEntries(indicadores(s, M).map(x => [x.id, x])) }; });
  const serie = (fn, meta, menor) => { const vals = filas.map(fn).filter(x => x != null).slice(-20); if (!vals.length) return '<p class="note">Sin datos todavía.</p>'; const mx = Math.max(...vals, meta || 0, 1); return `<div class="spark">${vals.map(v => `<i class="${meta != null && (menor ? v <= meta : v >= meta) ? 'good' : ''}" style="height:${Math.max(4, v / mx * 100)}%" title="${fmtMin(v)}"></i>`).join('')}</div><p class="note">Última: <b>${fmtMin(vals[vals.length - 1])}</b>${meta != null ? ' · meta ' + (menor ? '≤ ' : '≥ ') + meta : ''}</p>`; };
  const prim = filas[0], ult = filas[filas.length - 1];
  const REG = [['apcie', 'Apertura y cierre sin papel'], ['enlace', 'Frases de enlace en cada cambio de apartado'], ['pausa', 'Pausa en cada cambio de apartado'], ['mul', 'Muletillas en 3 minutos'], ['mira', 'Veces que miras al tribunal en 3 minutos'], ['lect', 'Tiempo máximo leyendo seguido'], ['pos', 'Posición inicial al empezar y al terminar'], ['dedos', 'Enumeraciones marcadas con los dedos'], ['toque', 'Gestos de tocarte el pelo, la ropa o el bolígrafo'], ['tiempo', 'Terminas dentro del tiempo']];
  el.innerHTML = `
  <h2>Mi progreso</h2>
  <p class="intro">${sesiones.length} prácticas grabadas. Al final de cada fase, mira tu primer vídeo y el último, uno después del otro.</p>
  <div class="grid g3">
    <div class="card"><h3>Miradas al tribunal (en 3 min)</h3>${serie(x => x.M.miradas3, 10)}</div>
    <div class="card"><h3>Muletillas (en 3 min)</h3>${serie(x => x.M.mul3, 5, true)}</div>
    <div class="card"><h3>Lectura seguida más larga (s)</h3>${serie(x => x.M.lecturaMax, 5, true)}</div>
    <div class="card"><h3>Toques de pelo o cara (en 3 min)</h3>${serie(x => x.M.toques3, 0, true)}</div>
    <div class="card"><h3>Desvío del tiempo (min)</h3>${serie(x => Math.abs(x.M.dur - x.M.plan) / 60, 1, true)}</div>
    <div class="card"><h3>Nota de la rúbrica</h3>${serie(x => notaRubNum(x.s), 7)}<p class="note">Busca superar el 7 en tres ensayos seguidos.</p></div>
  </div>
  <div class="card" style="margin-top:16px"><h3>Mi registro de avance</h3>
    <div class="scroll"><table class="stack-t"><thead><tr><th>Indicador</th><th>Primera práctica · ${new Date(prim.s.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</th><th>Última · ${new Date(ult.s.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</th></tr></thead><tbody>
    ${REG.map(([id, n]) => `<tr><td><b>${n}</b></td><td class="${prim.I[id].est || ''}">${esc(prim.I[id].val)}</td><td class="${ult.I[id].est || ''}">${esc(ult.I[id].val)}</td></tr>`).join('')}
    </tbody></table></div></div>
  <div class="card" style="margin-top:16px"><h3>Todas mis prácticas</h3>
    <div class="scroll"><table class="stack-t"><thead><tr><th>Fecha</th><th>Práctica</th><th class="num">Duración</th><th class="num">Miradas/3 min</th><th class="num">Muletillas/3 min</th><th class="num">Lectura máx.</th><th></th></tr></thead><tbody>
    ${filas.slice().reverse().map(({ s, M }) => `<tr><td>${new Date(s.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</td><td>${esc(s.titulo)}<br><span class="note">Fase ${s.fase}${s.video ? ' · vídeo guardado' : ''}</span></td><td class="num">${fmt(M.dur)}</td><td class="num">${M.miradas3 == null ? '—' : fmtMin(M.miradas3)}</td><td class="num">${M.mul3 == null ? '—' : fmtMin(M.mul3)}</td><td class="num">${M.lecturaMax == null ? '—' : M.lecturaMax.toFixed(1) + ' s'}</td><td><button class="sm" data-ver="${s.id}">Revisar</button></td></tr>`).join('')}
    </tbody></table></div>
    <p class="note">Se guardan en este navegador los vídeos de las ${MAX_VIDEOS} últimas prácticas. Descarga los que quieras conservar.</p></div>`;
  $$('[data-ver]').forEach(b => b.onclick = () => { revId = b.dataset.ver; ir('revision'); });
}

/* ---------- arranque ---------- */
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
