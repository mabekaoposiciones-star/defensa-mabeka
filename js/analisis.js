// Análisis orientativo del vídeo y de la voz: mirada a la cámara, lectura del papel, toques en la cara o el pelo,
// posición inicial, desplazamientos, pausas, muletillas y frases de enlace.
import { MULETILLAS, ENLACES } from './data.js';

const FACE_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const POSE_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

let vision = null, face = null, pose = null, cargando = null;

export async function cargarModelos(onStatus = () => {}) {
  if (face && pose) return true;
  if (cargando) return cargando;
  cargando = (async () => {
    try {
      onStatus('Cargando el analizador de vídeo…');
      vision = await import('../vendor/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks(new URL('../vendor/wasm', import.meta.url).href);
      const mk = async (Cls, url, extra) => {
        for (const delegate of ['GPU', 'CPU']) {
          try { return await Cls.createFromOptions(files, { baseOptions: { modelAssetPath: url, delegate }, runningMode: 'VIDEO', ...extra }); }
          catch (e) { if (delegate === 'CPU') throw e; }
        }
      };
      face = await mk(vision.FaceLandmarker, FACE_URL, { numFaces: 1, outputFaceBlendshapes: true });
      onStatus('Cargando el analizador de postura…');
      pose = await mk(vision.PoseLandmarker, POSE_URL, { numPoses: 1 });
      onStatus('');
      return true;
    } catch (e) {
      console.warn('Análisis no disponible', e);
      onStatus('');
      face = pose = null; cargando = null;
      return false;
    }
  })();
  return cargando;
}

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function medidasCara(r) {
  const lm = r && r.faceLandmarks && r.faceLandmarks[0];
  if (!lm) return null;
  const eL = lm[33], eR = lm[263], nose = lm[1], chin = lm[152];
  const mid = { x: (eL.x + eR.x) / 2, y: (eL.y + eR.y) / 2 };
  const ed = d2(eL, eR) || 1e-3, fh = (chin.y - mid.y) || 1e-3;
  let down = 0;
  const bs = r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
  if (bs) { const g = n => (bs.find(c => c.categoryName === n) || {}).score || 0; down = (g('eyeLookDownLeft') + g('eyeLookDownRight')) / 2; }
  return { nx: (nose.x - mid.x) / ed, ny: (nose.y - mid.y) / fh, down };
}

function medidasPose(r) {
  const lm = r && r.landmarks && r.landmarks[0];
  if (!lm) return null;
  const v = i => (lm[i].visibility == null ? 1 : lm[i].visibility) > 0.5;
  if (!v(11) || !v(12)) return null;
  const sw = d2(lm[11], lm[12]) || 1e-3;
  const head = [lm[0], lm[7], lm[8]];
  let toca = false;
  for (const [w, ix] of [[15, 19], [16, 20]]) {
    if (!v(w)) continue;
    for (const p of [lm[w], lm[ix]]) for (const h of head) if (d2(p, h) < 0.42 * sw) toca = true;
  }
  const shY = (lm[11].y + lm[12].y) / 2, shX = (lm[11].x + lm[12].x) / 2;
  let juntas = false;
  if (v(15) && v(16)) {
    const wd = d2(lm[15], lm[16]); const wy = (lm[15].y + lm[16].y) / 2;
    const hipY = v(23) && v(24) ? (lm[23].y + lm[24].y) / 2 : shY + 1.5 * sw;
    juntas = wd < 0.7 * sw && wy > shY + 0.45 * (hipY - shY) && wy < hipY + 0.35 * (hipY - shY);
  }
  return { sw, shX, toca, juntas };
}

// Convierte una serie de estados en segmentos con histéresis (un estado tiene que durar `min` s para contar).
class Segmentador {
  constructor(min = 0.3) { this.min = min; this.cur = null; this.cand = null; this.segs = []; }
  push(t, s) {
    if (this.cur === null) { this.cur = { s, a: t }; return; }
    if (s === this.cur.s) { this.cand = null; return; }
    if (!this.cand || this.cand.s !== s) { this.cand = { s, a: t }; return; }
    if (t - this.cand.a >= this.min) { this.cur.b = this.cand.a; this.segs.push(this.cur); this.cur = { s, a: this.cand.a }; this.cand = null; }
  }
  fin(t) { if (this.cur) { this.cur.b = t; this.segs.push(this.cur); this.cur = null; } return this.segs; }
}

export class AnalizadorVideo {
  constructor() { this.reset(); }
  reset() { this.base = null; this.calib = []; this.mir = new Segmentador(0.35); this.toq = new Segmentador(0.4); this.pos = []; this.desp = []; this.baseX = null; this.lejos = null; this.n = 0; this.estado = 'none'; this.activo = false; this.ultimoTs = -1; }
  get disponible() { return !!(face && pose); }
  _detect(video, ts) {
    if (ts <= this.ultimoTs) ts = this.ultimoTs + 1;
    this.ultimoTs = ts;
    const rf = face.detectForVideo(video, ts);
    const rp = (this.n++ % 2 === 0) ? pose.detectForVideo(video, ts + 0.5) : null;
    if (rp) this.ultimoTs = ts + 0.5;
    return { c: medidasCara(rf), p: rp ? medidasPose(rp) : undefined };
  }
  // Calibración: la persona mira a la cámara unos segundos.
  async calibrar(video, segundos = 2.5, onProg = () => {}, parar = () => false) {
    if (!this.disponible) return false;
    const muestras = [], t0 = performance.now();
    while (performance.now() - t0 < segundos * 1000) {
      if (parar()) return false;
      if (video.readyState >= 2) { const { c } = this._detect(video, performance.now()); if (c) muestras.push(c); }
      onProg((performance.now() - t0) / (segundos * 1000));
      await new Promise(r => setTimeout(r, 90));
    }
    if (muestras.length < 5) return false;
    const med = k => { const a = muestras.map(m => m[k]).sort((x, y) => x - y); return a[a.length >> 1]; };
    this.base = { nx: med('nx'), ny: med('ny'), down: med('down') };
    return true;
  }
  clasificar(c) {
    if (!c) return 'none';
    const b = this.base || { nx: 0, ny: 0.45, down: 0.2 };
    const dy = c.ny - b.ny, dx = c.nx - b.nx;
    if (dy > 0.09 || c.down > Math.max(0.55, b.down + 0.3)) return 'down';
    if (Math.abs(dx) > 0.2) return 'away';
    return 'front';
  }
  // reloj(): segundos desde el inicio de la grabación (o currentTime del vídeo subido)
  iniciar(video, reloj, fps = 8) {
    if (!this.disponible) return;
    this.activo = true; this.video = video; this.reloj = reloj;
    const paso = 1000 / fps;
    const loop = () => {
      if (!this.activo) return;
      try {
        if (video.readyState >= 2 && !video.paused) {
          const t = reloj();
          const { c, p } = this._detect(video, performance.now());
          this.estado = this.clasificar(c);
          this.mir.push(t, this.estado);
          if (p !== undefined) {
            this.toq.push(t, p && p.toca ? 'toca' : 'no');
            if (p) {
              this.pos.push({ t, j: p.juntas });
              if (this.baseX === null) this.baseX = p.shX;
              const lejos = Math.abs(p.shX - this.baseX) > 0.6 * p.sw;
              if (lejos && !this.lejos) this.lejos = t;
              if (!lejos) this.lejos = null;
              if (this.lejos !== null && t - this.lejos > 1.2) { this.desp.push(this.lejos); this.baseX = p.shX; this.lejos = null; }
            }
          }
        }
      } catch (e) { console.warn(e); }
      this.timer = setTimeout(loop, paso);
    };
    loop();
  }
  detener(tFin) {
    this.activo = false; clearTimeout(this.timer);
    const mir = this.mir.fin(tFin), toq = this.toq.fin(tFin);
    const conCara = mir.filter(s => s.s !== 'none').reduce((a, s) => a + s.b - s.a, 0);
    const front = mir.filter(s => s.s === 'front');
    const frontT = front.reduce((a, s) => a + s.b - s.a, 0);
    const downs = mir.filter(s => s.s === 'down').map(s => ({ a: s.a, d: s.b - s.a }));
    const ventana = (a, b) => { const p = this.pos.filter(x => x.t >= a && x.t <= b); return p.length >= 3 ? p.filter(x => x.j).length / p.length >= 0.5 : null; };
    return {
      ok: true, pctCara: tFin ? conCara / tFin : 0,
      segsMirada: mir.map(s => ({ s: s.s, a: +s.a.toFixed(2), b: +s.b.toFixed(2) })),
      miradas: front.filter(s => s.b - s.a >= 0.8).length,
      pctFrente: conCara ? frontT / tFin : 0,
      lecturas: downs,
      lecturaMax: downs.reduce((m, s) => Math.max(m, s.d), 0),
      toques: toq.filter(s => s.s === 'toca' && s.b - s.a >= 0.4).map(s => s.a),
      posIni: ventana(0, 4), posFin: ventana(tFin - 4, tFin),
      desplazamientos: this.desp.slice(),
      fuera: mir.filter(s => s.s === 'none' && s.b - s.a >= 3).map(s => ({ a: s.a, d: s.b - s.a }))
    };
  }
}

// Pausas y nivel de voz a partir del audio (micrófono o vídeo subido).
export class AnalizadorAudio {
  constructor(ctx, fuente) {
    this.ctx = ctx; this.an = ctx.createAnalyser(); this.an.fftSize = 2048; fuente.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize); this.niveles = []; this.pausas = []; this.voz = false; this.silIni = null; this.hablado = false;
  }
  iniciar(reloj) {
    this.reloj = reloj; this.activo = true;
    try { this.ctx.resume && this.ctx.resume(); } catch (e) {}
    const loop = () => {
      if (!this.activo) return;
      this.an.getFloatTimeDomainData(this.buf);
      let s = 0; for (let i = 0; i < this.buf.length; i++) s += this.buf[i] * this.buf[i];
      const db = 10 * Math.log10(s / this.buf.length + 1e-12);
      const t = reloj();
      this.niveles.push([+t.toFixed(1), +db.toFixed(1)]);
      const recientes = this.niveles.slice(-200).map(x => x[1]).sort((a, b) => a - b);
      const ruido = recientes[Math.floor(recientes.length * 0.1)] ?? -60;
      const umbral = Math.min(-38, Math.max(-58, ruido + 9));
      const habla = db > umbral;
      if (habla) { if (this.silIni !== null && this.hablado && t - this.silIni >= 1.2) this.pausas.push({ a: +this.silIni.toFixed(2), d: +(t - this.silIni).toFixed(2) }); this.silIni = null; this.hablado = true; }
      else if (this.silIni === null) this.silIni = t;
      this.nivel = db; this.hablando = habla;
      this.timer = setTimeout(loop, 100);
    };
    loop();
  }
  detener() {
    this.activo = false; clearTimeout(this.timer);
    const voz = this.niveles.map(x => x[1]).filter(x => x > -50).sort((a, b) => a - b);
    return { pausas: this.pausas, nivelMedio: voz.length ? voz[voz.length >> 1] : null, niveles: this.niveles.filter((_, i) => i % 5 === 0) };
  }
}

// Transcripción en directo (solo navegadores con reconocimiento de voz, sobre todo Chrome).
export function transcripcionDisponible() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
export class Transcriptor {
  constructor() { this.textos = []; this.activo = false; }
  iniciar(reloj, onTexto = () => {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    this.activo = true; this.reloj = reloj;
    const arrancar = () => {
      try {
        const r = new SR(); this.r = r; r.lang = 'es-ES'; r.continuous = true; r.interimResults = false;
        r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { const x = e.results[i][0].transcript.trim(); if (x) { const it = { t: +Math.max(0, reloj() - Math.min(6, x.split(/\s+/).length * 0.4)).toFixed(1), x }; this.textos.push(it); onTexto(it); } } };
        r.onend = () => { if (this.activo) setTimeout(arrancar, 150); };
        r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.activo = false; };
        r.start();
      } catch (e) { this.activo = false; }
    };
    arrancar();
    return true;
  }
  detener() { this.activo = false; try { this.r && this.r.stop(); } catch (e) {} return this.textos; }
}

const norm = s => ' ' + s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:«»"()]/g, ' ').replace(/\s+/g, ' ') + ' ';
const MUL_N = MULETILLAS.map(m => [m, norm(m).trim()]);
const ENL_N = ENLACES.map(e => norm(e).trim());
const ENUM_N = ['en primer lugar', 'en segundo lugar', 'en tercer lugar', 'por un lado', 'por otro lado', 'primero', 'segundo', 'tercero'].map(e => norm(e).trim());

export function analizarTexto(textos) {
  const mul = [], enl = [], enu = [];
  let palabras = 0;
  for (const it of textos) {
    const n = norm(it.x);
    palabras += it.x.split(/\s+/).filter(Boolean).length;
    for (const [orig, m] of MUL_N) { const c = n.split(' ' + m + ' ').length - 1; for (let i = 0; i < c; i++) mul.push({ t: it.t, m: orig }); }
    if (ENL_N.some(e => n.includes(' ' + e + ' '))) enl.push(it.t);
    for (const e of ENUM_N) if (n.includes(' ' + e + ' ')) { enu.push(it.t); break; }
  }
  return { mul, enl, enu, palabras };
}
