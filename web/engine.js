// Pixie Wisp - motore della creatura (Canvas 2D), estratto dal mockup "CorpoScintille" (Claude Design).
// Generato da build_engine.py: non modificare a mano, si rigenera dal mockup.
// Logica in coordinate 760x440 (l'altezza resta 440, la larghezza segue lo schermo).
class DCLogic {
  constructor() {
    this.props = {"lunghezza": 2, "occhi": "maschera noBK", "saluta": false, "crucio": false, "finite": false, "incendio": false, "gelatina": false, "accio": false, "vieni": false, "mescola": "mercurio", "corpo": "scintille"};
    this.state = {};
  }
  setState() {}
}
class Component extends DCLogic {
  componentWillUnmount() {
    this._halt(); this._detach(); this._cv = null;
    if (this._ac) { try { this._ac.close(); } catch (e) {} this._ac = null; }
  }
  _halt() { if (this._raf) cancelAnimationFrame(this._raf); this._raf = null; }
  _detach() { if (this._unlisten) { this._unlisten(); this._unlisten = null; } }

  // ---- suoni (WebAudio, 22050 Hz, generati in codice)
  _audio() {
    if (this._ac) { this._wake(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      this._ac = ac; this._srcs = {};
      const rate = 22050;
      const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const tone = (dur, f0, f1, vol, vib, noise) => {
        const n = Math.floor(dur * rate), out = new Float32Array(n), r = seeded(321);
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const x = i / Math.max(1, n - 1);
          const env = Math.pow(Math.sin(Math.PI * x), 1.65);
          const f = f0 + (f1 - f0) * x + Math.sin(x * Math.PI * 2 * 6) * vib;
          ph += Math.PI * 2 * f / rate;
          out[i] = Math.sin(ph) * vol * env + (noise ? (r() * 2 - 1) * noise * env : 0);
        }
        return out;
      };
      const echo = (sig, delay, decay, n) => {
        const d = Math.max(1, Math.floor(delay * rate));
        const out = new Float32Array(sig.length + d * n); out.set(sig);
        for (let k = 1; k <= n; k++) { const g = Math.pow(decay, k), off = d * k; for (let i = 0; i < sig.length; i++) out[i + off] += sig[i] * g; }
        return out;
      };
      const toBuf = (sig) => { const b = ac.createBuffer(1, sig.length, rate); b.getChannelData(0).set(sig); return b; };
      this._bank = {
        lament: toBuf(tone(0.7, 250, 90, 0.34, 14, 0.02)),
        stop: toBuf(tone(0.18, 260, 150, 0.2, 0, 0.015)),
        explode: toBuf(echo(tone(0.62, 160, 40, 0.46, 10, 0.12), 0.038, 0.42, 3)),
        bonk: toBuf(echo(tone(0.16, 210, 80, 0.34, 0, 0.1), 0.03, 0.35, 2)),
        ciao: toBuf((() => {
          const a = tone(0.28, 1040, 1460, 0.16, 5, 0), b = tone(0.2, 1560, 1860, 0.06, 2, 0);
          const m = new Float32Array(Math.max(a.length, b.length));
          for (let i = 0; i < a.length; i++) m[i] += a[i];
          for (let i = 0; i < b.length; i++) m[i] += b[i];
          return echo(m, 0.024, 0.48, 3);
        })())
      };
      // rumori per gli incantesimi
      const noise = (dur, vol, att, lp, seed) => {
        const n = Math.floor(dur * rate), out = new Float32Array(n), r = seeded(seed || 77);
        let y = 0;
        for (let i = 0; i < n; i++) {
          const x = i / Math.max(1, n - 1), env = Math.min(1, x / att) * Math.pow(1 - x, 1.6);
          y += (r() * 2 - 1 - y) * lp;
          out[i] = y * vol * env;
        }
        return out;
      };
      const mixS = (...ts) => { const m = new Float32Array(Math.max(...ts.map((t) => t.length))); for (const t of ts) for (let i = 0; i < t.length; i++) m[i] += t[i]; return m; };
      Object.assign(this._bank, {
        ignite: toBuf(mixS(noise(0.32, 0.5, 0.02, 0.5, 5), tone(0.3, 320, 980, 0.12, 6, 0))),
        puff: toBuf(noise(0.55, 0.45, 0.05, 0.12, 9)),
        whoosh: toBuf(mixS(noise(0.32, 0.5, 0.7, 0.3, 11), tone(0.3, 300, 700, 0.05, 0, 0))),
        splat: toBuf(mixS(tone(0.24, 150, 55, 0.5, 4, 0.05), noise(0.2, 0.55, 0.02, 0.35, 13))),
        plop: toBuf(tone(0.2, 230, 560, 0.3, 18, 0)),
        blub: toBuf(tone(0.09, 280, 520, 0.22, 0, 0)),
        zap: toBuf(mixS(echo(tone(0.35, 1500, 300, 0.22, 25, 0.04), 0.03, 0.4, 2), noise(0.15, 0.3, 0.01, 0.6, 21))),
        purr: toBuf(mixS(tone(0.9, 135, 150, 0.22, 26, 0.03), tone(0.9, 270, 300, 0.06, 26, 0)))
      });
      // DEPULSO: corpo che sbatte su un'asse di legno. UN solo colpo secco: niente rimbalzi, niente eco
      const wood = () => {
        const n = Math.floor(0.3 * rate), out = new Float32Array(n), r = seeded(4242);
        const hitW = (at, amp, k) => {
          const i0 = Math.floor(at * rate), modes = [[96, 30, 0.8], [187, 34, 1], [318, 42, 0.85], [521, 55, 0.6], [874, 75, 0.42], [1390, 105, 0.26]];
          let y = 0;
          for (let i = 0; i + i0 < n; i++) {
            const t = i / rate; let v = 0;
            for (const m of modes) v += Math.sin(2 * Math.PI * m[0] * k * t) * Math.exp(-m[1] * t) * m[2];
            y += (r() * 2 - 1 - y) * 0.45;                                   // schiocco del contatto
            v = v * 0.42 * Math.min(1, t / 0.0012) + y * 1.5 * Math.exp(-t * 170);
            out[i + i0] += v * amp;
          }
        };
        hitW(0, 1.15, 1);
        for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * 1.1) * 0.8 * Math.min(1, (n - i) / (0.05 * rate));
        return out;
      };
      this._bank.wood = toBuf(wood());
      // voce "alla Gizmo": sillabe acute con glissando e vibrato, ogni volta diverse
      const syl = (dur, f0, f1, vol, vib, br) => {
        const n = Math.floor(dur * rate), out = new Float32Array(n);
        let ph = 0;
        for (let i = 0; i < n; i++) {
          const x = i / Math.max(1, n - 1), env = Math.min(1, x / 0.1) * Math.pow(1 - x, 0.7);
          const f = f0 * Math.pow(f1 / f0, x) * (1 + Math.sin(i / rate * Math.PI * 2 * 17) * vib);
          ph += Math.PI * 2 * f / rate;
          out[i] = (Math.sin(ph) + br * 0.35 * Math.sin(2 * ph) + br * 0.12 * Math.sin(3 * ph)) * vol * env;
        }
        return out;
      };
      const VOICE = {
        worry: { n: [2, 4], f: [950, 1400], up: 1.35, vol: 0.14, vib: 0.05, br: 0.4, d: [0.07, 0.13] },
        angry: { n: [3, 5], f: [430, 650], up: 0.72, vol: 0.16, vib: 0.03, br: 1, d: [0.08, 0.16] },
        whine: { n: [2, 3], f: [650, 880], up: 0.68, vol: 0.14, vib: 0.07, br: 0.5, d: [0.15, 0.26] },
        happy: { n: [2, 3], f: [1150, 1550], up: 1.25, vol: 0.09, vib: 0.04, br: 0.3, d: [0.05, 0.09] }
      };
      this._say = (mood) => {
        this._sndAt = performance.now();
        const P = VOICE[mood] || VOICE.happy, rr = Math.random;
        const n = P.n[0] + Math.floor(rr() * (P.n[1] - P.n[0] + 1)), parts = [];
        for (let k = 0; k < n; k++) {
          const f0 = P.f[0] + rr() * (P.f[1] - P.f[0]), up = k % 2 ? 1 / Math.sqrt(P.up) : P.up;
          parts.push(syl(P.d[0] + rr() * (P.d[1] - P.d[0]), f0, f0 * up, P.vol, P.vib, P.br));
          parts.push(new Float32Array(Math.floor(rate * (0.02 + rr() * 0.04))));
        }
        const tot = parts.reduce((a, b) => a + b.length, 0), out = new Float32Array(tot);
        let o = 0; for (const q of parts) { out.set(q, o); o += q.length; }
        try { const a = this._ac; this._wake(); const src = a.createBufferSource(), b = a.createBuffer(1, out.length, rate); b.getChannelData(0).set(out); src.buffer = b; src.connect(a.destination); src.start(); } catch (e) {}
      };
      // il lamento vero dell'app (MP3 originale); finche' non e' caricato resta il tono di riserva
      const bank = this._bank;
      Promise.resolve(window.LAMENT_B64 || '')
        .then((b64) => { if (!b64) throw new Error('no lament'); const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; })
        .then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)))
        .then((b) => { bank.lament = b; })
        .catch(() => {});
    } catch (e) { this._ac = null; }
  }
  // riaccende l'audio: su iPad lo stato puo' essere anche 'interrupted' (dopo Siri, microfono, blocco schermo...)
  _wake() {
    const ac = this._ac; if (!ac) return;
    if (ac.state !== 'running' && ac.state !== 'closed') { try { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  }
  // dentro un tocco (o un tasto): se serve rifa' il motore audio, tenendo i suoni gia' pronti, e lo sblocca
  _unlock(fresh) {
    this._audio();
    if (!this._ac) return;
    try {
      if (fresh || this._ac.state === 'closed') {
        const AC = window.AudioContext || window.webkitAudioContext, old = this._ac;
        this._ac = new AC(); this._srcs = {};
        try { const r = old.close(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
      }
      this._wake();
      const s = this._ac.createBufferSource(); s.buffer = this._ac.createBuffer(1, 1, 22050); s.connect(this._ac.destination); s.start();
    } catch (e) {}
  }
  _play(key) {
    this._sndAt = performance.now();
    try {
      const ac = this._ac;
      if (!ac || !this._bank || !this._bank[key]) return;
      this._wake();
      const prev = this._srcs[key];
      if (prev) { try { prev.stop(); } catch (e) {} }
      const s = ac.createBufferSource(); s.buffer = this._bank[key]; s.connect(ac.destination); s.start();
      this._srcs[key] = s;
    } catch (e) {}
  }

  _run() {
    if (this._raf || !this._cv) return;
    const self = this, cv = this._cv;
    // let: per gli aloni degli occhi si disegna per un attimo su una tela nascosta (vedi shapeGlow)
    let ctx = cv.getContext('2d');
    if (!ctx) return;

    // ---- costanti e utilita'
    // grandezza: 1 = come nel mockup (era 58: +1/4, +1/4, +1/3); l'app la puo' cambiare (es. 5/3 = +2/3)
    // l'altezza della scena e' fissa (440): la larghezza segue lo schermo, cosi' la creatura
    // non si deforma mai e su schermi piu' lunghi ha solo piu' spazio ai lati
    const LH = 440, R = 120.8 * ((self.props && +self.props.grandezza) || 1);
    let LW = 760;
    // profondita' della scatola = lato corto della scena; prospettiva verso il centro
    const DEPTH = LH * 1.7, FOC = 650, VY = LH / 2;
    let VX = LW / 2;
    const scaleAt = (z) => FOC / (FOC + z);
    // margine della testa: raggio dello strato esterno piu' la pulsazione
    // corpo centrale un pochettino piu' grande (solo gli strati, non l'alone di fondo)
    const BODY = 1.15;
    // margine: la parte visibile del bagliore resta dentro; le code piu' tenui sfumano sul bordo
    const M = 0.62 * 1.9 * R * BODY * 1.06 + 4;
    // disegni degli occhi: distanza, grandezza, altezza sul muso, quanto sono allungati
    const EYES = [{ sep: 0.68, size: 0.78, up: -0.18, tall: 1 }, { sep: 0.76, size: 0.66, up: -0.25, tall: 1 }, { sep: 0.85, size: 0.56, up: -0.29, tall: 1 }, { sep: 0.72, size: 0.62, up: -0.38, tall: 1 }, { sep: 0.46, size: 1, up: 0, tall: 1 }];   // l'ultimo: occhi originali
    self._pickEyes = (n) => { self._eyes = EYES[n] || EYES[1]; }; self._pickEyes(self._eyesN == null ? 1 : self._eyesN);
    // disegni del corpo. n quante fiammelle, r grandezza, life durata, up spinta in alto, conv quanto si chiudono a punta,
    // tb turbolenza, w larghezza, la strati di luce [alone, mezzo, cuore], wi fumo, deep blu profondo sui bordi, heart cuore di luce, st stelline
    const D0 = { n: 1, r: 1, life: 1, up: 1, conv: 0, tb: 1, w: 1, al: 1, la: [1, 1, 1], wi: 1, deep: 0, heart: 0, st: 0 };
    const BODIES = [D0,
      Object.assign({}, D0, { n: 1.9, r: 0.56, life: 1.12, up: 1.75, conv: 3.4, tb: 2.1, al: 1.15, la: [0.9, 0.7, 0.7], wi: 0.4, deep: 0.45 }),   // 1 fiamma viva
      Object.assign({}, D0, { n: 1.1, r: 0.92, life: 1.35, up: 1.15, conv: 9, tb: 0.3, w: 0.95, la: [1.1, 1.15, 1], wi: 0.15, deep: 0.25 }),      // 2 goccia
      Object.assign({}, D0, { n: 1.25, r: 0.85, life: 1.05, up: 1.1, conv: 1.5, tb: 1.2, al: 0.8, la: [1.2, 0.5, 0.3], wi: 0.7, deep: 1, heart: 1 }),   // 3 cuore di luce
      Object.assign({}, D0, { n: 1.1, r: 0.9, life: 1.05, conv: 1.2, al: 0.75, la: [1, 0.75, 0.5], wi: 0.8, deep: 0.7, st: 1 }),                     // 4 polvere di stelle
      Object.assign({}, D0, { n: 1.5, r: 0.72, life: 2.1, up: 0.8, conv: 2.6, tb: 1.7, w: 0.85, al: 0.85, la: [0.9, 0.9, 0.9], wi: 2.6, deep: 0.5 })];  // 5 cometa
    for (let m = 1; m <= 6; m++) BODIES[m] = Object.assign({}, D0, { mat: m, n: 0.38, al: m === 2 || m === 6 ? 0.46 : 0.56, la: [0.7, 0.3, 0.3], wi: 1.2 });
    self._pickBody = (n) => { self._bd = BODIES[n] || D0; }; self._pickBody(self._bodyN || 0);
    // tiene il centro dentro la scatola e rimbalza sui bordi
    // zona in cui puo' stare il centro alla profondita' z (piu' lontano = piu' piccolo = piu' spazio)
    // margine in piu' tutto attorno: la creatura sta in un'area un po' piu' piccola della scena
    // (i bordi dello schermo nel box sono coperti dal nastro)
    const IN = LH * 0.07;
    // quanto puo' venire avanti al massimo perche' il corpo (ext = mezza altezza in R) stia tutto dentro, bordo compreso
    const zMinFor = (ext) => Math.max(0, FOC / Math.max(0.05, (LH / 2 - IN - 4) / (R * ext)) - FOC);
    const rangeAt = (z, comfy) => {
      const s = scaleAt(z);
      // zona "comoda": tutto il corpo resta lontano dalle pareti (ci si avvicina solo per sbatterci)
      if (comfy) {
        const MC = R * BODY * 1.05 + IN;
        return { x0: VX - VX / s + MC, x1: VX + VX / s - MC, y0: VY - VY / s + MC * 0.95, y1: VY + VY / s - MC * 0.92 };
      }
      // il centro si ferma quando l'AREA DEGLI OCCHI tocca la parete (non il bagliore)
      const MX = 0.86 * R * Math.sin(Math.min(1.5, self._eyes.sep + 0.95 * Math.abs(C.turn || 0))) + 0.25 * R * 1.15 + 2;
      const MT = 0.36 * R + IN, MB = 0.5 * R + IN;
      return { x0: VX - VX / s + MX + IN, x1: VX + VX / s - MX - IN, y0: VY - VY / s + MT, y1: VY + VY / s - MB };
    };
    // tiene il centro dentro la zona comoda SENZA rimbalzi: vicino al bordo viene richiamato piano verso l'interno,
    // e al limite si ferma morbido (mai un urto visibile contro le pareti)
    const box = () => {
      const rc = rangeAt(C.z, true), rg = rangeAt(C.z);
      const dt0 = Math.min(0.05, S.dt || 0.016);
      if (C.x < rc.x0) C.vx += (rc.x0 - C.x) * 14 * dt0; else if (C.x > rc.x1) C.vx -= (C.x - rc.x1) * 14 * dt0;
      if (C.y < rc.y0) C.vy += (rc.y0 - C.y) * 14 * dt0; else if (C.y > rc.y1) C.vy -= (C.y - rc.y1) * 14 * dt0;
      if (C.x < rg.x0) { C.x = rg.x0; C.vx = Math.max(0, C.vx); } else if (C.x > rg.x1) { C.x = rg.x1; C.vx = Math.min(0, C.vx); }
      if (C.y < rg.y0) { C.y = rg.y0; C.vy = Math.max(0, C.vy); } else if (C.y > rg.y1) { C.y = rg.y1; C.vy = Math.min(0, C.vy); }
      if (C.z < 0) { C.z = 0; C.vz = Math.max(0, C.vz); } else if (C.z > DEPTH) { C.z = DEPTH; C.vz = Math.min(0, C.vz); }
      return null;
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, k) => a + (b - a) * k;
    const h = (a) => { const s = Math.sin(a * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const n1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
    const mix3e = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    const PAL = {
      outer: [[18, 135, 225], [255, 40, 15]],
      mid: [[70, 222, 225], [255, 135, 35]],
      core: [[222, 255, 250], [255, 240, 200]],
      eye: [[240, 254, 255], [255, 238, 215]],
      dark: [[3, 10, 38], [45, 6, 0]]
    };
    const VIA = { outer: [165, 20, 150], mid: [240, 80, 185], core: [255, 214, 236] };
    // colore piu' vivo: allontana dal grigio
    const vivid = (c, k) => { const m = c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2; return [clamp(m + (c[0] - m) * k, 0, 255), clamp(m + (c[1] - m) * k, 0, 255), clamp(m + (c[2] - m) * k, 0, 255)]; };
    // cursore del colore: tinta 0-360 (null = azzurro di sempre). Cambia anche il secondo colore delle sfumature
    const hsl = (H0, s, l) => { const H = ((H0 % 360) + 360) % 360, f = (n) => { const k = (n + H / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
    const BASE0 = { outer: PAL.outer[0], mid: PAL.mid[0], core: PAL.core[0], eye: PAL.eye[0], dark: PAL.dark[0] };
    self._pickHue = (H) => {
      const o = H == null; PAL.outer[0] = o ? BASE0.outer : hsl(H + 14, 0.95, 0.47); PAL.mid[0] = o ? BASE0.mid : hsl(H, 0.88, 0.6); PAL.core[0] = o ? BASE0.core : hsl(H - 8, 1, 0.92);
      PAL.dark[0] = o ? BASE0.dark : hsl(H + 14, 0.9, 0.08); self._hue2 = o ? [140, 90, 255] : hsl((H + 75) % 360, 0.95, 0.64); self._hueOn = !o;
    };
    self._pickHue(self._hue);
    // viola: quando viene colpito da "gelatina"
    const PURP = { outer: [125, 40, 255], mid: [185, 110, 255], core: [242, 218, 255], dark: [26, 4, 46] };
    // acquamarina: si mescola a strisce al colore di base
    const AQUA = { outer: [10, 150, 160], mid: [60, 225, 195], core: [205, 255, 238] };
    const col = (name, tint) => {
      const k = Math.round(clamp(tint, 0, 1) * 10) / 10, a = PAL[name][0], b = PAL[name][1];
      // da azzurro a rosso si passa per il magenta: cosi' a meta' del Crucio non diventa grigio
      const h2 = VIA[name];
      let c = !h2 ? mix3e(a, b, k) : k < 0.5 ? mix3e(a, h2, k * 2) : mix3e(h2, b, k * 2 - 1);
      const pk = Math.round(clamp((typeof S !== 'undefined' && S.purp) || 0, 0, 1) * 10) / 10;
      if (pk > 0 && PURP[name]) c = c.map((v, i) => v + (PURP[name][i] - v) * pk);
      return c;
    };
    // tiffany: un terzo tono, a chiazze che si alternano con l'acquamarina
    const TIFF = { outer: [10, 186, 181], mid: [129, 216, 208], core: [218, 250, 246] };
    const tiffOf = (s) => s < 0.2 ? mix3e(TIFF.core, TIFF.mid, s / 0.2) : s < 0.6 ? mix3e(TIFF.mid, TIFF.outer, (s - 0.2) / 0.4) : TIFF.outer;
    const aquaOf = (s) => s < 0.2 ? mix3e(AQUA.core, AQUA.mid, s / 0.2) : s < 0.6 ? mix3e(AQUA.mid, AQUA.outer, (s - 0.2) / 0.4) : AQUA.outer;
    const rgb = (c) => 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';

    // sprite "blob" 128x128 in cache per colore
    const sprites = {}; let spriteN = 0, tickN = 0;
    const sprite = (c) => {
      // colori a passi di 12: a occhio identici, ma le immagini in memoria restano poche
      const q = (v) => Math.max(0, Math.min(255, Math.round(v / 12) * 12.15)) | 0;
      const key = q(c[0]) + ',' + q(c[1]) + ',' + q(c[2]);
      let sp = sprites[key];
      if (!sp) {
        if (spriteN >= 220) {   // memoria piena: riusa la piu' vecchia invece di crearne un'altra
          let ok = null; for (const k in sprites) if (ok === null || sprites[k]._u < sprites[ok]._u) ok = k;
          sp = sprites[ok]; delete sprites[ok];
        } else { sp = document.createElement('canvas'); sp.width = 128; sp.height = 128; spriteN++; }
        const g = sp.getContext('2d'); g.clearRect(0, 0, 128, 128);
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        // sfumatura gaussiana: uniforme, senza gradini ne' anelli visibili
        for (let i = 0; i <= 12; i++) {
          const rr = i / 12, al = Math.exp(-4.5 * rr * rr) * (1 - rr * rr);
          gr.addColorStop(rr, 'rgba(' + key + ',' + al.toFixed(4) + ')');
        }
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        sprites[key] = sp;
      }
      sp._u = tickN;
      return sp;
    };
    // ---- strato di luce: corpo e fuoco si disegnano su una tela piu' piccola (sono solo sfumature, a occhio
    // non cambia nulla) e poi si copiano sullo schermo. Gli occhi restano alla definizione piena.
    // livelli di qualita': [definizione dello schermo, grandezza dello strato di luce, quantita' di fiammelle]
    const QL = [[2, 0.36, 1], [1.75, 0.38, 0.9], [1.5, 0.4, 0.8], [1.25, 0.42, 0.65]];
    let ql = 0, lay = null, layG = null, layMain = null, layW = 0, layH = 0;
    const lightOn = () => {
      const k = QL[ql][1], w = Math.ceil(cv.width * k), hh = Math.ceil(cv.height * k);
      if (!lay) { lay = document.createElement('canvas'); layG = lay.getContext('2d'); }
      if (lay.width !== w || lay.height !== hh) { lay.width = w; lay.height = hh; }
      const m = ctx.getTransform();
      layG.setTransform(1, 0, 0, 1, 0, 0); layG.globalCompositeOperation = 'source-over'; layG.globalAlpha = 1; layG.clearRect(0, 0, w, hh);
      layG.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
      layMain = ctx; layW = w / k; layH = hh / k; ctx = layG;
    };
    const lightOff = (op) => {
      ctx = layMain; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = op; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(lay, 0, 0, layW, layH); ctx.restore();
    };
    const q8 = (c) => [Math.round(c[0] / 8) * 8, Math.round(c[1] / 8) * 8, Math.round(c[2] / 8) * 8].map((v) => clamp(v, 0, 255));
    // pareti della scatola alla profondita' attuale; vicino alle pareti la luce si comprime
    // (g = z - a(1 - e^((d - z)/a)): liscia, non supera mai la parete)
    const SQZ = { l: 0, r: LW, t: 0, b: LH, zone: 0 };
    // ectoplasma: molle per lo schiacciamento contro le pareti (rimbalzo gelatinoso)
    const JL = { sx: 1, vx: 0, sy: 1, vy: 0 };
    const sq1 = (d) => { const z = SQZ.zone, a = 0.75 * z; return d < z ? z - a * (1 - Math.exp((d - z) / a)) : d; };
    const usq1 = (g) => { const z = SQZ.zone, a = 0.75 * z; return g < z ? z + a * Math.log(Math.max(1e-4, 1 - (z - g) / a)) : g; };
    const sqx = (x) => { if (SQZ.zone <= 0) return x; x = SQZ.l + sq1(x - SQZ.l); return SQZ.r - sq1(SQZ.r - x); };
    const sqy = (y) => { if (SQZ.zone <= 0) return y; y = SQZ.t + sq1(y - SQZ.t); return SQZ.b - sq1(SQZ.b - y); };
    const unsqx = (x) => { if (SQZ.zone <= 0) return x; x = SQZ.r - usq1(SQZ.r - x); return SQZ.l + usq1(x - SQZ.l); };
    const unsqy = (y) => { if (SQZ.zone <= 0) return y; y = SQZ.b - usq1(SQZ.b - y); return SQZ.t + usq1(y - SQZ.t); };
    // bagliore dell'occhio: si stringe in prospettiva insieme all'occhio (stessa forma ovale)
    let er0e = 1;
    const eblob = (c, e, dx, dy, r, a) => {
      if (r <= 0.3 || a <= 0.003) return;
      const kx = Math.max(0.15, Math.min(1, Math.cos(e.L) / Math.cos(self._eyes.sep)));
      // segue SEMPRE la forma dell'occhio: anche quando si chiude (battito, crucio, urto) il bagliore si chiude con lui
      const ky = e.rh != null ? Math.max(0.06, Math.min(1.2, e.rh / er0e)) : Math.max(0.3, Math.min(1.2, Math.cos(e.B) / Math.cos(0.06)));
      a *= 0.25 + 0.75 * Math.min(1, ky);
      const bwA = Math.abs(S.brow || 0);
      const x = sqx(e.x + dx * kx), y = sqy(e.y + dy * ky + er0e * 0.22 * bwA);
      ctx.save(); ctx.translate(x, y); ctx.scale(kx, ky * (1 - 0.28 * bwA));
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(sprite(c), -r, -r, r * 2, r * 2);
      ctx.restore();
    };
    // ogni blob viene compresso contro le pareti invece di uscirne
    let curDS = 1;
    const blob = (c, x, y, r, a, z) => {
      if (z != null) { const k = scaleAt(z) / curDS; x = VX + (x - VX) * k; y = VY + (y - VY) * k; r *= k; }
      if (r <= 0.3 || a <= 0.003) return;
      x = sqx(x); y = sqy(y);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(sprite(c), x - r, y - r, r * 2, r * 2);
    };

    // ---- stato
    const C = { x: VX, y: 260, vx: 0, vy: 0, tx: VX, ty: 260, timer: 0, sp: 1, turn: 0, pitch: 0, z: 200, vz: 0, tz: 200 };
    const S = { mode: 'normal', t: 0, tint: 0, squint: 0, tint0: 0, sq0: 0, blinks: 0, alpha: 1, blinkIn: rnd(2, 5), blinkT: 0, pulse: 1 };
    // scia: [durata in secondi, quanto segue la creatura, durata delle fiammelle]
    const TR = [null, [0.5, 0.9, 1], [0.9, 0.7, 1.35], [1.4, 0.5, 1.7]];
    let trail = [], spine = [], tongues = [], tongueIn = rnd(0.25, 0.75), exp = [], sparks = [];
    // lingue delle fiamme nere degli occhi (posizioni relative all'occhio)
    const eyeTongues = [[], []], eyeTIn = [rnd(0.3, 0.6), rnd(0.3, 0.6)];
    const eyeTrail = [[], []], eyeSpine = [[], []];
    let time = 0, prevCrucio = !!self._crucio || !!(self.props && self.props.crucio);
    let prevSaluta = !!(self.props && self.props.saluta), prevStopP = !!(self.props && self.props.finite);
    const prevFx = { incendio: !!(self.props && self.props.incendio), gelatina: !!(self.props && self.props.gelatina), accio: !!(self.props && self.props.accio), vieni: !!(self.props && self.props.vieni) };
    // battito di ciglia piu' lungo e ben visibile
    const BL = 0.26;
    const ptr = { active: false, touch: false, x: VX, y: 260 };
    // angolo "coperto" (dove compare il pallino del microfono): la creatura non ci entra mai
    // e l'angolo resta sempre nero. zone = rettangolo in coordinate della scena, o null.
    let zone = null;
    const zoneDist = (x, y, z) => {
      // distanza (sullo schermo, in unita' di scena) tra il centro proiettato e la zona
      const s = scaleAt(z), px = VX + (x - VX) * s, py = VY + (y - VY) * s;
      const nx = clamp(px, zone.x0, zone.x1), ny = clamp(py, zone.y0, zone.y1);
      return { d: Math.hypot(px - nx, py - ny), dx: px - nx, dy: py - ny, s: s };
    };
    const zoneR = (z) => R * BODY * 1.35 * scaleAt(z) + 10;   // corpo + un po' di bagliore
    const inZone = (x, y, z) => !!zone && zoneDist(x, y, z).d < zoneR(z) * 1.15;
    const view = { s: 1, ox: 0, oy: 0 };

    // nuovo punto da raggiungere, anche in profondita'
    const newTarget = () => {
      for (let k = 0; k < 12; k++) {
        // alterna davanti e fondo, cosi' la profondita' si vede
        { const q = Math.random(); C.tz = q < 0.68 ? rnd(DEPTH * 0.25, DEPTH * 0.5) : q < 0.9 ? rnd(DEPTH * 0.1, DEPTH * 0.28) : rnd(DEPTH * 0.55, DEPTH * 0.8); }
        const rg = rangeAt(C.tz, true);
        C.tx = rnd(rg.x0, Math.max(rg.x0, rg.x1)); const yt = Math.min(rg.y1, rg.y0 + R * 0.45); C.ty = rnd(yt, Math.max(yt, rg.y1));   // in alto serve spazio per la fiamma
        if (!inZone(C.tx, C.ty, C.tz)) break;
      }
    };
    const smallTarget = () => {
      for (let k = 0; k < 12; k++) {
        C.tz = clamp(C.z + (DEPTH * 0.35 - C.z) * 0.6 + rnd(-130, 130), DEPTH * 0.12, DEPTH * 0.6);
        const rg = rangeAt(C.tz, true);
        C.tx = clamp(C.x + rnd(-120, 120), rg.x0, Math.max(rg.x0, rg.x1)); C.ty = clamp(C.y + rnd(-60, 60), rg.y0, Math.max(rg.y0, rg.y1));
        if (!inZone(C.tx, C.ty, C.tz)) break;
      }
    };
    C.turnT = 0; C.pitchT = 0;
    const Bh = { kind: 'face', t: 0, dur: 1.5, next: 0 };
    // ---- CARATTERE: come un topolino nella sua gabbietta. Velocita' sempre diverse, corse a scatti con fermate secche,
    // angoli da annusare, corse in fondo, momenti immobili in allerta; se intorno c'e' silenzio si addormenta.
    let lastAct = 0, talk = 0, listenAt = -99, noiseAt = -99, wantNap = -99;   // wantNap: «Fallo dormire» premuto durante un incantesimo, si esegue appena finisce
    self._sleepAfter = self._sleepAfter == null ? 60 : self._sleepAfter;
    const act = () => { lastAct = time; };
    const setKind = (k, dur) => { Bh.kind = k; Bh.t = 0; Bh.dur = dur; Bh.ph = 0; Bh.next = 0; Bh.zk = 1; Bh.back = 0; Bh.pause = 0; Bh.leg = 0; Bh.deep = 0; S.squint = 0; S.browT = 0; S.eyeBigT = 1; C.shx = 0; C.shy = 0; };
    const speed = () => { const q = Math.random(); return q < 0.3 ? rnd(0.5, 1.1) : q < 0.75 ? rnd(1.2, 2.6) : rnd(2.8, 4.4); };
    const pickBehavior = () => {
      if (self._sleepAfter > 0 && time - lastAct > self._sleepAfter && !self._hidden) { goSleep(); return; }
      const r = Math.random();
      if (r < 0.19) { setKind('drift', rnd(2, 6)); C.sp = rnd(0.15, 0.55); smallTarget(); }
      else if (r < 0.45) {                                   // corsette a scatti, da una parte all'altra
        setKind('scurry', 20); Bh.n = 1 + Math.floor(rnd(1, 5)); newTarget(); C.sp = speed();
        if (Math.random() < 0.25) say('happy');
      } else if (r < 0.66) toCorner();
      else if (r < 0.75) { setKind('scurry', 20); Bh.n = 1; Bh.back = 1; newTarget(); C.tz = rnd(DEPTH * 0.85, DEPTH); C.sp = rnd(2.6, 4.4); }   // via, di corsa in fondo
      else if (r < 0.85) setKind('look', rnd(1.2, 3.5));
      else if (r < 0.91) setKind('freeze', rnd(0.6, 1.7));   // immobile, in allerta
      else if (r < 0.95) { setKind('aim', rnd(0.3, 1.1)); newTarget(); C.sp = speed(); }
      else if (r < 0.98) { setKind('face', rnd(1, 2.4)); C.tz = rnd(DEPTH * 0.06, DEPTH * 0.3); }
      else { setKind('behind', rnd(0.7, 1.4)); Bh.dir = Math.random() < 0.5 ? -1 : 1; }
    };
    const toCorner = () => {
      setKind('corner', 9); Bh.sx = Math.random() < 0.5 ? -1 : 1; Bh.sy = Math.random() < 0.68 ? 1 : -1;
      C.tz = rnd(DEPTH * 0.28, DEPTH * 0.62); C.sp = speed();
      const rg = rangeAt(C.tz, true); C.tx = Bh.sx < 0 ? rg.x0 + R * 0.2 : rg.x1 - R * 0.2; C.ty = Bh.sy < 0 ? rg.y0 + R * 0.6 : rg.y1; Bh.look = rnd(1.1, 3.6);
      if (inZone(C.tx, C.ty, C.tz)) { C.tx = Bh.sx < 0 ? rg.x1 : rg.x0; Bh.sx = -Bh.sx; }
    };
    // si accuccia in basso e si addormenta
    const goSleep = () => {
      setKind('sleep', rnd(45, 110)); C.sp = 0.35; C.tz = clamp(C.z, DEPTH * 0.25, DEPTH * 0.5);
      const rg = rangeAt(C.tz, true); C.tx = clamp(C.x + rnd(-60, 60), rg.x0, rg.x1); C.ty = rg.y1;
      if (inZone(C.tx, C.ty, C.tz)) C.tx = VX;
    };
    // risveglio: sobbalzo, si stiracchia, si scrolla, sbatte gli occhi e ti guarda. Poi fa quello per cui e' stato svegliato
    const startWake = (why) => {
      setKind('wake', why === 'self' ? 2.3 : why === 'clap' ? 0.8 : 1.75); Bh.why = why; S.squint = 1; C.tx = C.x; C.ty = C.y; C.vx = 0;
      if (why !== 'self') { C.vy = -150; act(); } else lastAct = time - self._sleepAfter + rnd(25, 50);
    };
    // «Piwo!»: ovunque sia si gira verso di te e fa un balzetto in avanti
    const enterCalled = () => {
      setKind('called', rnd(2.4, 3.1)); act(); talk = 0; C.sp = 1; Bh.tilt = Math.random() < 0.5 ? -1 : 1;
      C.vx *= 0.2; C.vy *= 0.2; C.tx = VX + (C.x - VX) * 0.45; C.ty = VY + (C.y - VY) * 0.4; C.tz = C.z; Bh.z1 = Math.max(0, Math.min(C.z - DEPTH * 0.3, DEPTH * 0.12));
    };
    const calm = () => S.mode === 'normal' && !self._hidden && thr < 0 && !pre;
    self._act = () => { act(); talk = 0; wantNap = -99; };
    self._call = () => { if (!calm()) return; act(); if (Bh.kind === 'sleep' || Bh.kind === 'wake') { if (Bh.kind === 'sleep') startWake('piwo'); else Bh.why = 'piwo'; } else if (Bh.kind !== 'called') enterCalled(); };
    // qualcuno sta parlando (un decimo di secondo di parole che non sono comandi)
    self._talkTick = () => { act(); talk = Math.min(6, talk + 0.1); if (calm() && Bh.kind === 'sleep' && !Bh.deep && talk > 0.45) startWake('noise'); };
    // battimani: salta per lo spavento, scappa in fondo in un angolo e poi torna. Se dorme, si sveglia e basta
    const enterScared = () => {
      setKind('scared', 3.6); act(); talk = 0; Bh.sx = C.x < VX ? -1 : 1; if (Math.random() < 0.25) Bh.sx = -Bh.sx;
      C.vx *= 0.1; C.vy = -330; C.tz = C.z; say('worry');
    };
    self._clap = () => {
      if (performance.now() - (self._sndAt || -9999) < 1300 || !calm() || time - noiseAt < 4) return;
      noiseAt = time; act(); if (Bh.kind === 'sleep') startWake('noise'); else if (Bh.kind !== 'wake') enterScared();
    };
    self._sleepNow = () => { if (!calm()) { wantNap = time; return; } wantNap = -99; if (calm() && Bh.kind !== 'sleep') { goSleep(); } if (Bh.kind === 'sleep') { Bh.deep = 1; Bh.dur = 1e9; } };   // sonno a comando: le chiacchiere non lo svegliano
    self._life = () => Bh.kind;
    const LIFE = { scurry: 1, corner: 1, freeze: 1, sleep: 1, wake: 1, called: 1, listen: 1, scared: 1 };
    const runTo = (dt) => {
      const dx = C.tx - C.x, dy = C.ty - C.y, d = Math.max(1, Math.hypot(dx, dy)), acc = 650 * C.sp * Math.min(1, d / 110);
      C.vx += dx / d * acc * dt; C.vy += dy / d * acc * dt;
      const k = Math.pow(0.2, dt); C.vx *= k; C.vy *= k; Bh.zk = clamp(C.sp * 1.3, 1, 5);
      C.turnT = clamp(C.vx / 260, -1.1, 1.1); C.pitchT = clamp(C.vy / 300, -0.9, 0.9);
      return Math.hypot(d, (C.tz - C.z) * 0.5);
    };
    const halt = (dt, k) => { const q = Math.pow(k, dt); C.vx *= q; C.vy *= q; };
    const life = (dt) => {
      const t = Bh.t, D = Bh.dur;
      if (Bh.kind === 'scurry') {
        if (Bh.pause > 0) {
          Bh.pause -= dt; halt(dt, 0.0008); C.tz = C.z + C.vz * 0.1; C.turnT = Bh.lx; C.pitchT = Bh.ly;
          if (Bh.pause <= 0) { newTarget(); C.sp = speed(); Bh.leg = 0; }
        } else {
          Bh.leg = (Bh.leg || 0) + dt;
          if (runTo(dt) < 45 || Bh.leg > (Bh.lim || 1.6)) {
            Bh.n--; Bh.leg = 0; Bh.lim = rnd(0.5, 2.2);
            if (Bh.n <= 0) {
              if (Bh.back) { Bh.back = 0; Bh.n = 1; Bh.pause = rnd(0.3, 1.3); Bh.lx = rnd(-1, 1); Bh.ly = 0; }   // dal fondo torna presto a meta'
              else if (Math.random() < 0.5) setKind('freeze', rnd(0.4, 1.2)); else pickBehavior();
            }
            else { Bh.pause = Math.random() < 0.6 ? rnd(0.08, 0.4) : rnd(0.5, 1.4); Bh.lx = rnd(-1, 1); Bh.ly = rnd(-0.5, 0.6); }
          }
        }
        if (t > D) pickBehavior();
      } else if (Bh.kind === 'corner') {
        if (Bh.ph === 0) { if (runTo(dt) < 40 || t > 3.5) { Bh.ph = 1; Bh.t1 = 0; } }
        else {
          // annusa l'angolo: il muso va dentro, piccoli colpetti nervosi
          Bh.t1 += dt; halt(dt, 0.01); const u = Bh.t1, sn = n1(u * 1.7 + 5) > 0.45 ? 1 : 0.15;
          C.turnT = Bh.sx * (1.15 + 0.16 * Math.sin(u * 13) * sn); C.pitchT = Bh.sy * (0.7 + 0.22 * Math.sin(u * 17 + 1) * sn); C.shx = Bh.sx * Math.abs(Math.sin(u * 8.5)) * 5 * sn;
          if (u > Bh.look) { if (Math.random() < 0.6) { setKind('freeze', rnd(0.35, 0.9)); Bh.toYou = Math.random() < 0.5; } else pickBehavior(); }
        }
      } else if (Bh.kind === 'freeze') {
        halt(dt, 0.0005); C.tz = C.z; S.eyeBigT = 1.1; Bh.next -= dt;
        if (Bh.toYou) { C.turnT = 0; C.pitchT = 0; } else if (Bh.next <= 0) { C.turnT = rnd(-1, 1); C.pitchT = rnd(-0.4, 0.4); Bh.next = rnd(0.18, 0.7); }
        if (t > D) { Bh.toYou = 0; pickBehavior(); }
      } else if (Bh.kind === 'sleep') {
        const dx = C.tx - C.x, dy = C.ty - C.y; C.vx += dx * 0.9 * dt; C.vy += dy * 0.9 * dt; halt(dt, 0.12); C.turnT = 0; C.pitchT = 0.35 * smoothst(1, 4, t);
        // palpebre pesanti: si chiudono, si riaprono un attimo, poi cedono
        const q = t < 1.4 ? 0.62 * smoothst(0, 1.3, t) : t < 2 ? 0.62 - 0.4 * smoothst(1.4, 1.7, t) : 0.22 + 0.78 * smoothst(2, 3.6, t);
        S.squint = q; S.pulse = 1 + 0.045 * Math.sin((t - 3) * 1.55) * smoothst(3, 5, t);
        if (t > D) startWake('self');
      } else if (Bh.kind === 'wake') {
        const f = Bh.why === 'self' ? 0.75 : Bh.why === 'clap' ? 2.1 : 1, u = t * f; halt(dt, 0.05); C.tz = C.z;
        S.squint = u < 0.18 ? 1 : u < 0.5 ? 1 - 0.75 * smoothst(0.18, 0.5, u) : 0.25 * (1 - smoothst(0.9, 1.2, u));
        S.str = 0.2 * Math.sin(Math.PI * smoothst(0.05, 0.75, u));                          // si stiracchia
        C.shx = u > 0.7 && u < 1.2 ? Math.sin(u * 44) * 8 * (1.2 - u) / 0.5 : 0; C.turnT = u > 0.7 && u < 1.2 ? Math.sin(u * 30) * 0.45 : 0; C.pitchT = u < 0.7 ? -0.35 * smoothst(0.1, 0.4, u) : 0;   // si scrolla
        S.eyeBigT = u > 1.05 ? 1.15 : 1;
        if (u > 1.22 && !Bh.ph) { Bh.ph = 1; S.blinkT = BL; if (Bh.why !== 'self' && Bh.why !== 'clap') say('happy'); }
        if (t > D) {
          const w = Bh.why; S.str = 0; if (w === 'clap') { enterScared(); return; } setKind('face', 2.2); C.tz = DEPTH * 0.15;
          if (w === 'ciao') enterCiao(); else if (w === 'piwo') enterCalled(); else if (w === 'self') pickBehavior();
        }
      } else if (Bh.kind === 'scared') {
        S.eyeBigT = 1.28; S.browT = -1;
        if (t < 0.28) { halt(dt, 0.06); C.turnT = 0; C.pitchT = -0.3; S.str = 0.22 * Math.sin(Math.PI * t / 0.28); }      // sobbalzo
        else if (t < 2.3) {
          S.str = 0;
          if (!Bh.ph) { Bh.ph = 1; C.tz = DEPTH * 0.97; C.sp = 4.6; const rg = rangeAt(C.tz, true); C.tx = Bh.sx < 0 ? rg.x0 : rg.x1; C.ty = rg.y1 - R * 0.1; }
          if (runTo(dt) < 90 || t > 1.7) { halt(dt, 0.001); C.turnT = 0; C.pitchT = 0; }   // si ferma nell'angolo e ti guarda, fermo
          Bh.zk = 5;
        } else {
          if (Bh.ph < 3) { Bh.ph = 3; C.tz = DEPTH * 0.35; C.sp = 0.5; C.tx = VX + (C.x - VX) * 0.4; C.ty = VY + 20; }
          C.shx = 0; runTo(dt); C.turnT *= 0.4; S.eyeBigT = 1.12; S.browT = -0.5;                                         // torna, ancora guardingo
        }
        if (t > D) { S.str = 0; pickBehavior(); }
      } else if (Bh.kind === 'called') {
        C.turnT = 0; C.pitchT = t < 0.35 ? -0.25 : 0.06; S.eyeBigT = 1.16;
        if (t < 0.3) halt(dt, 0.002);                        // si blocca e si gira verso di te
        else {
          if (!Bh.ph) { Bh.ph = 1; C.tz = Bh.z1; Bh.zk = 4.5; C.vy -= 90; say('happy'); }   // balzetto in avanti
          C.vx += (C.tx - C.x) * 9 * dt; C.vy += (C.ty - C.y) * 9 * dt; halt(dt, 0.03);
        }
        if (t > 1.3) S.rollT = Bh.tilt * 0.2;
        if (t > D) pickBehavior();
      } else if (Bh.kind === 'listen') {
        // ascolta senza capire: ti guarda e ogni tanto piega la testa, come un cane
        C.vx += (C.tx - C.x) * 2.2 * dt; C.vy += (C.ty - C.y) * 2.2 * dt; halt(dt, 0.08); C.vy += Math.sin(time * 1.7) * 9 * dt; C.turnT = 0; C.pitchT = -0.06; S.eyeBigT = 1.06; Bh.next -= dt;
        if (Bh.next <= 0) {
          if (Bh.tl) { Bh.tl = 0; Bh.next = rnd(1.1, 3.4); }
          else { Bh.side = Math.random() < 0.75 ? -(Bh.side || (Math.random() < 0.5 ? 1 : -1)) : (Bh.side || 1); Bh.tl = Bh.side * rnd(0.26, 0.44); Bh.next = rnd(0.9, 2.3); if (Math.random() < 0.5) S.blinkT = BL; }
        }
        S.rollT = Bh.tl || 0; S.browT = Bh.tl ? -0.3 : 0;
        if (t > D || (talk < 0.25 && t > 2.5)) { listenAt = time; pickBehavior(); }
      }
    };
    // dopo uno scatto o un urto torna calmo
    const calmAfter = () => { setKind('drift', rnd(1.5, 4)); C.sp = rnd(0.18, 0.5); smallTarget(); };
    const enterOuch = () => { Bh.kind = 'ouch'; Bh.t = 0; Bh.dur = 1.15; S.blinkT = 0; self._play('bonk'); };

    // ---- incantesimi buffi: incendio (testa in fiamme), gelatina (si scioglie), accio (spiaccicato sul vetro)
    const FX = { incendio: 1, gelatina: 1, accio: 1, vieni: 1 };
    self._C = C; self._dr = () => drips; self._S = S;
    let flame = [], drips = [];
    Object.assign(S, { brow: 0, browT: 0, eyeBig: 1, eyeBigT: 1, melt: 0, mv: 0, fire: 0, spx: 1, spy: 1, vsx: 0, vsy: 0, eyeDy: 0, flash: 0, smear: null });
    const say = (m) => { try { if (self._say) self._say(m); } catch (e) {} };
    const spring = (k, c, dt) => {
      S.vsx += ((S.tsx - S.spx) * k - S.vsx * c) * dt; S.spx += S.vsx * dt;
      S.vsy += ((S.tsy - S.spy) * k - S.vsy * c) * dt; S.spy += S.vsy * dt;
    };
    const brake = (dt, k) => { const d = Math.pow(k, dt); C.vx *= d; C.vy *= d; C.x += C.vx * dt; C.y += C.vy * dt; };
    const goCenter = (dt) => {
      const tx = VX + (C.x - VX) * 0.25, ty = VY + 25, dx = tx - C.x, dy = ty - C.y;
      C.vx += dx * 6 * dt; C.vy += dy * 6 * dt; brake(dt, 0.03);
    };
    const toZ = (dt, z) => { C.vz += clamp((z - C.z) * 3, -420, 420) * dt; C.vz *= Math.pow(0.25, dt); C.z += C.vz * dt; };
    const headSpark = () => {
      const life = rnd(0.25, 0.6);
      return { x: C.x + rnd(-14, 14), y: C.y - R * 0.95, vx: rnd(-160, 160), vy: rnd(-240, -40), life: life, max: life, r: rnd(4, 9), warm: true };
    };
    const enterFx = (kind) => {
      if (kind === 'gelatina') { S.purpT = 1; S.gflash = 1; self._play('zap'); }
      Object.assign(S, { zg: null, gfloor: null, gfade: 1, cut: 0, mode: kind, t: 0, sayIn: 0.4, bx: C.x, by: C.y, bz: C.z, f1: 0, f2: 0, f3: 0, f4: 0, runT: 0, squint: 0, blinkT: 0, smile: false, tsx: 1, tsy: 1, tgt: null, stir: 0, ang: 0 });
      C.shx = 0; C.shy = 0; Bh.kind = 'face'; Bh.t = 0;
      C.vx = 0; C.vy = 0; C.vz = 0;   // niente velocita' congelata: evita lo scatto alla fine
    };
    const endFx = () => {
      Object.assign(S, { gfade: 1, gfloor: null, mode: 'normal', t: 0, browT: 0, eyeBigT: 1, squint: 0, melt: 0, mv: 0, eyeDy: 0, spx: 1, spy: 1, vsx: 0, vsy: 0, fire: 0, purpT: 0 });
      C.shx = 0; C.shy = 0; C.pitchT = 0; C.turnT = 0; drips = [];
      C.vx = 0; C.vy = 0; C.vz = 0; C.tx = C.x; C.ty = C.y; C.tz = C.z;
      calmAfter();
    };

    // ---- puntatore (mouse o dito)
    const toLogical = (e) => {
      const r = cv.getBoundingClientRect();
      const px = (e.clientX - r.left) * (cv.width / (r.width || 1));
      const py = (e.clientY - r.top) * (cv.height / (r.height || 1));
      return [(px - view.ox) / view.s, (py - view.oy) / view.s];
    };
    // il puntatore non guida piu' la creatura: il tocco serve solo a sbloccare l'audio
    const onMove = () => {};
    const onDown = () => { self._audio(); };
    const onUp = (e) => { if (e.pointerType !== 'mouse') { ptr.touch = false; ptr.active = false; } };
    const onLeave = () => { ptr.active = false; ptr.touch = false; };
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onLeave);
    cv.addEventListener('pointerleave', onLeave);
    self._unlisten = () => {
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onLeave);
      cv.removeEventListener('pointerleave', onLeave);
    };

    // ---- reazioni
    const enterCrucio = () => {
      S.mode = 'crucio'; S.t = 0; S.eyeBigT = 1; S.browT = 0; S.squint = 0; C.vx = 0; C.vy = 0; C.turn = 0; C.pitch = 0; S.blinkT = 0;
      self._play('lament');
    };
    const enterCiao = () => {
      S.mode = 'ciao'; S.t = 0; C.vx = 0; C.vy = 0; S.bx = C.x; S.by = C.y; S.smile = true; S.blinkT = 0;
      self._play('ciao');
    };
    const enterStop = () => {
      S.mode = 'stop'; S.t = 0; S.tint0 = S.tint; S.sq0 = S.squint; S.xe0 = S.xeye || 0; S.blinks = 0;
      self._play('stop');
    };
    const enterExplode = () => {
      S.mode = 'explode'; S.t = 0; exp = []; trail = []; spine = []; tongues = [];
      for (let i = 0; i < 270; i++) {
        const ang = Math.random() * Math.PI * 2, sp = rnd(114, 570), life = rnd(0.4, 2.0);
        exp.push({ x: C.x, y: C.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: life, max: life, r: rnd(9.5, 47.5) });
      }
      self._play('explode');
    };
    const spark = (warm) => {
      const life = rnd(0.2, 0.6);
      return { x: VX + rnd(-2.5, 2.5), y: 220 + rnd(-2.5, 2.5), vx: rnd(-4.75, 4.75), vy: rnd(6, 16), life: life, max: life, r: rnd(1.6, 6.3), warm: warm };
    };
    const expColor = (r) => {
      if (r > 0.6) { const t = (r - 0.6) / 0.4; return [255, lerp(179, 77, t), lerp(219, 0, t)]; }
      if (r > 0.25) { const t = (r - 0.25) / 0.35; return [lerp(0, 255, t), lerp(219, 161, t), lerp(255, 77, t)]; }
      return [255, 255, 255];
    };
    const bodyVisible = () => S.mode === 'normal' || S.mode === 'ciao' || !!FX[S.mode] || S.mode === 'crucio' || S.mode === 'stop' || (S.mode === 'match' && S.t >= 1);

    // ---- spina della fiamma
    const computeSpine = () => {
      const lung = (self.props && self.props.lunghezza != null) ? self.props.lunghezza : 2;
      const len = Math.min(380, (150 + Math.hypot(C.vx, C.vy) * 0.3) * lung);
      let pts = trail.map((p) => ({ x: p.x, y: p.y, z: p.z == null ? C.z : p.z }));
      if (pts.length === 0) pts.push({ x: C.x, y: C.y, z: C.z });
      if (pts.length < 2) pts.push({ x: pts[0].x, y: pts[0].y - 10, z: pts[0].z });
      const lens = () => { const out = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); out.push(l); tot += l; } return [out, tot]; };
      let [seg, total] = lens();
      if (total < len / 2) {
        const last = pts[pts.length - 1];
        pts.push({ x: last.x, y: last.y - (len / 2 - total), z: last.z });
        [seg, total] = lens();
      }
      const L = Math.min(total, len), N = 30, out = [];
      let k = 0, acc = 0;
      for (let j = 0; j < N; j++) {
        const target = L * j / (N - 1);
        while (k < seg.length - 1 && acc + seg[k] < target) { acc += seg[k]; k++; }
        const u = clamp((target - acc) / (seg[k] || 1e-6), 0, 1);
        out.push({ x: lerp(pts[k].x, pts[k + 1].x, u), y: lerp(pts[k].y, pts[k + 1].y, u), z: lerp(pts[k].z, pts[k + 1].z, u), nx: 0, ny: 0 });
      }
      for (let i = 0; i < N; i++) {
        const a = out[Math.max(0, i - 1)], b = out[Math.min(N - 1, i + 1)];
        let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        out[i].nx = -ty; out[i].ny = tx;
      }
      return out;
    };

    // spina generica da una scia (usata per le fiamme degli occhi), stessa logica del corpo
    const spineFrom = (tr, len, N) => {
      const pts = tr.map((p) => ({ x: p.x, y: p.y }));
      if (pts.length === 0) return [];
      if (pts.length < 2) pts.push({ x: pts[0].x, y: pts[0].y - 10 });
      const lens = () => { const out = []; let tot = 0; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); out.push(l); tot += l; } return [out, tot]; };
      let [seg, total] = lens();
      if (total < len / 2) { const last = pts[pts.length - 1]; pts.push({ x: last.x, y: last.y - (len / 2 - total) }); [seg, total] = lens(); }
      const L = Math.min(total, len), out = [];
      let k = 0, acc = 0;
      for (let j = 0; j < N; j++) {
        const target = L * j / (N - 1);
        while (k < seg.length - 1 && acc + seg[k] < target) { acc += seg[k]; k++; }
        const u = clamp((target - acc) / (seg[k] || 1e-6), 0, 1);
        out.push({ x: lerp(pts[k].x, pts[k + 1].x, u), y: lerp(pts[k].y, pts[k + 1].y, u), nx: 0, ny: 0 });
      }
      for (let i = 0; i < N; i++) {
        const a = out[Math.max(0, i - 1)], b = out[Math.min(N - 1, i + 1)];
        let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        out[i].nx = -ty; out[i].ny = tx;
      }
      return out;
    };

    // ---- step(dt): logica
    const step = (dt) => {
      time += dt; S.t += dt; S.dt = dt;
      const f60 = dt * 60;
      const sN = scaleAt(C.z), WL = VX - VX / sN + 4, WR = VX + VX / sN - 4, WT = VY - VY / sN + 4;

      // reazioni dai Tweaks: "saluta" e "finite" scattano ad ogni cambio, "crucio" e' un interruttore
      const PP = self.props || {};
      if (!!PP.saluta !== prevSaluta) { prevSaluta = !!PP.saluta; self._ciaoCmd = true; }
      if (!!PP.finite !== prevStopP) { prevStopP = !!PP.finite; self._stopCmd = true; }
      // incantesimi dai Tweaks: scattano ad ogni cambio dell'interruttore
      for (const k of ['incendio', 'gelatina', 'accio', 'vieni']) if (!!PP[k] !== prevFx[k]) { prevFx[k] = !!PP[k]; self._fxCmd = k; self._audio(); }

      // crucio: parte solo quando la proprieta' passa da falso a vero
      const cru = !!self._crucio || !!PP.crucio;
      if (cru && !prevCrucio && S.mode === 'normal') enterCrucio();
      prevCrucio = cru;
      // FINITE (Finite Incantatem): annulla l'incantesimo in corso
      if (self._stopCmd) {
        self._stopCmd = false;
        if (S.mode === 'crucio') enterStop();
        else if (S.mode === 'incendio' && S.t < 7.2) { S.t = 7.2; S.cut = 1; S.sparkle = 1; self._play('stop'); }   // il fuoco si spegne subito
        else if (S.mode === 'gelatina' && S.t < 7.5) { S.t = 7.5; S.cut = 1; S.sparkle = 1; self._play('stop'); }  // si ricompone subito
        else if (S.mode === 'accio' || S.mode === 'vieni') {
          // anche "accio" e "vieni qui" si interrompono: torna subito normale
          Object.assign(S, { stir: 0, svx: 0, svy: 0, lobes: null, fing: null, ftr: null, fph: null, smile: false, tgt: null, ang: 0, sparkle: 1 });
          self._play('stop'); endFx();
        }
        else if (S.mode === 'ciao') { S.sparkle = 1; self._play('stop'); }
        else if (S.mode === 'normal' && Bh.kind === 'sleep') startWake('noise');
        else if (S.mode === 'normal' && Bh.kind !== 'ouch') { calmAfter(); self._play('stop'); } // se non soffre: si calma
      }
      if (self._ciaoCmd) { self._ciaoCmd = false; if (S.mode === 'normal') { if (Bh.kind === 'sleep' && thr < 0) startWake('ciao'); else { S.eyeBigT = 1; S.squint = 0; C.shx = 0; enterCiao(); } } }
      if (self._crucioCmd) { self._crucioCmd = false; if (S.mode === 'normal') enterCrucio(); }
      if (self._fxCmd) { const k = self._fxCmd; self._fxCmd = null; if (S.mode === 'normal') enterFx(k); }

      S.pulse = 1; S.rollT = 0;
      if (S.mode === 'normal') {
        // comportamento casuale: si guarda in giro, mira e va, guarda te, gironzola
        Bh.t += dt;
        const dx = C.tx - C.x, dy = C.ty - C.y, d = Math.max(1, Math.hypot(dx, dy));
        talk = Math.max(0, talk - dt * 0.35);
        if (wantNap > 0 && calm()) { if (time - wantNap < 15) self._sleepNow(); wantNap = -99; }
        if (talk > 2.1 && time - listenAt > (Bh.rest || 6) && calm() && /drift|scurry|look|corner|freeze|aim|go|dash|face|behind/.test(Bh.kind)) {
          setKind('listen', rnd(8, 17)); Bh.next = rnd(0.6, 1.8); Bh.tl = 0; Bh.rest = rnd(4, 10); C.tz = rnd(0, DEPTH * 0.12); Bh.zk = 2.2; C.tx = VX + (C.x - VX) * 0.5; C.ty = VY + rnd(-10, 25);
        }
        if (self._sleepAfter > 0 && time - lastAct > self._sleepAfter + 14 && calm() && !LIFE[Bh.kind]) goSleep();
        if (LIFE[Bh.kind]) life(dt);
        else if (Bh.kind === 'ouch') {
          // ha sbattuto: strizza gli occhi e si scrolla, poi li riapre
          const t = Bh.t, D = Bh.dur, k = Math.max(0, 1 - t / D);
          const damp = Math.pow(0.02, dt); C.vx *= damp; C.vy *= damp; C.vz *= damp;
          C.shx = Math.sin(t * 38) * 9 * Math.pow(k, 1.4);
          C.shy = Math.sin(t * 23 + 1) * 3 * Math.pow(k, 1.4);
          C.turnT = Math.sin(t * 26) * 0.8 * k; C.pitchT = 0;
          S.squint = t < D - 0.3 ? 1 : Math.max(0, (D - t) / 0.3);
          if (t >= D) { C.shx = 0; C.shy = 0; S.squint = 0; calmAfter(); }
        } else if (Bh.kind === 'go' || Bh.kind === 'drift' || Bh.kind === 'dash' || Bh.kind === 'bump') {
          const acc = 650 * C.sp * Math.min(1, d / 140) * (Bh.kind === 'bump' ? 1.6 : 1);
          C.vx += dx / d * acc * dt; C.vy += dy / d * acc * dt;
          const damp = Math.pow(0.2, dt); C.vx *= damp; C.vy *= damp;
          C.turnT = clamp(C.vx / 300, -1, 1); C.pitchT = clamp(C.vy / 300, -1, 1);
          if (Bh.kind === 'drift') { if (d < 20) smallTarget(); if (Bh.t >= Bh.dur) pickBehavior(); }
          else if (Bh.kind === 'dash') { if (Bh.t >= Bh.dur || d < 25) calmAfter(); }
          else if (Bh.kind === 'bump') { if (Bh.t > 3) pickBehavior(); }
          else if (d < 25 || Bh.t > 8) pickBehavior();
        } else {
          // fermo (frena dolcemente) mentre guarda
          const damp = Math.pow(0.03, dt); C.vx *= damp; C.vy *= damp;
          if (Bh.kind === 'aim') {
            C.turnT = clamp(dx / 220, -0.95, 0.95); C.pitchT = clamp(dy / 220, -0.8, 0.8);
            if (Bh.t >= Bh.dur) { Bh.kind = 'go'; Bh.t = 0; }
          } else if (Bh.kind === 'look') {
            Bh.next -= dt;
            if (Bh.next <= 0) { C.turnT = rnd(-0.95, 0.95); C.pitchT = rnd(-0.6, 0.6); Bh.next = rnd(0.5, 1.3); }
            if (Bh.t >= Bh.dur) pickBehavior();
          } else if (Bh.kind === 'behind') {
            C.turnT = Bh.dir * 3.3; C.pitchT = 0;
            if (Bh.t >= Bh.dur) pickBehavior();
          } else {
            // guarda verso di te
            C.turnT = 0; C.pitchT = 0;
            if (Bh.t >= Bh.dur) pickBehavior();
          }
        }
        // fuori dagli urti voluti non resta mai addosso alle pareti: viene spinto dolcemente verso l'interno
        if (Bh.kind !== 'bump' && Bh.kind !== 'ouch') {
          const rc = rangeAt(C.z, true);
          if (C.x < rc.x0) C.vx += (rc.x0 - C.x) * 10 * dt; else if (C.x > rc.x1) C.vx -= (C.x - rc.x1) * 10 * dt;
          if (C.y < rc.y0) C.vy += (rc.y0 - C.y) * 10 * dt; else if (C.y > rc.y1) C.vy -= (C.y - rc.y1) * 10 * dt;
        }
        C.x += C.vx * dt; C.y += C.vy * dt;
        // movimento in profondita' verso C.tz, morbido
        { const zk = LIFE[Bh.kind] ? (Bh.zk || 1) : 1; C.vz += clamp((C.tz - C.z) * 2.2 * zk, -320 * zk, 320 * zk) * dt; C.vz *= Math.pow(0.25 / zk, dt); }
        C.z += C.vz * dt;
        const hitWall = box();
        if (Bh.kind === 'bump' && hitWall && hitWall !== 'bottom') enterOuch();
      } else if (S.mode === 'crucio') {
        C.vx = 0; C.vy = 0;
        const t = S.t, ax = 1.3 + 2.5 * t, ay = 0.65 + 1.25 * t;
        const rgc = rangeAt(C.z);
        C.x = clamp(C.x + rnd(-ax, ax) * f60, rgc.x0, rgc.x1);
        C.y = clamp(C.y + rnd(-ay, ay) * f60, rgc.y0, rgc.y1);
        S.tint = Math.min(1, t / 5); S.squint = Math.pow(Math.min(1, t / 2.6), 1.3); // si chiudono piano piano
        // poi il ciglio chiuso si apre in due ">  <" strizzati: pieni da 1.3 secondi prima dell'esplosione
        S.xeye = smoothst(2.5, 3.7, t);
        S.pulse = 1 + 0.06 * Math.sin(60 * t);
        if (t >= 5) enterExplode();
      } else if (S.mode === 'stop') {
        C.vx = 0; C.vy = 0;
        const k = Math.max(0, 1 - S.t / 2);
        S.tint = S.tint0 * k; S.squint = S.sq0 * k; S.xeye = (S.xe0 || 0) * Math.max(0, 1 - S.t / 0.9);
        if (S.blinks === 0 && S.t >= 0.6) { S.blinkT = BL; S.blinks = 1; }
        else if (S.blinks === 1 && S.t >= 1.3) { S.blinkT = BL; S.blinks = 2; }
        if (S.t >= 2) { S.mode = 'normal'; S.t = 0; S.tint = 0; S.squint = 0; pickBehavior(); }
      } else if (S.mode === 'ciao') {
        // saluto: occhi sorridenti, ondeggia per 3 secondi attorno al punto di partenza
        const t = S.t;
        const env = Math.sin(Math.min(1, t / 0.55) * Math.PI / 2);
        const fade = clamp(1 - Math.max(0, t - 2.35) / 0.65, 0, 1);
        const nx = S.bx + Math.sin(t * Math.PI * 1.65) * 36 * env * fade;
        const ny = S.by + Math.sin(t * Math.PI * 3.3) * 4 * env * fade;
        C.vx = dt > 0 ? (nx - C.x) / dt : 0; C.vy = dt > 0 ? (ny - C.y) / dt : 0;
        C.x = nx; C.y = ny;
        if (t >= 3) { S.mode = 'normal'; S.t = 0; S.smile = false; C.x = S.bx; C.y = S.by; C.vx = 0; C.vy = 0; pickBehavior(); }
      } else if (S.mode === 'incendio') {
        // INCENDIO: una scintilla gli accende la testa, la guarda, corre in giro preoccupato, poi ti guarda male
        const t = S.t;
        S.sayIn -= dt;
        if (t < 1.4) {
          // si accorge del fuoco e intanto arretra un po'
          brake(dt, 0.04); toZ(dt, Math.max(S.bz, DEPTH * 0.4)); box();
          C.pitchT = -1.35 * smoothst(0.05, 0.45, t); C.turnT = 0.12 * Math.sin(t * 4);
          S.eyeBigT = 1.2; S.browT = -0.6 * smoothst(0.1, 0.5, t);
          S.fire = 0.4 + 0.45 * smoothst(0.1, 0.8, t);
          if (!S.f1) { S.f1 = 1; self._play('ignite'); S.hflash = 1; for (let i = 0; i < 45; i++) sparks.push(headSpark()); }
          S.hflash = Math.max(0, (S.hflash || 0) - dt * 2.5);
          if (t > 0.95 && !S.f2) { S.f2 = 1; say('worry'); S.sayIn = 0.5; }
        } else if (t < 7.2) {
          S.fire = Math.min(1, S.fire + dt * 1.3);
          S.browT = -1; S.eyeBigT = 1.15;
          S.runT -= dt;
          if (S.runT <= 0 || Math.hypot(C.tx - C.x, C.ty - C.y) < 40) {
            // nel panico: sempre un po' indietro, avanti e indietro in profondita' e da una parte all'altra
            S.side = -(S.side || (Math.random() < 0.5 ? 1 : -1));
            C.tz = C.z < DEPTH * 0.7 ? rnd(DEPTH * 0.78, DEPTH) : rnd(DEPTH * 0.3, DEPTH * 0.5);
            // niente urti: il punto d'arrivo sta ben dentro la scatola sia alla profondita' di partenza
            // sia a quella d'arrivo (la piu' vicina e' la piu' stretta), con margine verso il centro
            const rg = rangeAt(Math.min(C.z, C.tz), true);
            // spazio in alto per le fiamme sulla testa: il fuoco non deve arrivare al bordo
            const fy0 = Math.min(rg.y1, rg.y0 + R * 0.75);
            const half = Math.max(0, (rg.x1 - rg.x0) / 2);
            C.tx = VX + S.side * half * rnd(0.55, 0.95); C.ty = rnd(fy0, Math.max(fy0, rg.y1));
            S.runT = rnd(0.45, 0.75);
          }
          const dx = C.tx - C.x, dy = C.ty - C.y, d = Math.max(1, Math.hypot(dx, dy)), ac = 3000 * Math.min(1, d / 120);
          C.vx += dx / d * ac * dt; C.vy += dy / d * ac * dt;
          brake(dt, 0.12);
          C.vz += clamp((C.tz - C.z) * 9, -1800, 1800) * dt; C.vz *= Math.pow(0.12, dt); C.z += C.vz * dt;
          // se si avvicina troppo a una parete viene richiamato verso l'interno prima di toccarla
          const rc = rangeAt(C.z, true), mg = R * 0.4;
          if (C.x < rc.x0 + mg) C.vx += (rc.x0 + mg - C.x) * 40 * dt; else if (C.x > rc.x1 - mg) C.vx -= (C.x - rc.x1 + mg) * 40 * dt;
          if (C.y < rc.y0 + mg + R * 0.6) C.vy += (rc.y0 + mg + R * 0.6 - C.y) * 40 * dt; else if (C.y > rc.y1 - mg) C.vy -= (C.y - rc.y1 + mg) * 40 * dt;
          C.x = clamp(C.x, rc.x0, Math.max(rc.x0, rc.x1)); C.y = clamp(C.y, rc.y0, Math.max(rc.y0, rc.y1));
          C.z = clamp(C.z, 0, DEPTH);
          // si gira di continuo di qua e di la', nel panico
          C.turnT = clamp(C.vx / 220 + Math.sin(time * 7.3) * 0.45, -1, 1); C.pitchT = clamp(C.vy / 300, -0.8, 0.8) - 0.25 + Math.sin(time * 5.1) * 0.15;
          if (S.sayIn <= 0) { say('worry'); S.sayIn = rnd(0.45, 0.8); }
        } else if (t < 8.3) {
          // il fuoco si spegne in uno sbuffo di fumo
          goCenter(dt); toZ(dt, 50); box();
          C.turnT = 0; C.pitchT = -0.8 * (1 - smoothst(7.7, 8.3, t));
          S.browT = -0.3; S.eyeBigT = 1;
          S.fire = Math.max(0, S.fire - dt * 3);
          if (!S.f3) {
            S.f3 = 1; self._play('puff');
            for (let i = 0; i < 26; i++) flame.push({ smoke: 1, z: C.z, x: C.x + rnd(-30, 30), y: C.y - R * 0.8 + rnd(-15, 15), vx: rnd(-40, 40), vy: rnd(-90, -30), age: 0, life: rnd(1.0, 1.8), r: R * rnd(0.18, 0.3), seed: Math.random() * 100 });
          }
        } else if (S.cut && t < 9.0) {
          // spento dal Finite: sollevato, sbatte gli occhi
          goCenter(dt); toZ(dt, 40); box(); C.turnT = 0; C.pitchT = 0; S.browT = -0.2; S.eyeBigT = 1;
          if (!S.f4) { S.f4 = 1; S.blinkT = BL; }
        } else if (S.cut) { S.cut = 0; endFx();
        } else if (t < 11.2) {
          // ti guarda male, borbotta e scuote la testa
          goCenter(dt); toZ(dt, 30); box();
          C.turnT = 0; C.pitchT = 0; S.browT = 1; S.eyeBigT = 0.95; S.squint = 0.3;
          if (S.sayIn <= 0) { say('angry'); S.sayIn = rnd(0.75, 1.05); S.nod = 0.35; }
          S.nod = Math.max(0, (S.nod || 0) - dt);
          C.shx = Math.sin(t * 26) * 7 * (S.nod / 0.35);
        } else endFx();
      } else if (S.mode === 'gelatina') {
        // GELATINA: si scioglie imbarazzato fino a restare solo gli occhi, poi si ricompone a molla
        // si scioglie li' dove sta: la pozza e' appena sotto di lui, non sul fondo
        if (S.gfloor == null) S.gfloor = S.by + R * 0.95;
        const t = S.t, floorY = S.gfloor;
        S.sayIn -= dt;
        C.vx = 0; C.vy = 0;
        if (t < 0.25) {
          C.pitchT = 0.55; S.eyeBigT = 1.22; S.browT = -0.6;
          if (!S.f1) { S.f1 = 1; self._play('blub'); }
        } else if (t < 6.2) {
          const k = smoothst(-0.4, 6.2, t);
          S.melt = k;
          const g = Math.floor((t - 0.25) / 0.85);
          C.turnT = g % 3 === 2 ? 0 : (g % 2 ? 0.6 : -0.6); C.pitchT = 0.1;
          S.browT = g % 2 ? -0.85 : 0.65; S.eyeBigT = 1.05;
          // colano gocce dense che restano attaccate con un filo, come miele (o un gelato al sole)
          if (Math.random() < dt * 11 * Math.min(1, 0.25 + k * 5) && drips.filter((q) => !q.bubble && q.st === 0).length < 12) {
            drips.push({ rel: rnd(-0.85, 0.85), y: null, vy: rnd(14, 26), r: R * rnd(0.12, 0.21), age: 0, st: 0, th: 1, brk: R * rnd(1.0, 2.6), ph: Math.random() * 6 });
          }
          if (S.sayIn <= 0) { say('whine'); S.sayIn = rnd(0.9, 1.4); }
        } else if (t < 7.5) {
          // tutto sciolto: restano gli occhi sopra la pozza, che fa qualche bolla
          S.melt = 1; C.turnT = 0; C.pitchT = 0.15; S.browT = 0.75; S.eyeBigT = 1;
          if (Math.random() < dt * 5) {
            drips.push({ bubble: 1, x: C.x + rnd(-1.1, 1.1) * R, y: floorY - 4, vy: -rnd(30, 60), r: R * rnd(0.05, 0.09), age: 0, life: rnd(0.35, 0.6) });
            if (Math.random() < 0.6) self._play('blub');
          }
        } else if (t < 8.6) {
          // si dissolve del tutto: pozza, gocce e occhi svaniscono
          S.gfade = 1 - smoothst(7.5, 8.5, t);
          if (!S.f4) { S.f4 = 1; self._play('puff'); }
        } else if (t < 8.8) {
          // sparito: pronto a tornare
          S.gfade = 0; S.melt = 1; drips = [];
        } else if (t < 12.4) {
          // ritorna in 2 secondi: riappare e si ricompone a molla (non e' un video al contrario)
          if (!S.f2) { S.f2 = 1; S.mv = -1.6; self._play('plop'); }
          S.gfade = smoothst(8.8, 10.8, t);
          if (t > 9.4) { S.mv += (-S.melt * 170 - S.mv * 6.5) * dt; S.melt += S.mv * dt; S.melt = Math.max(-0.45, S.melt); }
          C.pitchT = 0; C.turnT = 0; S.eyeBigT = t < 10.4 ? 1.2 : 1;
          if (S.cut) { C.shx = 0; S.squint = 0; S.browT = -0.2; if (t > 10.9) { S.cut = 0; S.melt = 0; S.gfade = 1; endFx(); } }
          else {
            if (t > 10.9 && t < 11.7) { C.shx = Math.sin(t * 40) * 9 * (11.7 - t) / 0.8; S.squint = 0.9; } else { C.shx = 0; S.squint = t > 11.7 ? 0.3 : 0; }
            S.browT = t > 11.7 ? 0.9 : 0;
            if (t > 11.8 && !S.f3) { S.f3 = 1; say('angry'); }
          }
        } else endFx();
        if (S.mode === 'gelatina') {
          const m = clamp(S.melt, 0, 1);
          // resta sospeso mentre cola (i fili si allungano), scende a terra solo alla fine
          C.y = S.by + (floorY - R * 0.95 - S.by) * Math.pow(m, 2.4) + Math.min(0, S.melt) * R * 0.35;
          S.eyeDy = R * 0.6 * m;
        }
      } else if (S.mode === 'accio') {
        // ACCIO: viene tirato contro il vetro davanti, ci si spiaccica, cola un po', si stacca come gomma
        // sul vetro diventa grande il doppio di com'era, ma il corpo (con lo schiacciamento) resta SEMPRE dentro lo schermo
        const EB = 1.0;    // mezza altezza della parte luminosa del corpo (con le fiammelle in cima), in R
        if (S.zg == null) {
          const kWant = 2 * scaleAt(S.bz), kFit = Math.min((LH / 2 - 8 - IN) / (R * EB * 1.12), (LW / 2 - 8 - IN) / (R * EB * 1.55));
          S.zg = FOC / Math.min(kWant, kFit * 1.15) - FOC;   // un pochino piu' grande: il bagliore esterno sfuma nei bordi
        }
        const t = S.t, Zg = S.zg;
        S.sayIn -= dt;
        S.flash = Math.max(0, S.flash - dt * 3);
        if (t < 0.3) {
          if (!S.f1) { S.f1 = 1; self._play('whoosh'); }
          const k = Math.pow(smoothst(0, 0.3, t), 2);
          C.z = S.bz + (Zg - S.bz) * k; C.x = S.bx + (VX + (S.bx - VX) * 0.3 - S.bx) * k; C.y = S.by + (VY - S.by) * k;
          S.eyeBigT = 1.3; S.browT = -0.8; C.turnT = 0; C.pitchT = 0;
          S.tsx = 0.9; S.tsy = 1.06; spring(260, 14, dt);
        } else if (t < 2.7) {
          if (!S.f2) { S.f2 = 1; self._play('splat'); S.flash = 1; S.vsx = 7; S.vsy = 5; S.smear = { x: C.x, y0: C.y, y1: C.y, z: Zg, a: 1 }; }
          C.z = Zg;
          S.tsx = 1.38; S.tsy = 1.0; spring(240, 9, dt);
          C.y += 30 * dt * smoothst(0.5, 1.1, t);   // cola un po' (il limite in basso lo mette fitAccio)
          S.smear.y1 = C.y;
          S.squint = 0.4; S.eyeBigT = 1.15; S.browT = -0.3;
          if (t > 1.5 && !S.f3) { S.f3 = 1; say('whine'); }
        } else if (t < 3.5) {
          // si stacca: plop, rimbalzo gommoso e torna indietro nel box
          if (!S.f4) { S.f4 = 1; self._play('plop'); S.vsx = -6; S.vsy = -5; }
          S.tsx = 1; S.tsy = 1; spring(230, 5.5, dt);
          // torna indietro abbastanza da diventare grande la meta' di quando era spiaccicato sul vetro
          const zBack = Math.min(DEPTH * 0.98, FOC / (scaleAt(Zg) * 0.5) - FOC);   // (fino in fondo al box al massimo)
          C.z = Zg + (zBack - Zg) * smoothst(2.7, 3.45, t);
          S.squint = 0; S.eyeBigT = 1.2; S.browT = 0;
        } else if (t < 4.5) {
          // si scrolla
          spring(230, 8, dt);
          const k = 1 - (t - 3.5);
          C.shx = Math.sin(t * 38) * 10 * Math.pow(k, 1.3); C.shy = Math.sin(t * 23 + 1) * 3 * k;
          C.turnT = Math.sin(t * 26) * 0.7 * k; S.squint = 0.95;
        } else if (t < 6.4) {
          // ti guarda storto e borbotta
          C.shx = 0; C.shy = 0; C.turnT = 0; S.squint = 0.3; S.browT = 1; S.eyeBigT = 1;
          if (S.sayIn <= 0) { say('angry'); S.sayIn = rnd(0.8, 1.1); }
        } else endFx();
        if (S.mode === 'accio') {
          // mai fuori dai bordi: se con lo schiacciamento sarebbe troppo grande arretra un poco, poi lo tiene dentro
          // in volo la scia e le fiammelle salgono piu' in alto: margine piu' largo
          const fly = 1 + 0.15 * smoothst(0, 0.12, t) * (1 - smoothst(0.3, 0.45, t));
          const hx = R * EB * Math.max(1, S.spx), hy = R * EB * Math.max(1, S.spy) * fly;
          const sMax = 1.15 * Math.min((LH / 2 - 6 - IN) / hy, (LW / 2 - 6 - IN) / hx);
          if (scaleAt(C.z) > sMax) C.z = FOC / sMax - FOC;
          const sC = scaleAt(C.z), lx = Math.max(0, (LW / 2 - 6 - IN * 0.5) / sC - hx), ly = Math.max(0, (LH / 2 - 6 - IN * 0.5) / sC - hy);
          C.x = clamp(C.x, VX - lx, VX + lx); C.y = clamp(C.y, VY - ly, VY + ly);
          if (S.smear) { S.smear.x = clamp(S.smear.x, VX - lx, VX + lx); S.smear.y1 = Math.min(S.smear.y1, C.y); S.smear.z = Math.max(S.smear.z, C.z); }
        }
        if (S.smear && S.mode === 'accio' && t > 2.7) S.smear.a = Math.max(0, S.smear.a - dt * 0.6);
      } else if (S.mode === 'vieni') {
        const t = S.t;
        S.sayIn -= dt;
        if (t < 0.55) {
          // sente: guarda verso destra
          brake(dt, 0.04); box();
          C.turnT = 0.95 * smoothst(0, 0.25, t); C.pitchT = 0; S.eyeBigT = 1.12;
          if (t > 0.12 && !S.f1) { S.f1 = 1; say('happy'); }
        } else if (t < 0.8) {
          // poi torna a guardare avanti, come al solito
          brake(dt, 0.04); box();
          C.turnT = 0; S.eyeBigT = 1;
        } else if (!S.f2) {
          // si rigira e va piano piano sul lato destro, davanti
          C.turnT = 0.75; C.pitchT = 0.05;
          if (!S.tgt) {
            // sempre lo stesso punto: lato destro, davanti, a meta' altezza
            // abbastanza in profondita' da stare davvero sul lato destro anche se la creatura e' grande o lo schermo stretto
            // (centro ad almeno il 70% della larghezza dello schermo)
            const MCv = R * BODY * 1.05, sReq = 0.3 * LW / MCv;
            // verso il fondo del box: li' c'e' la mano che lo gratta
            const tz0 = clamp(Math.max(FOC / Math.min(1, sReq) - FOC, DEPTH * 0.72), Math.max(60, zMinFor(BODY * 1.1)), DEPTH * 0.85);
            // se c'e' l'angolo coperto (app/sito), scelgo un punto sul lato destro che non ci finisca dentro
            const blocked = (x, y, z) => typeof inZone === 'function' && inZone(x, y, z);
            for (const zz of [tz0, tz0 + 80, tz0 + 160, tz0 + 260]) {
              const tz = clamp(zz, 60, DEPTH * 0.8), rg = rangeAt(tz, true);
              for (const yy of [VY + 10, (VY + 10 + rg.y1) / 2, rg.y1, (VY + rg.y0) / 2, rg.y0]) {
                const y = clamp(yy, rg.y0, Math.max(rg.y0, rg.y1));
                if (!S.tgt) S.tgt = { x: rg.x1, y: y, z: tz };
                if (!blocked(rg.x1, y, tz)) { S.tgt = { x: rg.x1, y: y, z: tz }; break; }
              }
              if (!blocked(S.tgt.x, S.tgt.y, S.tgt.z)) break;
            }
            S.walk0 = t;
          }
          const dx = S.tgt.x - C.x, dy = S.tgt.y - C.y, d = Math.max(1, Math.hypot(dx, dy));
          const sp = Math.max(45, Math.min(110, d / 3.5)) * Math.min(1, d / 50);   // piano piano, ma ci arriva sempre
          C.vx += (dx / d * sp - C.vx) * Math.min(1, dt * 2); C.vy += (dy / d * sp - C.vy) * Math.min(1, dt * 2);
          C.x += C.vx * dt; C.y += C.vy * dt;
          C.z += (S.tgt.z - C.z) * Math.min(1, dt * 1.2);
          // ci arriva sempre; se qualcosa lo trattiene (es. l'angolo coperto) dopo 8 secondi si ferma dov'e'
          const late = t - (S.walk0 || t) > 8;
          if ((d < 6 && Math.abs(S.tgt.z - C.z) < 8) || late) { S.f2 = 1; S.t0 = t; S.cx = C.x; S.cy = C.y; C.vx = 0; C.vy = 0; self._play('purr'); S.sayIn = 0.9; }
        } else {
          const u = t - S.t0;
          if (u < 7) {
            // grattatina: come se lo mescolassi per 5 secondi, poi in 2 secondi rallenta
            // tutto rimescolato in modo caotico: corpo, forma e anche gli occhi, ognuno per conto suo
            const k = u < 5 ? 1 : 1 - smoothst(5, 7, u), tt = time;
            S.stir = k;
            const ST = (self.props && self.props.mescola) || 'mercurio';
            S.mst = ST;
            if (ST === 'frullato') {
              // FRULLATO: scossoni rapidi e irregolari, la gelatina trema e rimbalza
              S.svx = (S.svx || 0) + (rnd(-1, 1) * 16000 * k + (S.cx - C.x) * 420 - (S.svx || 0) * 13) * dt;
              S.svy = (S.svy || 0) + (rnd(-1, 1) * 13000 * k + (S.cy - C.y) * 420 - (S.svy || 0) * 13) * dt;
              C.x += S.svx * dt; C.y += S.svy * dt;
              S.spx = 1 + 0.22 * Math.sin(tt * 55) * k + (n1(tt * 9) - 0.5) * 0.2 * k;
              S.spy = 1 - 0.22 * Math.sin(tt * 55 + 0.7) * k + (n1(tt * 9.4 + 3) - 0.5) * 0.2 * k;
            } else {
              // VORTICE (veloce, turbolento) o OLIO (si divide in gocce che si inseguono)
              const fast = ST !== 'olio';
              S.hang = (S.hang || 0) + dt * (fast ? 13 + 7 * (n1(tt * 1.3) - 0.5) : 6.5) * (n1(tt * 0.5 + 4) > 0.25 ? 1 : -1);
              const F = fast ? 4200 : 1500, horiz = ST === 'mercurio';
              const fx = (horiz ? Math.cos(S.fph ? S.fph[1] : tt * 10) * 3600 : Math.cos(S.hang) * F) * k + (n1(tt * 6 + 1) - 0.5) * F * (horiz ? 0.4 : 0.9) * k;
              const fy = (horiz ? 0 : Math.sin(S.hang) * F * 0.75) * k + (n1(tt * 6.3 + 8) - 0.5) * F * (horiz ? 0.25 : 0.7) * k;
              S.svx = (S.svx || 0) + (fx + (S.cx - C.x) * 160 - (S.svx || 0) * 9) * dt;
              S.svy = (S.svy || 0) + (fy + (S.cy - C.y) * 160 - (S.svy || 0) * 9) * dt;
              C.x += S.svx * dt; C.y += S.svy * dt;
              S.tsx = 1 + clamp(Math.abs(S.svx) / 1200, 0, 0.35) - clamp(Math.abs(S.svy) / 2400, 0, 0.15); S.tsy = 1 + clamp(Math.abs(S.svy) / 1200, 0, 0.3) - clamp(Math.abs(S.svx) / 2400, 0, 0.15);
              spring(260, 10, dt);
            }
            C.vx = S.svx; C.vy = S.svy;
            // mercurio: 2-3 dita passano nel corpo; il corpo si rompe in gocce che si respingono dalle dita
            // e poi si riattaccano tra loro
            if (ST === 'mercurio') {
              const nF = 2 + smoothst(0.4, 0.6, n1(tt * 0.4 + 9));
              // all'inizio le tre dita passano da sinistra a destra, dritte, e lo tagliano in tre fette
              const cutK = 0, sw = 0;
              const cutY = [-0.27, 0.27, 0.78];
              // ogni dito ha il suo ritmo, che cambia di continuo: tagli veloci e irregolari
              S.fph = S.fph || [rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)];
              for (let i = 0; i < 3; i++) S.fph[i] += dt * (10 + 7 * n1(tt * 0.9 + i * 4)) * (1 + 0.6 * (n1(tt * 2.7 + i) - 0.5));
              S.fing = [0, 1, 2].map((i) => {
                // avanti e indietro in orizzontale, a velocita', ampiezza e altezza sempre diverse
                const ph = S.fph[i];
                const fx0 = Math.sin(ph) * R * (0.85 + 0.7 * n1(tt * 1.7 + i * 2)), fy0 = R * cutY[i] * 0.9 + (n1(tt * 2.6 + i * 3) - 0.5) * R * 0.5;
                const cx = R * (-1.5 + 3.0 * sw) - i * R * 0.12, cy = R * cutY[i];
                return { x: cx + (fx0 - cx) * (1 - cutK), y: cy + (fy0 - cy) * (1 - cutK), w: u < 0.05 ? 0 : 1 };
              });
              for (const f of S.fing) { f.tr = f.tr || []; }
              S.ftr = S.ftr || [[], [], []];
              S.fing.forEach((f, i) => { S.ftr[i].unshift([C.x + f.x, C.y + f.y]); if (S.ftr[i].length > 14) S.ftr[i].pop(); });
              // si rompe e si ricompone: le gocce si separano quando le dita le tagliano, poi si attraggono
              const split = smoothst(0.25, 0.65, n1(tt * 1.4 + 2)) * k;
              S.lobA = (S.lobA || 0) + dt * 7;
              // tre fette (sopra, centro, sotto) che le dita separano e spostano nel verso del taglio
              const sp = smoothst(0.15, 0.85, u) * k, shear = R * 0.18 * sp;
              const cutL = [[-shear * 0.6, -R * 0.42 * sp], [shear, 0], [-shear * 0.3, R * 0.42 * sp]];
              S.lobes = [0, 1, 2].map((L) => {
                const ph = (S.fph ? S.fph[L] : tt * 10) - 0.5, through = 1 - Math.abs(Math.sin(ph + 0.5));   // 1 = dito al centro
                const sep = smoothst(0.1, 0.8, through) * k;
                const cross = Math.sin((S.fph ? S.fph[(L + 1) % 3] : tt) * 0.45 + L * 2.1);
                let ox = Math.sin(ph) * R * 0.45 * k, oy = (L - 1) * R * 0.3 * sep * Math.cos(ph * 0.3) + cross * R * 0.38 * k + (n1(tt * 4 + L * 5) - 0.5) * R * 0.16 * k;
                // spinta via dalle dita
                for (const f of S.fing) { const dx = ox - f.x, dy = oy - f.y, d = Math.hypot(dx, dy) + 1; if (d < R * 0.5) { ox += dx / d * (R * 0.5 - d) * 0.6 * f.w; oy += dy / d * (R * 0.5 - d) * 0.6 * f.w; } }
                // dal taglio iniziale si passa piano piano al rimescolamento
                return [cutL[L][0] + (ox - cutL[L][0]) * (1 - cutK), cutL[L][1] + (oy - cutL[L][1]) * (1 - cutK)];
              });
            } else S.fing = null;
            // olio: il corpo si divide in tre gocce che si inseguono
            if (ST === 'olio') {
              S.lobA = (S.lobA || 0) + dt * 5.5;
              S.lobes = [0, 1, 2].map((L) => {
                const a = S.lobA * (L % 2 ? -0.8 : 1) + L * 2.094 + (n1(tt * 1.7 + L * 5) - 0.5) * 1.6;
                const rr = R * 0.55 * k * (0.6 + 0.7 * n1(tt * 1.3 + L * 3));
                return [Math.cos(a) * rr, Math.sin(a) * rr * 0.8];
              });
            } else if (ST !== 'mercurio') S.lobes = null;
            C.turnT = (n1(tt * 2.3 + 1) - 0.5) * 1.3 * k; C.pitchT = (n1(tt * 2.1 + 7) - 0.5) * 0.9 * k;
            S.squint = (0.45 + 0.35 * n1(tt * 3 + 2)) * k; S.browT = -0.25 * k; S.eyeBigT = 1;
            if (S.sayIn <= 0 && k > 0.3) { self._play('purr'); S.sayIn = 0.85; }
          } else if (u < 8.6) {
            // finito: sorride contento
            S.stir = 0; S.spx = 1; S.spy = 1; S.svx = 0; S.svy = 0; S.lobes = null; S.fing = null; S.ftr = null; S.fph = null; S.squint = 0; S.browT = 0; C.turnT = 0; C.pitchT = 0;
            if (!S.f3) { S.f3 = 1; S.smile = true; say('happy'); }
          } else { S.smile = false; S.stir = 0; S.tgt = null; S.ang = 0; endFx(); }
        }
      } else if (S.mode === 'explode') {
        if (S.t >= 2) { S.mode = 'dead'; S.t = 0; exp = []; }
      } else if (S.mode === 'dead') {
        if (S.t >= 5) {
          S.mode = 'match'; S.t = 0; S.alpha = 0; S.tint = 0; S.squint = 0;
          C.x = VX; C.y = 220; C.vx = 0; C.vy = 0; C.turn = 0; C.pitch = 0; C.z = 150; C.vz = 0; C.tz = 150;
          trail = []; spine = []; tongues = []; sparks = [];
        }
      } else if (S.mode === 'match') {
        const t = S.t;
        if (t < 1) { const n = Math.floor(t * 6) + 1; for (let i = 0; i < n; i++) sparks.push(spark(true)); }
        else if (t < 4 && Math.random() < 0.25) sparks.push(spark(false));
        S.alpha = t < 1 ? 0 : Math.min(1, (t - 1) / 3);
        if (t >= 4) {
          S.mode = 'normal'; S.t = 0; S.alpha = 1; S.tint = 0; S.squint = 0;
          trail = []; tongues = []; sparks = []; S.blinkT = 0; S.blinkIn = rnd(2, 5);
          Bh.kind = 'face'; Bh.t = 0; Bh.dur = rnd(1.2, 2.5);
        }
      }

      // mai troppo avanti: il corpo (e nell'incendio anche le fiamme sulla testa) resta dentro lo schermo
      if (bodyVisible() && S.mode !== 'accio') {
        const zmin = zMinFor(S.mode === 'incendio' ? 1.45 : BODY * 1.1);
        if (C.tz < zmin) C.tz = zmin;
        if (C.z < zmin) { C.z += (zmin - C.z) * Math.min(1, dt * 5); if (C.vz < 0) C.vz = 0; }
      }

      // l'angolo coperto respinge la creatura (morbido da lontano, rigido da vicino)
      if (zone && bodyVisible()) {
        const q = zoneDist(C.x, C.y, C.z), rr = zoneR(C.z);
        if (q.d < rr * 1.6) {
          let ux = q.dx, uy = q.dy, l = Math.hypot(ux, uy);
          if (l < 1e-3) { ux = VX - (zone.x0 + zone.x1) / 2; uy = VY - (zone.y0 + zone.y1) / 2; l = Math.hypot(ux, uy) || 1; }
          ux /= l; uy /= l;
          const push = (rr * 1.6 - q.d) * 9;
          C.vx += ux * push * dt / q.s; C.vy += uy * push * dt / q.s;
          if (q.d < rr) { C.x += ux * (rr - q.d) / q.s; C.y += uy * (rr - q.d) / q.s; }
          if (S.mode === 'ciao') { S.bx += ux * Math.max(0, rr - q.d) / q.s; S.by += uy * Math.max(0, rr - q.d) / q.s; }
          if (Bh.kind === 'bump' && q.d < rr * 1.2) calmAfter();
        }
      }

      // sonno: la fiamma si abbassa e si raccoglie; al risveglio (o con un incantesimo) torna su in un attimo
      {
        const nap = S.mode === 'normal' && Bh.kind === 'sleep' ? smoothst(1.5, 4.5, Bh.t) : 0;
        S.nap = (S.nap || 0) + (nap - (S.nap || 0)) * Math.min(1, dt * (nap ? 2 : 9));
        S.roll = (S.roll || 0) + ((S.mode === 'normal' ? S.rollT : 0) - (S.roll || 0)) * Math.min(1, dt * 7.5);
        if (S.mode === 'normal' && (S.nap > 0.003 || S.str)) { S.spx = 1 + 0.1 * S.nap - (S.str || 0) * 0.45; S.spy = 1 - 0.15 * S.nap + (S.str || 0); S.napSet = 1; }
        else if (S.napSet) { S.napSet = 0; S.str = 0; if (S.mode === 'normal' || S.mode === 'ciao' || S.mode === 'crucio') { S.spx = 1; S.spy = 1; } }
      }
      // testa: turn e pitch
      if (S.mode !== 'normal' && !FX[S.mode]) { C.turnT = 0; C.pitchT = 0; C.shx = 0; C.shy = 0; }
      S.brow += (S.browT - S.brow) * Math.min(1, dt * 9);
      // occhi che galleggiano nel corpo rimescolato: restano indietro rispetto al movimento e ondeggiano
      if (!S.ej) S.ej = [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0 }];
      {
        const mx = S.mode === 'vieni' ? (S.stir || 0) : 0;
        for (let i = 0; i < 2; i++) {
          const e = S.ej[i];
          let ax, ay;
          if (S.lobes && mx) { const L = S.lobes[S.mst === 'mercurio' ? 1 : i]; ax = (L[0] - e.x) * 140 - e.vx * 11; ay = (L[1] - e.y) * 140 - e.vy * 11; }
          else {
            const fr = S.mst === 'frullato', f = fr ? 6.5 : 4.2, amp = fr ? 4200 : 2600;
            ax = (-(C.vx || 0) * 0.9 + (n1(time * f + i * 7) - 0.5) * amp) * mx - e.x * (fr ? 160 : 90) - e.vx * 7;
            ay = (-(C.vy || 0) * 0.9 + (n1(time * f * 0.9 + i * 11 + 3) - 0.5) * amp * 0.8) * mx - e.y * (fr ? 160 : 90) - e.vy * 7;
          }
          e.vx += ax * dt; e.vy += ay * dt; e.x += e.vx * dt; e.y += e.vy * dt;
          const lim = R * 0.45; e.x = clamp(e.x, -lim, lim); e.y = clamp(e.y, -lim * 0.8, lim * 0.8);
        }
      }
      S.eyeBig += (S.eyeBigT - S.eyeBig) * Math.min(1, dt * 10);
      S.purp = (S.purp || 0) + ((S.purpT || 0) - (S.purp || 0)) * Math.min(1, dt * (S.purpT ? 6 : 1.5));
      S.gflash = Math.max(0, (S.gflash || 0) - dt * 1.8);
      S.sparkle = Math.max(0, (S.sparkle || 0) - dt * 2.2);
      if (S.mode === 'gelatina' && S.cut) S.purpT = 0;
      if (S.smear && S.mode !== 'accio') { S.smear.a -= dt * 0.6; if (S.smear.a <= 0) S.smear = null; }

      // fiammella sulla testa (incendio) e fumo
      if (S.fire > 0.02 && bodyVisible()) {
        const hx = C.x + Math.sin(C.turn * 0.9) * R * 0.25, hy = C.y - R * 0.88;
        S.fireAcc = (S.fireAcc || 0) + dt * 380 * QL[ql][2] * S.fire;
        while (S.fireAcc >= 1) {
          S.fireAcc -= 1;
          // al centro le fiamme salgono di piu', ai lati sono basse e si chiudono verso il mezzo: forma a punta, che guizza
          const o = (Math.random() + Math.random() - 1), k = 1 - Math.abs(o), lick = 0.7 + 0.75 * n1(time * 7 + o * 2.5 + 20);
          flame.push({ z: C.z, x: hx + o * 0.62 * R * (0.4 + S.fire), y: hy + rnd(-10, 12) + Math.abs(o) * 10, vx: -C.vx * 0.3 - o * 70 + rnd(-22, 22), vy: -C.vy * 0.3 - rnd(90, 210) * (0.55 + 0.9 * k) * lick, age: 0, life: rnd(0.4, 0.8) * (0.5 + 0.6 * k) * lick, r: R * rnd(0.21, 0.34) * (0.5 + 0.8 * S.fire) * (0.65 + 0.4 * k), seed: Math.random() * 100 });
        }
      }
      {
        let m = 0;
        for (const f of flame) {
          f.age += dt; if (f.age >= f.life) continue;
          f.vy -= (f.smoke ? 20 : 140) * dt; f.vx += (n1(f.seed + time * 4) - 0.5) * (f.smoke ? 160 : 300) * dt;
          f.x += f.vx * dt; f.y += f.vy * dt;
          flame[m++] = f;
        }
        flame.length = m;
      }
      // gocce e bolle di gelatina
      {
        const floorY = S.mode === 'gelatina' && S.gfloor != null ? S.gfloor : VY + VY / scaleAt(C.z) - 6 - IN * 2.2;
        const mm = clamp(S.melt, 0, 1), msx = 1 + 0.9 * mm, msy = 1 - 0.8 * mm, yb = C.y + R * 0.9;
        const reform = S.mode !== 'gelatina' || S.t >= 7.5;
        let m = 0;
        for (const d of drips) {
          d.age += dt;
          if (d.bubble) { if (d.age >= d.life) continue; d.y += d.vy * dt; drips[m++] = d; continue; }
          // punto in cui la goccia e' attaccata al corpo (segue il corpo che si affloscia)
          d.ax = C.x + d.rel * R * 0.75 * msx; d.ay = yb - R * (0.45 + 0.2 * d.rel * d.rel) * msy;
          if (d.y === null) d.y = d.ay;
          if (reform && d.st !== 1) d.st = 3;
          if (d.st === 0) {
            // appesa: scende piano, densa, allungando il filo
            d.vy = Math.min(70, d.vy + 35 * dt); d.y += d.vy * dt;
            if (d.y >= floorY) { d.y = floorY; d.st = 2; }
            else if (d.y - d.ay > d.brk) { d.st = 1; d.vy = Math.max(d.vy, 60); }
          } else if (d.st === 1) {
            // il filo si spezza: la goccia cade, il pezzo di filo risale verso il corpo
            d.vy += 420 * dt; d.y += d.vy * dt; d.th -= dt * 2.5;
            if (d.y >= floorY) continue;
          } else if (d.st === 2) {
            // arrivata nella pozza: il filo resta teso e si assottiglia
            d.y = floorY; d.th -= dt * 0.45;
            if (d.th <= 0) continue;
          } else {
            // si ricompone: i fili vengono risucchiati nel corpo
            d.y += (d.ay - d.y) * Math.min(1, dt * 7);
            if (d.y - d.ay < 3) continue;
          }
          drips[m++] = d;
        }
        drips.length = m;
      }
      const k5 = Math.min(1, dt * 5);
      C.turn = lerp(C.turn, C.turnT, k5);
      C.pitch = lerp(C.pitch, C.pitchT, k5);

      // battito di ciglia
      // ogni 1.5-4 s, a volte doppio (secondo battito subito dopo)
      if (S.blinkT > 0) { S.blinkT = Math.max(0, S.blinkT - dt); }
      else if (!S.smile) { S.blinkIn -= dt; if (S.blinkIn <= 0) { S.blinkT = BL; S.blinkIn = Math.random() < 0.3 ? 0.12 : rnd(1.5, 4); } }

      // scia, spina, lingue
      if (bodyVisible()) {
        // la scia sale e si spegne da sola (niente urti contro pareti e soffitto)
        // FIAMMA DRITTA: scia e fiammelle seguono la creatura di lato, cosi' il fuoco non si piega
        const ddx = S.lastX == null ? 0 : C.x - S.lastX; S.lastX = C.x;
        if (Math.abs(ddx) < 80) for (const arr of [trail, tongues, fire]) for (const p of arr) p.x += ddx * TR[self._trail || 1][1];
        for (const p of trail) {
          // ogni punto della scia resta alla sua profondita' e urta le pareti di quella profondita'
          p.age += dt; p.y -= 150 * dt; p.x += (n1(p.seed + time * 2) - 0.5) * 60 * dt;
        }
        while (trail.length > 2 && trail[trail.length - 1].age > TR[self._trail || 1][0]) trail.pop();
        trail.unshift({ x: C.x, y: C.y, z: C.z, age: 0, seed: Math.random() * 100 });
        spine = computeSpine();
        tongueIn -= dt;
        if (tongueIn <= 0 && spine.length) {
          const tip = spine[Math.round((spine.length - 1) * 0.8)];
          tongues.push({ x: tip.x, y: tip.y, vx: -C.vx * 0.02 + (Math.random() - 0.5) * 30, vy: -C.vy * 0.15 - 50, age: 0, life: rnd(0.45, 0.85), r: R * rnd(0.22, 0.36), seed: Math.random() * 100 });
          tongueIn = rnd(0.25, 0.75) / (1 + S.tint);
        }
      }
      let n = 0;
      for (const g of tongues) {
        g.age += dt; if (g.age >= g.life) continue;
        g.vy -= 80 * dt; g.vx += (n1(g.seed + time * 4) - 0.5) * 120 * dt;
        g.x += g.vx * dt; g.y += g.vy * dt;
        tongues[n++] = g;
      }
      tongues.length = n;

      // fiamme blu degli occhi: stesso meccanismo del corpo (scia che sale -> spina -> strati)
      const er0 = 0.25 * R;
      for (let k = 0; k < 2; k++) {
        const arr = eyeTongues[k], tr = eyeTrail[k];
        if (!bodyVisible()) { arr.length = 0; tr.length = 0; eyeSpine[k] = []; continue; }
        const Lg = (k ? 0.46 : -0.46) + C.turn * 0.95, B = 0.06 - C.pitch * 0.4, Rs = 0.86 * R * S.pulse;
        const ex = C.x + Rs * Math.sin(Lg) * Math.cos(B), ey = C.y - Rs * Math.sin(B) + (S.eyeDy || 0);
        for (const p of tr) {
          p.age += dt; p.y -= 110 * dt; p.x += (n1(p.seed + time * 2) - 0.5) * 40 * dt;
        }
        while (tr.length > 2 && tr[tr.length - 1].age > 0.45) tr.pop();
        tr.unshift({ x: ex, y: ey, age: 0, seed: Math.random() * 100 });
        const eLen = er0 * 3.4 * (1 + 0.35 * S.tint) * (1 + Math.hypot(C.vx, C.vy) * 0.001);
        eyeSpine[k] = spineFrom(tr, eLen, 20);
        eyeTIn[k] -= dt;
        if (eyeTIn[k] <= 0 && eyeSpine[k].length) {
          const tip = eyeSpine[k][Math.round((eyeSpine[k].length - 1) * 0.8)];
          arr.push({ x: tip.x, y: tip.y, vx: -C.vx * 0.15 + (Math.random() - 0.5) * 20, vy: -C.vy * 0.15 - 40, age: 0, life: rnd(0.35, 0.65), r: er0 * rnd(0.3, 0.45), seed: Math.random() * 100 });
          eyeTIn[k] = rnd(0.25, 0.6) / (1 + S.tint);
        }
        let m2 = 0;
        for (const g of arr) {
          g.age += dt; if (g.age >= g.life) continue;
          g.vy -= 60 * dt; g.vx += (n1(g.seed + time * 4) - 0.5) * 90 * dt;
          g.x += g.vx * dt; g.y += g.vy * dt;
          arr[m2++] = g;
        }
        arr.length = m2;
      }

      // particelle
      n = 0;
      for (const p of exp) {
        p.life -= dt; if (p.life <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const dm = Math.pow(0.88, f60); p.vx *= dm; p.vy *= dm;
        exp[n++] = p;
      }
      exp.length = n;
      n = 0;
      for (const p of sparks) {
        p.life -= dt; if (p.life <= 0) continue;
        p.vy += 2.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        sparks[n++] = p;
      }
      sparks.length = n;
    };

    // ---- corpi alternativi: fiamme di luce piu' realistiche
    let fire = [], fireAcc = 0, plasmaBuf = null, plasmaImg = null;
    let shade = [], shadeAcc = 0;                  // nuvolette piu' scure dentro la nebbia
    let nearK = 1, wisps = [], smokeAcc = 0;   // fumo di luce
    const PW = 84, PH = 136;
    const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };
    const fbm2 = (x, y) => { let v = 0, a = 0.5; for (let o = 0; o < 4; o++) { v += a * vn(x, y); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; a *= 0.5; } return v; };
    const smoothst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    // ---- MATERIA: il corpo come energia vera (fiamma, fumo, plasma, aurora, gas, inchiostro), calcolata punto per punto
    // dalla scheda grafica. Prende i colori dell'incantesimo in corso e del cursore del colore.
    let GL = null, mlx = null, mly = 0;
    const NOISE = `precision highp float; varying vec2 v;
    float pm(float x){ return mod((x*34. + 1.)*x, 289.); }
    vec2 gd(vec2 i){ float a = pm(pm(mod(i.x, 289.)) + mod(i.y, 289.)) * .0217412; return vec2(cos(a), sin(a)); }
    float n(vec2 p){ vec2 i = floor(p), f = p - i, w = f*f*f*(f*(f*6.-15.)+10.);
      return .5 + .82*mix(mix(dot(gd(i), f), dot(gd(i+vec2(1,0)), f-vec2(1,0)), w.x), mix(dot(gd(i+vec2(0,1)), f-vec2(0,1)), dot(gd(i+vec2(1,1)), f-vec2(1,1)), w.x), w.y); }
    const mat2 R = mat2(.8, .6, -.6, .8);
    float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * n(p); p = R * p * 2.03 + 7.1; a *= .47; } return clamp(.5 + (s*1.09 - .5)*1.45, 0., 1.); }
`;
    const FRAG = NOISE + `uniform float t, m, e; uniform vec2 lag; uniform vec3 cO, cM, cC, cB;
    float wd(float y, float H){ return y < 0. ? sqrt(max(0., 1. - y*y/.92)) : pow(max(0., 1. - y/H), .82) * (1. + .1*sin(3.14*clamp(y/1.1, 0., 1.))); }
    float fld(vec2 p, float H){ return wd(p.y, H) - (sqrt(p.x*p.x + .09) - .1) - (p.y < -.95 ? (-.95 - p.y)*2. : 0.) - (p.y > H ? (p.y - H) : 0.); }
    void main(){
      vec2 p = v * vec2(4.2, 5.) - vec2(2.1, 1.6); float g = clamp((p.y + .5)/2.8, 0., 1.);
      p.x -= lag.x * pow(g, 1.4); p.y *= 1. + clamp(lag.y, -.4, .4) * .35 * g; float r = length(p); vec3 c = vec3(0.); float a = 0.;
      if (m < 1.5) {                                             // FIAMMA: lingue che salgono e si staccano
        float u = t * (1.7 + e), n1 = fb(vec2(p.x*1.25, p.y*.85 - u)), n2 = fb(vec2(p.x*2.6 + 5., p.y*1.35 - u*1.55));
        vec2 q = p; q.x += (n1 - .5) * 1.5 * g; float f = fld(q, 2.3) - (n2 - .22) * 1.4 * smoothstep(-.25, 1.3, p.y);
        float i = smoothstep(-.12, 1.05, f); a = smoothstep(-.2, .8, f) * (.5 + .6*n2); float k = i * (.42 + .85 * n2) + .1 * exp(-3.*dot(p*vec2(1., .8), p));
        c = mix(cO * .75, cM, smoothstep(.05, .42, k)); c = mix(c, cC, smoothstep(.42, .85, k)); c *= mix(.72 + .5 * smoothstep(.35, .7, n2), 1., smoothstep(.35, .7, k)); c = mix(c, cM, .35 * smoothstep(.62, .3, n2) * smoothstep(.5, .9, k)); a = clamp(a + .55*smoothstep(.4, .9, k), 0., 1.);
      } else if (m < 2.5) {                                      // FUMO: volute dense, illuminate da dentro
        vec2 w = vec2(fb(p*.95 + vec2(0., -t*.42)), fb(p*.95 + vec2(5.2, 1.3 - t*.36))), w2 = vec2(fb(p*1.1 + 2.1*w + vec2(1.7, 9.2 - t*.2)), fb(p*1.1 + 2.1*w + vec2(8.3, 2.8)));
        float d = fb(p*1.25 + 2.6*w2 - vec2(0., t*.3)), dl = fb(p*1.25 + 2.6*w2 - vec2(0., t*.3) + p*.16); vec2 q = p + (w - .5) * 1.3 * (.3 + g);
        float W = p.y < 0. ? wd(q.y, 3.) : (1. + .16*q.y) * smoothstep(2.7, .6, q.y); float f = W - (sqrt(q.x*q.x + .09) - .1) - (q.y < -.95 ? (-.95 - q.y)*2. : 0.);
        a = smoothstep(-.35, .95, f) * smoothstep(.18, .78, d); float sh = clamp(.5 + (d - dl) * 5.5, 0., 1.), li = exp(-1.15*dot(p, p)*.8);
        c = mix(cO*.7, cM, sh*.75 + .25*d) * (.6 + 1.1*li + .55*sh); c = mix(c, cC, li * smoothstep(.35, .75, d) * .85); a = clamp(a * (.62 + .4*sh + li*.7), 0., 1.);
      } else if (m < 3.5) {                                      // PLASMA: filamenti elettrici attorno a un nucleo
        vec2 q = p * vec2(1., .95); vec2 w = vec2(fb(q*1.3 + t*.35), fb(q*1.3 + vec2(4., -t*.4))) - .5; float R0 = length(q), an = atan(q.x, q.y);
        float f1 = 1. - abs(2.*fb(q*1.15 + w*2.4 + vec2(0., -t*.5)) - 1.), f2 = 1. - abs(2.*fb(q*2.1 - w*2.8 + vec2(3., -t*.8)) - 1.);
        float ed = 1.12 + .16*(fb(vec2(cos(an), sin(an))*1.5 + vec2(t*.7, 0.)) - .5) + .5*smoothstep(.75, 1., cos(an))*(fb(vec2(q.x*3., q.y*1.2 - t*2.)) - .1), ins = smoothstep(ed*1.12, ed*.35, R0);
        float ar = pow(f1, 15.)*1.5 + pow(f2, 13.)*.8, co = exp(-R0*R0*5.), rim = .4*exp(-pow((R0 - ed*.8)/.24, 2.));
        c = cO*ins*.5 + mix(cM, cB, clamp(.5 + .7*sin(q.x*1.6 + q.y*1.3 + t), 0., 1.))*ar*ins*1.25 + vec3(.7)*pow(f1, 40.)*ins + cC*co*1.1 + mix(cM, cB, .35)*rim*(.35 + .7*f2); a = clamp(ins*.32 + ar*ins*.9 + co + rim*.6, 0., 1.);
      } else if (m < 4.5) {                                      // AURORA: veli verticali che si piegano, il colore cambia salendo
        float hh = clamp((p.y + 1.)/3.2, 0., 1.); vec3 up = mix(mix(mix(cM, cC, .35), cM, smoothstep(0., .3, hh)), cB, smoothstep(.25, .8, hh));
        for (int i = 0; i < 6; i++) { float k = float(i), s = k*2.13; float x0 = (k - 2.5)*.3*(1. - .35*g) + .32*sin(p.y*1.15 - t*.75 + s) + .8*(n(vec2(p.y*.8 - t*.45, s)) - .5);
          float d = p.x - x0, st = .35 + .9*n(vec2((p.x + .2*sin(p.y*2. + s))*7. + s*3., p.y*.35 - t*.6)); float lo = -1.02 + .42*pow(abs(p.x), 1.6) + .07*sin(p.x*3. + s + t);
          float b = exp(-pow(abs(d)/(.23 + .1*g), 1.5)) * smoothstep(lo - .1, lo + .45, p.y) * pow(clamp(1. - (p.y + .9)/(2.6 + .5*sin(s)), 0., 1.), .8) * st; c += up*b*.8;  a += b; }
        float gl = exp(-r*r*1.3); c += mix(cM, cC, .35)*gl*.75; a = clamp(a*.72 + gl*.55, 0., 1.);
      } else if (m < 5.5) {                                      // GAS: la fiammella delle paludi, quasi trasparente, con il bordo acceso
        vec2 q = p; q.x += (.34*sin(p.y*1.5 - t*1.9) + 1.1*(fb(vec2(p.x*.7, p.y*.9 - t*1.1)) - .5))*g*1.5; float wb = (fb(vec2(p.x*2.2, p.y*1.6 - t*1.4)) - .5)*.34, f = fld(q, 1.85 + .2*sin(t*1.3)) + wb, f3 = fld(q*vec2(1.55, 1.4) - vec2(0., -.12), 1.8) + wb*1.3;
        float rim = .45*exp(-pow((f - .16)/.2, 2.)) + .5*exp(-pow((f - .3)/.42, 2.)), ins = smoothstep(-.2, .7, f), v1 = fb(vec2(q.x*2.4, q.y*1.1 - t*1.2)), tip = smoothstep(.9, 2.3, p.y);
        c = mix(cO, cM, .55)*ins*(.34 + .4*v1) + mix(cM, cC, .12)*rim*(.85 + .5*smoothstep(.3, -.9, p.y)) + mix(cM, cC, .4)*(smoothstep(-.7, 1., fld(q*vec2(1.3, 1.2) - vec2(0., .1), 1.8) + wb)*.62); c = mix(c, c*vec3(1.1) + cB*rim*.8, tip); a = clamp(ins*.4 + rim*.85*(.6 + .7*v1), 0., 1.);
      } else {                                                   // INCHIOSTRO: due colori che si sciolgono l'uno nell'altro
        vec2 q = p*1.0 + vec2(0., -t*.22) + .9*(vec2(fb(p*.9 + t*.15), fb(p*.9 + vec2(3., -t*.18))) - .5); for (int i = 1; i < 6; i++){ float k = float(i); q += vec2(.62/k*sin(k*1.55*q.y + t*.55 + .3*k), .5/k*cos(k*1.7*q.x + t*.4 + 1.7*k)); }
        float s = .5 + .5*sin(q.x*2.6 + q.y*1.5), li = pow(.5 + .5*sin(q.x*3.1 - q.y*2.2), 4.); vec2 z = p + .22*vec2(sin(q.y*2.), cos(q.x*2.)) * (.5 + g); float f = fld(z, 2.2) - .75*g*fb(p*2. - vec2(0., t));
        a = smoothstep(-.25, .85, f) * (.62 + .5*fb(q*1.3)); c = mix(cB, cM, smoothstep(.2, .8, s)); c = mix(c, cO*.6, .55*smoothstep(.55, .0, abs(s - .5)*2.)*.7); c += cC*li*.22; c = mix(c, cC, .7*exp(-r*r*2.2)); c *= .7 + .5*smoothstep(0., .6, f);
      }
      // la cima non e' mai un blocco: si sfilaccia e lascia il posto alla scia vera
      a *= 1. - .9*smoothstep(.15, 1.75, p.y + (n(p*1.7 - vec2(0., t*1.5)) - .5)*1.5 + length(lag)*.9);
      vec2 b = smoothstep(vec2(0.), vec2(.09), v) * smoothstep(vec2(0.), vec2(.09), 1. - v); a *= b.x*b.y; c = clamp(c, 0., 1.35); gl_FragColor = vec4(min(c, 1.)*a, a);
    }`;
    // ---- SCIA DELLA MATERIA: quello che il corpo lascia dove passa. Resta nell'aria, sale, si torce e svanisce,
    // sempre fatta della sua stessa materia (come le fiammelle della versione di sempre)
    const WHERE = `uniform sampler2D P, B; uniform vec2 o, ex, ey, o0, ex0, ey0; uniform float t, m, dt, gap, asp, qh, al; uniform vec4 K; uniform vec3 cO, cM, cC, cB;
    vec4 bod(vec2 s, float k){ vec2 b = mix(o0, o, k) + mix(ex0, ex, k)*s.x + mix(ey0, ey, k)*s.y; return (b.x < 0. || b.y < 0. || b.x > 1. || b.y > 1.) ? vec4(0.) : texture2D(B, b)*al; }`;
    const SIM = NOISE + WHERE + `
    float ps(vec2 q){ return n(q - vec2(0., t*.9)) + .5*n(q*2.2 + vec2(4.7, -t*1.7)); }
    void main(){ vec2 q = vec2(v.x*asp, v.y)*K.z; float h = .12, p0 = ps(q); vec2 w = vec2(ps(q + vec2(0., h)) - p0, p0 - ps(q + vec2(h, 0.)))/h;
      vec2 vel = vec2(0., K.x*(.65 + .7*p0/1.5)) + K.y*w; vec2 u = v - vel*qh*dt/vec2(asp, 1.), r = vec2(.05*qh/asp, .05*qh); vec4 c = texture2D(P, u);
      c = mix(c, .25*(texture2D(P, u + r) + texture2D(P, u - r) + texture2D(P, u + vec2(r.x, -r.y)) + texture2D(P, u + vec2(-r.x, r.y))), min(.5, dt*9.));   // si allarga e si ammorbidisce come vapore
      c *= exp(-gap*K.w*(.45 + 1.1*n(q*1.3 + vec2(9., -t)))); c = max(c - .0022, 0.);
      gl_FragColor = max(c, max(bod(v, .34), max(bod(v, .67), bod(v, 1.)))*.8); }`;
    const SHOW = NOISE + WHERE + `
    void main(){ vec4 c = texture2D(P, v); float ba = bod(v, 1.).a; vec2 q = vec2(v.x*asp, v.y)*9.; float k = 1.;
      if (c.a > .004) { // raffreddandosi prende il colore profondo del corpo, mai il grigio
        float lu = max(c.r, max(c.g, c.b)); vec3 tn = mix(cO, cM, smoothstep(.08, .6, c.a)); c.rgb = mix(tn/max(.01, max(tn.r, max(tn.g, tn.b)))*lu, c.rgb, .7*smoothstep(.55, .95, min(c.a, lu)));
        if (m < 1.5) { float a = fb(vec2(q.x*1.5, q.y*.7 - t*2.1)); k = .3 + 1.35*smoothstep(.25, .8, a); }
        else if (m < 2.5) { vec2 w = vec2(fb(q*.8 - vec2(0., t*.4)), fb(q*.8 + vec2(5., -t*.35))); float d = fb(q*.9 + 2.6*w - vec2(0., t*.4)); k = .25 + 1.5*pow(1. - abs(2.*d - 1.), 3.) + .5*d; }
        else if (m < 3.5) { vec2 w = vec2(fb(q*.9 + t*.4), fb(q*.9 + vec2(4., -t*.5))) - .5; float f = pow(1. - abs(2.*fb(q*.9 + w*2.6 - vec2(0., t*.8)) - 1.), 14.); k = 1.05 + .5*w.x; c.rgb += mix(cM, cC, .5)*f*1.1*smoothstep(.02, .4, c.a)*c.a*2.2; }
        else if (m < 4.5) { float a = n(vec2(q.x*1.5 + 1.6*n(vec2(q.y*.5 - t*.6, q.x*.4)) + .5*sin(q.y*.7 + t), q.y*.3 - t*.5)); k = .5 + .85*a; c.rgb = mix(c.rgb, cB*c.a, .55*smoothstep(.6, .1, c.a)); }
        else if (m < 5.5) { k = .55 + .7*fb(q*.8 - vec2(0., t*1.1)); }
        else { vec2 w = vec2(fb(q*.6 + t*.15), fb(q*.6 + vec2(3., -t*.2))); float a = smoothstep(.35, .65, fb(q*.6 + 2.2*w)); c.rgb = mix(c.rgb, mix(cB, cM, a)*c.a, .6); k = .7 + .8*w.y; }
        k *= smoothstep(0., .5, c.a + (k - .75)*.35);
      }
      c *= k; c = min(c, 1.); c.a = max(c.a, max(c.r, max(c.g, c.b))); c *= 1. - .8*ba;
      vec2 bb = o + ex*v.x + ey*v.y, b2 = (bb - .5)/1.14 + .5, eg = smoothstep(vec2(-.02), vec2(.12), b2)*smoothstep(vec2(-.02), vec2(.12), 1. - b2);
      vec4 gl = texture2D(B, clamp(b2, 0., 1.), 3.2)*eg.x*eg.y*al*.6, bo = bod(v, 1.)*.82;   // alone sfocato e corpo
      gl_FragColor = 1. - (1. - c*.85)*(1. - gl)*(1. - bo); }`;
    // per ogni materia: quanto sale, quanto si torce, quanto sono fitti i riccioli, quanto in fretta svanisce
    const SC = [null, [2.3, 0.75, 7, 1.35], [1.15, 1.15, 6, 0.95], [1.0, 1.1, 7, 0.95], [1.4, 0.5, 5, 1.05], [1.6, 0.8, 5.5, 1.2], [0.9, 1.3, 5, 1.05]];
    const glStart = () => {
      const cn = document.createElement('canvas'); cn.width = 336; cn.height = 400; const g = cn.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!g) return { bad: 1 }; let bad = 0;
      const sh = (ty, src) => { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { console.error(g.getShaderInfoLog(s)); bad = 1; } return s; };
      cn.addEventListener('webglcontextlost', (e) => { e.preventDefault(); GL = null; });
      const prog = (src, names) => {
        const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a*.5 + .5; gl_Position = vec4(a, 0., 1.); }')); g.attachShader(pr, sh(g.FRAGMENT_SHADER, src));
        g.bindAttribLocation(pr, 0, 'a'); g.linkProgram(pr); const U = {}; for (const k of names) U[k] = g.getUniformLocation(pr, k); return { pr, U };
      };
      const N2 = ['P', 'B', 'o', 'ex', 'ey', 'o0', 'ex0', 'ey0', 't', 'm', 'dt', 'gap', 'asp', 'qh', 'al', 'K', 'cO', 'cM', 'cC', 'cB'];
      const body = prog(FRAG, ['t', 'm', 'e', 'lag', 'cO', 'cM', 'cC', 'cB']), sim = prog(SIM, N2), show = prog(SHOW, N2);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const tex = () => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); for (const [a, b] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, a, b); return x; };
      const B = tex(), BF = g.createFramebuffer(); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      g.bindFramebuffer(g.FRAMEBUFFER, BF); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, B, 0); g.bindFramebuffer(g.FRAMEBUFFER, null);
      return { cn, g, body, sim, show, bad, B, BF, T: [tex(), tex()], F: [g.createFramebuffer(), g.createFramebuffer()], cur: 0, key: '', last: -9 };
    };
    const matBody = (m, Q, A, cO, cM, cC) => {
      if (!GL) GL = glStart(); if (GL.bad) { self._bd = D0; return; }
      const { g, cn } = GL, W = ctx.canvas.width, H = ctx.canvas.height, sw = [640, 520, 420, 320][ql], sh = Math.max(8, Math.round(sw * H / W)), tw = [360, 300, 250, 200][ql], th = Math.max(8, Math.round(tw * H / W)), key = sw + ' ' + sh;
      if (GL.key !== key) {
        GL.key = key; cn.width = sw; cn.height = sh; GL.last = -9;
        for (let i = 0; i < 2; i++) { g.bindTexture(g.TEXTURE_2D, GL.T[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, tw, th, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, GL.F[i]); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, GL.T[i], 0); }
        g.bindFramebuffer(g.FRAMEBUFFER, null);
      }
      const X = C.x, Y = C.y, dt = S.dt || 0.016; if (mlx == null || Math.hypot(mlx - X, mly - Y) > Q * 6) { mlx = X; mly = Y; }
      mlx += (X - mlx) * Math.min(1, dt * 3.4); mly += (Y - mly) * Math.min(1, dt * 3.4);
      const f3 = (l, c, k) => g.uniform3f(l, c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k), cold = (1 - S.tint) * (1 - (S.purp || 0)), kB = mix3(cM, self._hue2 || [140, 90, 255], cold);
      const s = scaleAt(C.z) / curDS, bx = X - 2.1 * Q * s, by = Y - 3.4 * Q * s, M = ctx.getTransform(), det = M.a * M.d - M.b * M.c;
      if (GL.last !== time && Math.abs(det) > 1e-9) {
        const gap = GL.last < 0 ? 9 : Math.abs(time - GL.last), step = Math.min(0.05, gap); GL.last = time;
        let U = GL.body.U; g.useProgram(GL.body.pr); g.bindFramebuffer(g.FRAMEBUFFER, GL.BF); g.viewport(0, 0, 256, 256);
        g.uniform1f(U.t, time + 20); g.uniform1f(U.m, m); g.uniform1f(U.e, S.tint); g.uniform2f(U.lag, clamp((mlx - X) / Q * 0.4, -0.6, 0.6), clamp((Y - mly) / Q * 0.5, -0.5, 0.5));
        f3(U.cO, vivid(cO, 1.3), 1); f3(U.cM, vivid(cM, 1.3), 1); f3(U.cC, cC, 1); f3(U.cB, kB, 1); g.drawArrays(g.TRIANGLES, 0, 3);
        g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, GL.B); g.generateMipmap(g.TEXTURE_2D); g.activeTexture(g.TEXTURE0);
        // dove si trova il corpo sullo schermo (con tutte le rotazioni e gli schiacciamenti degli incantesimi)
        const at = (u, v) => { const px = u * W - M.e, py = (1 - v) * H - M.f, wx = (M.d * px - M.c * py) / det, wy = (M.a * py - M.b * px) / det; return [(wx - bx) / (4.2 * Q * s), 1 - (wy - by) / (5 * Q * s)]; };
        const o = at(0, 0), e1 = at(1, 0), e2 = at(0, 1), now = [o, [e1[0] - o[0], e1[1] - o[1]], [e2[0] - o[0], e2[1] - o[1]]], old = gap > 0.3 || !GL.old ? now : GL.old; GL.old = now;
        const k = SC[m], set = (P, x) => { const U = P.U; g.useProgram(P.pr); g.bindTexture(g.TEXTURE_2D, x); g.uniform1i(U.P, 0); g.uniform1i(U.B, 1); ['o', 'ex', 'ey'].forEach((q, i) => { g.uniform2f(U[q], now[i][0], now[i][1]); g.uniform2f(U[q + '0'], old[i][0], old[i][1]); });
          g.uniform1f(U.t, time + 20); g.uniform1f(U.m, m); g.uniform1f(U.dt, step); g.uniform1f(U.gap, gap); g.uniform1f(U.asp, W / H); g.uniform1f(U.qh, Q * s * Math.sqrt(Math.abs(det)) / H); g.uniform1f(U.al, clamp(A, 0, 1));
          g.uniform4f(U.K, k[0] * (1 - 0.6 * (S.nap || 0)) * (1 + 0.4 * S.tint), k[1], k[2], k[3] / TR[self._trail || 1][2]); f3(U.cO, vivid(cO, 1.3), 1); f3(U.cM, vivid(cM, 1.3), 1); f3(U.cC, cC, 1); f3(U.cB, kB, 1); };
        const nx = 1 - GL.cur; set(GL.sim, GL.T[GL.cur]); g.bindFramebuffer(g.FRAMEBUFFER, GL.F[nx]); g.viewport(0, 0, tw, th); g.drawArrays(g.TRIANGLES, 0, 3); GL.cur = nx;
        g.bindFramebuffer(g.FRAMEBUFFER, null); set(GL.show, GL.T[nx]); g.viewport(0, 0, sw, sh); g.drawArrays(g.TRIANGLES, 0, 3);
      }
      ctx.globalCompositeOperation = 'screen'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(cn, 0, 0, W, H); ctx.restore();
      blob(cO, X, Y - Q * 0.1, Q * 2.1, 0.32 * A);
      ctx.globalAlpha = 1;
    };
    const drawAltBody = (kind, Reff, A, cO, cM, cC) => {
      const RB = Reff * BODY, dts = S.dt || 0.016;
      const blurPx = (px) => 'blur(' + Math.max(0.5, px * view.s * scaleAt(C.z)).toFixed(1) + 'px)';
      ctx.globalCompositeOperation = 'lighter';
      if (kind === 'plasma') {
        // fiamma "di plasma" che segue la scia: si costruisce lungo il percorso appena fatto,
        // quindi negli spostamenti resta indietro, si curva e sfuma come fumo trascinato
        const sp = [];
        for (let i = 0; i < spine.length; i += 2) sp.push(spine[i]);
        if (spine.length && sp[sp.length - 1] !== spine[spine.length - 1]) sp.push(spine[spine.length - 1]);
        if (sp.length < 2) return;
        const ns = sp.length - 1, sx0 = [], sy0 = [], sdx = [], sdy = [], sl2 = [], scum = [];
        let Ltot = 0;
        for (let i = 0; i < ns; i++) {
          const ddx = sp[i + 1].x - sp[i].x, ddy = sp[i + 1].y - sp[i].y;
          sx0.push(sp[i].x); sy0.push(sp[i].y); sdx.push(ddx); sdy.push(ddy);
          sl2.push(Math.max(1e-6, ddx * ddx + ddy * ddy)); scum.push(Ltot); Ltot += Math.sqrt(ddx * ddx + ddy * ddy);
        }
        Ltot = Math.max(Ltot, 1);
        // zona da calcolare: attorno alla scia, sempre dentro le pareti
        let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
        for (const p of sp) { bx0 = Math.min(bx0, p.x); by0 = Math.min(by0, p.y); bx1 = Math.max(bx1, p.x); by1 = Math.max(by1, p.y); }
        const pad = RB * 2.2;
        bx0 = Math.max(SQZ.l, bx0 - pad); bx1 = Math.min(SQZ.r, bx1 + pad); by0 = Math.max(SQZ.t, by0 - pad); by1 = Math.min(SQZ.b, by1 + pad);
        const bw = Math.max(8, bx1 - bx0), bh = Math.max(8, by1 - by0);
        const PWd = Math.max(16, Math.round(Math.sqrt(11000 * bw / bh))), PHd = Math.max(16, Math.round(11000 / PWd));
        if (!plasmaBuf || plasmaBuf.width !== PWd || plasmaBuf.height !== PHd) {
          plasmaBuf = document.createElement('canvas'); plasmaBuf.width = PWd; plasmaBuf.height = PHd;
          plasmaImg = plasmaBuf.getContext('2d').createImageData(PWd, PHd);
        }
        const data = plasmaImg.data, t = time, spd = 1 + 0.8 * S.tint;
        let k = 0;
        for (let j = 0; j < PHd; j++) {
          // il punto mostrato e' gia' compresso contro le pareti: risalgo al punto "vero"
          const wy = unsqy(by0 + (j + 0.5) / PHd * bh);
          for (let i = 0; i < PWd; i++) {
            const wx = unsqx(bx0 + (i + 0.5) / PWd * bw);
            let best = 1e18, bs = 0, side = 1, behind = false;
            for (let q = 0; q < ns; q++) {
              const raw = ((wx - sx0[q]) * sdx[q] + (wy - sy0[q]) * sdy[q]) / sl2[q];
              const u = raw < 0 ? 0 : (raw > 1 ? 1 : raw);
              const ex = sx0[q] + sdx[q] * u - wx, ey = sy0[q] + sdy[q] * u - wy, d2 = ex * ex + ey * ey;
              if (d2 < best) {
                best = d2; bs = scum[q] + u * Math.sqrt(sl2[q]);
                side = sdx[q] * (wy - sy0[q]) - sdy[q] * (wx - sx0[q]) > 0 ? 1 : -1;
                behind = q === 0 && raw < 0;
              }
            }
            const s = bs / Ltot, dist = Math.sqrt(best), lat = dist * side;
            const rise = smoothst(0, 0.45, s), along = bs / RB;
            const n1v = fbm2(lat / RB * 2.2, along * 1.6 - t * 2.2 * spd);
            const n2v = fbm2(lat / RB * 4.5 + 7, along * 3.2 - t * 3.6 * spd);
            const prof = Math.pow(1 - s, 1.1) * (1 + 0.3 * Math.sin(Math.PI * Math.min(1, s / 0.3)));
            const w = RB * 1.25 * prof + 1;
            let d = behind ? dist / (RB * 1.25) : Math.abs(lat + (n2v - 0.5) * 0.7 * RB * rise) / w;
            d += (n1v - 0.5) * 1.1 * rise + (n2v - 0.5) * 0.3 + smoothst(0.8, 1, s) * 0.5;
            const I = clamp(1 - d, 0, 1);
            let c = mix3(cO, cM, smoothst(0.25, 0.65, I));
            c = mix3(c, cC, smoothst(0.62, 1, I));
            data[k++] = c[0]; data[k++] = c[1]; data[k++] = c[2];
            data[k++] = 255 * smoothst(0, 0.4, I) * 0.9;
          }
        }
        plasmaBuf.getContext('2d').putImageData(plasmaImg, 0, 0);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = A;
        ctx.filter = blurPx(bw / PWd * 0.9);
        ctx.drawImage(plasmaBuf, bx0, by0, bw, bh);
        ctx.filter = 'none';
      } else if (kind === 'scintille') {
        // fiamma "viva": centinaia di piccole fiammelle che nascono dal corpo, salgono, si torcono e svaniscono
        const mt = self._bd.mat;
        ctx.globalCompositeOperation = 'screen';
        if (S.alpha > 0.05) {
          fireAcc += dts * 460 * self._bd.n * QL[ql][2] * (1 - 0.3 * (S.nap || 0)) * (1 + S.tint) * (1 - 0.75 * clamp(S.melt || 0, 0, 1)); // piu' fiammelle, in proporzione alla creatura ingrandita
          while (fireAcc >= 1) {
            fireAcc -= 1;
            const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * RB * 0.75 * self._bd.w;
            const bandY = Math.sin(a) * rr * 0.7;
            fire.push({ ly: bandY < -RB * 0.17 ? 0 : bandY > RB * 0.17 ? 2 : 1, aq: smoothst(0.3, 0.55, n1(a * 1.6 + time * 0.9)), tf: smoothst(0.45, 0.7, n1(a * 2.3 - time * 0.6 + 17)), x: C.x + Math.cos(a) * rr, y: C.y + Math.sin(a) * rr * 0.7, z: C.z, vx: -C.vx * 0.03 + (Math.random() - 0.5) * 20, vy: -C.vy * 0.2 - rnd(30, 70), age: 0, life: rnd(0.55, 1.15) * self._bd.life, r: RB * rnd(0.34, 0.54) * self._bd.r, seed: Math.random() * 100 });
          }
          for (const p of fire) if (!p.tr) { p.tr = 1; p.life *= TR[self._trail || 1][2]; }
        }
        let n = 0;
        for (const p of fire) {
          p.age += dts; if (p.age >= p.life) continue;
          if (self._bd.conv) { const up = clamp((C.y - p.y) / (RB * 1.2), 0, 1); p.vx += (C.x - p.x) * self._bd.conv * up * 6 * dts; }
          p.vy -= 260 * self._bd.up * dts * (1 + 0.4 * S.tint) * (1 - 0.72 * (S.nap || 0));
          p.vx += (n1(p.seed + time * 3 + p.y * 0.01) - 0.5) * 240 * self._bd.tb * dts;
          p.vx *= Math.pow(0.3, dts);
          if (S.stir > 0.01) {
            // grattatina: il corpo viene mescolato, le fiammelle girano attorno al centro
            const ddx = p.x - C.x, ddy = p.y - C.y, dd = Math.hypot(ddx, ddy) + 1;
            if (S.mst === 'frullato') {
              const pulse = Math.sin(time * 30 + p.seed);
              p.vx += ((n1(p.seed + time * 11) - 0.5) * 4200 + ddx / dd * pulse * 900) * S.stir * dts;
              p.vy += ((n1(p.seed * 1.7 + time * 11 + 3) - 0.5) * 4200 + ddy / dd * pulse * 900) * S.stir * dts;
            } else if (S.mst === 'mercurio') {
              p.vx += (Math.cos(S.fph ? S.fph[p.ly != null ? p.ly : 1] : time * 10) * 1500 + (n1(p.seed + time * 9) - 0.5) * 1800) * S.stir * dts;
              p.vy += (n1(p.seed * 1.3 + time * 9 + 4) - 0.5) * 1200 * S.stir * dts;
              if (S.fing) for (const f of S.fing) {
                const fx = p.x - (C.x + f.x), fy = p.y - (C.y + f.y), fd = Math.hypot(fx, fy) + 1, Rf = R * 0.32;
                if (fd < Rf) { const push = (1 - fd / Rf) * 5200 * f.w * S.stir; p.vx += fx / fd * push * dts; p.vy += fy / fd * push * dts; }
              }
            } else if (S.mst === 'olio') {
              p.vx += (n1(p.seed + time * 4) - 0.5) * 700 * S.stir * dts;
              p.vy += (n1(p.seed * 1.7 + time * 4 + 3) - 0.5) * 700 * S.stir * dts;
            } else {
              // vortice turbolento: gira forte attorno al centro e si sfilaccia
              const sw = 1700 * (dd < R * 1.4 ? 1 : 0.5);
              p.vx += ((-ddy / dd) * sw + (n1(p.x * 0.03 + time * 3) - 0.5) * 2600) * S.stir * dts;
              p.vy += ((ddx / dd) * sw + (n1(p.y * 0.03 + time * 3 + 7) - 0.5) * 2600) * S.stir * dts;
            }
          }
          p.x += p.vx * dts; p.y += p.vy * dts;
          // niente urti contro le pareti: verso i bordi la luce sfuma da sola (vedi sfumatura dei bordi)
          fire[n++] = p;
        }
        fire.length = n;
        // fumo di luce: pochi sbuffi grandi e tenui che salgono, si allargano e svaniscono
        if (S.alpha > 0.05 && S.mode !== 'gelatina' && !(S.fire > 0.1)) {
          smokeAcc += dts * self._bd.wi * (13 - 8 * (S.nap || 0));
          while (smokeAcc >= 1) {
            smokeAcc -= 1;
            wisps.push({ x: C.x + (Math.random() - 0.5) * RB * 0.9, y: C.y - RB * rnd(0.3, 0.75), z: C.z, vx: -C.vx * 0.12 + rnd(-16, 16), vy: -rnd(55, 105), age: 0, life: rnd(1.3, 2.3), r: RB * rnd(0.3, 0.5), seed: Math.random() * 100 });
          }
        }
        {
          let w = 0;
          for (const p of wisps) {
            p.age += dts; if (p.age >= p.life) continue;
            p.vx += (n1(p.seed + time * 1.1) - 0.5) * 110 * dts; p.x += p.vx * dts; p.y += p.vy * dts;
            const u = p.age / p.life, al = Math.sin(Math.PI * Math.pow(u, 0.6)) * 0.10 * A, rr = p.r * (0.7 + 1.1 * u), tw = Math.sin(p.seed + u * 4) * rr * 0.35;
            const c = vivid(mix3(cM, cO, 0.3 + 0.6 * u), 1.4);
            blob(c, p.x + tw, p.y, rr, al, p.z); blob(c, p.x - tw * 0.8, p.y - rr * 0.55, rr * 0.75, al * 0.8, p.z);
            wisps[w++] = p;
          }
          wisps.length = w;
        }
        if (mt) matBody(mt, Reff * BODY * 0.82, A, cO, cM, cC);
        // velo sottile che segue la forma (niente cerchi)
        const m = spine.length;
        for (let i = 0; i < m; i++) {
          const sv = i / (m - 1), p = spine[i];
          blob(cO, p.x, p.y, RB * 2.0 * Math.pow(1 - sv, 1.1) + 2, 0.045 * A * nearK, p.z);
        }
        for (const p of fire) {
          const s = p.age / p.life;
          const r = p.r * (0.92 - s * 0.5);   // in cima restano ciuffi morbidi, non puntini
          // passaggio graduale: azzurro chiaro -> azzurro -> blu, con sfumature morbide
          const cAz = mix3(cM, cO, 0.35);
          let c = s < 0.2 ? mix3(cC, cM, 0.8 + 0.2 * smoothst(0, 0.2, s))
            : s < 0.55 ? mix3(cM, cAz, smoothst(0.2, 0.55, s))
            : mix3(cAz, cO, smoothst(0.55, 1, s));
          const a = smoothst(0, 0.3, s) * Math.pow(1 - s, 1.1) * 0.33 / Math.sqrt(QL[ql][2]) * self._bd.al * A; // nascono tenui: niente accumulo bianco al centro
          const aqk = (0.35 + 0.65 * (p.aq || 0)) * 0.95 * (self._hueOn ? 0 : 1) * Math.max(0, 1 - 2.2 * S.tint) * (1 - (S.purp || 0));
          if (aqk > 0.01) { const ca = aquaOf(s); c[0] += (ca[0] - c[0]) * aqk; c[1] += (ca[1] - c[1]) * aqk; c[2] += (ca[2] - c[2]) * aqk; }
          const tfk = (0.15 + 0.85 * (p.tf || 0)) * 0.9 * (self._hueOn ? 0 : 1) * Math.max(0, 1 - 2.2 * S.tint) * (1 - (S.purp || 0));
          if (tfk > 0.01) { const ct = tiffOf(s); c[0] += (ct[0] - c[0]) * tfk; c[1] += (ct[1] - c[1]) * tfk; c[2] += (ct[2] - c[2]) * tfk; }
          if (self._bd.deep) { const dk = clamp(Math.hypot((p.x - C.x) / (RB * 0.95), (p.y - C.y + RB * 0.05) / (RB * 1.25)) * 1.25 - 0.45, 0, 1) * self._bd.deep * (1 - (S.purp || 0)) * Math.max(0, 1 - 2 * S.tint); if (dk > 0.01) c = mix3(c, [0, 70, 255], dk); }
          if (S.lobes && S.mode === 'vieni') { const L = S.lobes[S.mst === 'mercurio' && p.ly != null ? p.ly : Math.floor(p.seed) % 3]; blob(vivid(c, 1.55), p.x + L[0], p.y + L[1], r * 0.9, a * 1.15, p.z); }
          else blob(vivid(c, 1.55), p.x, p.y, r, a, p.z);
        }
        const shK = self._shade == null ? 1 : self._shade;
        if (!mt && shK > 0) {
          // sfumature scure: stesso colore del corpo ma piu' profondo. Nascono a gruppi, in punti e momenti a caso,
          // salgono e si torcono con la nebbia, si allungano e svaniscono
          if (S.alpha > 0.05) {
            shadeAcc += dts * 48 * QL[ql][2] * (0.35 + 1.3 * n1(time * 0.8 + 40));
            while (shadeAcc >= 1) {
              shadeAcc -= 1; const gr = Math.floor(time * 2.3) * 7.3 + Math.floor(Math.random() * 6) * 31.7, a = h(gr) * 6.283 + rnd(-0.4, 0.4), q = (0.2 + 0.8 * Math.sqrt(h(gr + 5))) * rnd(0.85, 1.15);
              shade.push({ x: C.x + Math.cos(a) * q * RB * 0.8, y: C.y + Math.sin(a) * q * RB * 0.62, z: C.z, vx: rnd(-8, 8), vy: -rnd(18, 55), age: 0, life: rnd(0.9, 1.9) * TR[self._trail || 1][2] * 0.8, r: RB * rnd(0.11, 0.23), seed: Math.random() * 100 });
            }
          }
          let w = 0; const cd = mix3(vivid(mix3(cO, cM, 0.18), 1.3), [0, 0, 0], 0.3);
          ctx.globalCompositeOperation = 'source-over';
          for (const p of shade) {
            p.age += dts; if (p.age >= p.life) continue;
            p.vy -= 105 * dts * (1 - 0.72 * (S.nap || 0)); p.vx += (n1(p.seed * 0.15 + time * 1.7 + p.y * 0.012) - 0.5) * 210 * dts; p.vx *= Math.pow(0.35, dts); p.x += (p.vx + C.vx * 0.8) * dts; p.y += (p.vy + C.vy * 0.8) * dts;
            const u = p.age / p.life, ins = 1 - smoothst(0.75, 1.15, Math.hypot((p.x - C.x) / (RB * 0.95), (p.y - C.y + RB * 0.35) / (RB * 1.35))), al = Math.sin(Math.PI * Math.pow(u, 0.75)) * (0.27 + 0.2 * (shK - 1)) * ins * A, l = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / l, uy = p.vy / l, r = p.r * (0.75 + 0.55 * u);
            for (let k = -1; k <= 1; k++) blob(cd, p.x + ux * r * 0.5 * k + uy * Math.sin(p.seed + u * 5 + k) * r * 0.22, p.y + uy * r * 0.5 * k - ux * Math.sin(p.seed + u * 5 + k) * r * 0.22, r * (1.1 - 0.15 * Math.abs(k)), al * 1.15 * (1 - 0.25 * Math.abs(k)), p.z);
            shade[w++] = p;
          }
          shade.length = w; ctx.globalCompositeOperation = 'screen';
        } else shade.length = 0;
        if (self._bd.heart) {   // cuore di luce che batte
          const bt = 1 + 0.1 * Math.pow(Math.max(0, Math.sin(time * 5.2)), 6) + 0.07 * Math.pow(Math.max(0, Math.sin(time * 5.2 - 0.9)), 6), hy = C.y - RB * 0.3;
          blob([90, 225, 255], C.x, hy, RB * 0.78 * bt, 0.55 * A); blob([200, 250, 255], C.x, hy, RB * 0.46 * bt, 0.75 * A); blob([255, 255, 255], C.x, hy, RB * 0.24 * bt, 0.95 * A);
        }
        if (self._bd.st) {      // polvere di stelle dentro il corpo
          for (let i = 0; i < 46; i++) {
            const u = (h(i * 3.1) + time * (0.05 + 0.07 * h(i * 7.7))) % 1, an = h(i * 1.7) * 6.28 + time * 0.25 * (h(i) - 0.5), rr = Math.sqrt(h(i * 5.3)) * 0.62 * (1 - 0.5 * u);
            const x = C.x + Math.cos(an) * rr * RB, y = C.y + RB * (0.28 - 1.35 * u) + Math.sin(an) * rr * RB * 0.3, tw = Math.pow(0.5 + 0.5 * Math.sin(time * (2 + 4 * h(i * 9)) + i), 3);
            const sz = RB * (0.07 + 0.13 * h(i * 2.3)) * (0.5 + tw); blob([170, 235, 255], x, y, sz * 1.5, 0.5 * tw * A); blob([255, 255, 255], x, y, sz * 0.55, (0.35 + tw) * A);
          }
        }
      } else if (kind === 'candela') {
        // fiamma "a candela": forma liscia e continua, bordo sfumato, cuore luminoso, ondeggia piano
        const N = spine.length;
        if (N < 2) return;
        const shape = (mul) => {
          const L = [], Rr = [];
          for (let i = 0; i < N; i++) {
            const s = i / (N - 1), p = spine[i];
            const prof = Math.pow(1 - s, 0.9) * (1 + 0.35 * Math.sin(Math.PI * Math.min(1, s / 0.25)));
            const fl = 1 + 0.12 * (n1(time * 6 + i * 0.5) - 0.5) * s * (1 + 2 * S.tint);
            const w = RB * 1.05 * prof * fl * mul;
            const sw = (n1(time * 3 + i * 0.3) - 0.5) * RB * 0.35 * s * s;
            L.push([sqx(p.x + p.nx * (w + sw)), sqy(p.y + p.ny * (w + sw))]);
            Rr.push([sqx(p.x - p.nx * (w - sw)), sqy(p.y - p.ny * (w - sw))]);
          }
          const p0 = spine[0], tx = p0.ny, ty = -p0.nx, w0 = RB * 1.05 * mul;
          ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
          for (const q of L) ctx.lineTo(q[0], q[1]);
          for (let i = N - 1; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]);
          // base arrotondata
          for (let a = 0; a <= 12; a++) {
            const an = Math.PI * a / 12, cx = -p0.nx * Math.cos(an) - tx * Math.sin(an), cy = -p0.ny * Math.cos(an) - ty * Math.sin(an);
            ctx.lineTo(sqx(p0.x + cx * w0), sqy(p0.y + cy * w0));
          }
          ctx.closePath(); ctx.fill();
        };
        for (const st of [[1.5, cO, 0.32, 0.38], [1.0, cM, 0.45, 0.2], [0.55, cC, 0.7, 0.12]]) {
          ctx.filter = blurPx(RB * st[3]);
          ctx.globalAlpha = st[2] * A; ctx.fillStyle = rgb(st[1]);
          shape(st[0]);
        }
        ctx.filter = 'none';
      }
      ctx.globalCompositeOperation = 'screen';
    };

    // ---- COLPO DI MAGIA: flash bianco + scintille sempre diverse
    let msp = [], mq = [], mlast = 0, hitT = -1, hitK = 'finite', thr = -1, z0 = 0, knock = false, pre = 0, preT = 0, zs = 0;
    // un colore per incantesimo: [rgb, tinta delle scintille]
    const COL = { crucio: ['255,40,50', 355], incendio: ['255,135,25', 28], gelatina: ['180,85,255', 275], accio: ['255,205,55', 46],
      finite: ['70,190,255', 202], depulso: ['190,215,255', 222], expecto: ['150,240,255', 188] };
    const art = {};   // immagini del colpo, create una sola volta per colore
    const make = (rgb, stops) => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
      const q = g.createRadialGradient(256, 256, 0, 256, 256, 256); stops.forEach((s) => q.addColorStop(s[0], 'rgba(' + (s[2] || rgb) + ',' + s[1] + ')'));
      g.fillStyle = q; g.fillRect(0, 0, 512, 512); return c; };
    const hit = (dt, X, Y, U) => {
      if (hitT < 0) return; hitT += dt; if (hitT > 0.95) { hitT = -1; return; }
      const rgb = COL[hitK][0], W = cv.width, H = cv.height;
      const a = art[hitK] || (art[hitK] = {
        core: make(rgb, [[0, 1, '255,255,255'], [0.12, 0.86, '255,255,255'], [0.24, 0.62], [0.38, 0.38], [0.52, 0.2], [0.66, 0.09], [0.82, 0.025], [1, 0]]),
        ring: make(rgb, [[0, 0], [0.3, 0.01], [0.45, 0.05], [0.57, 0.15], [0.66, 0.29], [0.72, 0.36], [0.78, 0.31], [0.85, 0.17], [0.92, 0.05], [1, 0]]) });
      const draw1 = (img, r, al) => { if (al <= 0.01) return; ctx.globalAlpha = Math.min(1, al); ctx.drawImage(img, X - r, Y - r, 2 * r, 2 * r); };
      ctx.globalCompositeOperation = 'lighter';
      // 1) impatto: lampo su Piwo e luce tenue nel box
      const i = Math.min(1, hitT / 0.04) * Math.max(0, 1 - hitT / 0.35);
      draw1(a.core, U * (1.6 + hitT * 4), i); draw1(a.core, Math.min(W, H) * 0.8, i * 0.34);
      // 2) onda
      const w = (hitT - 0.08) / 0.75;
      if (w > 0 && w < 1) draw1(a.ring, U + (Math.max(U * 1.5, Math.min(U * 5.2, Math.min(W, H) * 0.66)) - U) * (1 - Math.pow(1 - w, 3)), 1.5 * Math.pow(1 - w, 1.8));
      ctx.globalAlpha = 1;
      if (thr < 0 && hitT < 0.3) { C.x += Math.sin(hitT * 90) * 5 * (1 - hitT / 0.3); }   // sobbalzo
    };
    // DEPULSO / STUPEFICIUM: l'opposto di Accio, scaraventato in fondo al box
    self._throw = () => { pre = 0; thr = 0; z0 = C.z; knock = false; Bh.kind = 'face'; Bh.t = 0; S.squint = 0; self._play('whoosh'); };
    const fling = (dt) => {
      if (thr < 0) return; thr += dt;
      if (thr > 2.6 || S.mode !== 'normal') { thr = -1; S.squint = 0; return; }
      if (!knock && thr >= 0.36) { knock = true; self._play('wood'); }   // tocca il fondo: TOC
      const u = Math.min(1, thr / 0.45), out = 1 - Math.pow(1 - u, 3), far = DEPTH * 0.98;
      C.z = C.tz = Math.min(DEPTH, z0 + (far - z0) * out);   // sbalzato in fondo e basta: nessun rimbalzo
      C.x += (VX - C.x) * Math.min(1, dt * 3); C.tx = C.x; C.ty = C.y; C.vx = C.vy = C.vz = 0;
      S.squint = thr < 1.4 ? 1 : 0; Bh.kind = 'face'; Bh.t = 0;
    };
    self._unthrow = () => { if (thr >= 0 || pre) { pre = 0; thr = -1; S.squint = 0; calmAfter(); } };
    const MR = (a, b) => a + Math.random() * (b - a);
    const mkSpr = (rgb) => {
      const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
      const blob = (rx, ry, ang, a) => {
        g.save(); g.translate(48, 48); g.rotate(ang); g.scale(rx, ry);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        q.addColorStop(0, 'rgba(255,255,255,' + a + ')'); q.addColorStop(0.3, 'rgba(' + rgb + ',' + a * 0.7 + ')'); q.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      };
      blob(26, 26, 0, 0.45); blob(48, 2.6, 0, 1); blob(48, 2.6, Math.PI / 2, 1);
      blob(22, 1.8, Math.PI / 4, 0.8); blob(22, 1.8, -Math.PI / 4, 0.8); blob(9, 9, 0, 1);
      return c;
    };
    // batuffolo di luce sfumata (senza bordi), per scie e fumo
    const mkSoft = (rgb) => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0, 0.9], [0.15, 0.55], [0.35, 0.26], [0.6, 0.09], [0.8, 0.025], [1, 0]].forEach((k) => q.addColorStop(k[0], 'rgba(' + rgb + ',' + k[1] + ')'));
      g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c;
    };
    // quattro toni per incantesimo: bianco caldo, chiaro, pieno, profondo. Expecto resta di tutti i colori
    const sets = {};
    const toneSet = (k) => {
      if (sets[k]) return sets[k];
      const c = (COL[k] || COL.finite)[0].split(',').map(Number), up = (u) => c.map((v) => Math.round(v + (255 - v) * u)).join(',');
      const L = k === 'expecto' ? ['255,255,255', '255,226,150', '150,235,255', '215,180,255'] : ['255,255,255', up(0.6), up(0.3), up(0.08)];
      return (sets[k] = { spr: L.map(mkSpr), soft: L.map(mkSoft) });
    };
    const puff = (X, Y, w, h, ang, al, seed, k) => {
      const soft = toneSet(k).soft;
      ctx.save(); ctx.translate(X, Y); ctx.rotate(ang); ctx.globalAlpha = Math.max(0, Math.min(1, al));
      ctx.drawImage(soft[Math.abs(Math.floor(seed * 7)) % soft.length], -w / 2, -h / 2, w, h); ctx.restore();
    };
    const glint = (X, Y, size, al, seed, k) => {
      const spr = toneSet(k).spr;
      const tw = 0.6 + 0.4 * Math.sin(performance.now() / 55 + seed * 37), d = size * (0.7 + 0.5 * tw);
      ctx.globalAlpha = Math.max(0, Math.min(1, al * (0.45 + 0.75 * tw)));
      ctx.drawImage(spr[Math.abs(Math.floor(seed * 7)) % spr.length], X - d / 2, Y - d / 2, d, d);
      ctx.globalAlpha = 1;
    };
    self._spell = (kind) => {
      const now = performance.now(); if (mlast && now - mlast < 1000) return; mlast = now;
      hitK = COL[kind] ? kind : 'finite'; hitT = 0; mq = []; self._spells = (self._spells || 0) + 1;
      const waves = Math.floor(MR(1, 4));
      for (let w = 0; w < waves; w++) {
        const type = Math.floor(MR(0, 5)), dir = MR(0, 7), wide = Math.random() < 0.5 ? MR(0.5, 1.8) : 6.28;
        const n = Math.floor(MR(16, 30)), spd = MR(0.4, 5), tw = MR(-0.09, 0.09);
        const hue = COL[hitK][1], sat = Math.random() < 0.15 ? 0 : 100;
        mq.push({ wait: 0.18 + w * MR(0.15, 0.4), go() {
          for (let i = 0; i < n; i++) msp.push({ k: hitK, type: type, a: dir + MR(-wide / 2, wide / 2), r: MR(1.0, type === 3 ? 2.8 : 2.0),
            v: type === 3 ? MR(0, 0.006) : spd * MR(0.006, 0.028), tw: type === 2 ? tw * MR(0.5, 1.5) : 0,
            s: MR(0.12, type === 1 ? 0.5 : 0.32), l: 1, dec: MR(0.009, 0.022), wait: type === 3 ? MR(0, 0.5) : 0,
            c: 'hsla(' + (hue + MR(-15, 15)) + ',' + sat + '%,' + MR(68, 92) + '%,' });
        } });
      }
    };
    // ---- EXPECTO FATUUS: creatura nascosta che poi esce piano piano dal terreno
    const WAIT = 0.8, RISE = 4, APP = WAIT + RISE + 0.5;   // prima le stelline, poi la salita
    let apT = -1, apStart = 0, buf = null, hideAt = -1e9;
    // suono dell'apparizione: soffio che sale + campanellini
    const chime = () => {
      try {
        const ac = self._ac; if (!ac) return; const t = ac.currentTime;
        const note = (f0, f1, at, dur, vol, type) => {
          const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
          o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
          g.gain.setValueAtTime(0.0001, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + Math.min(dur * 0.4, 1.5));
          g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
          o.connect(g); g.connect(ac.destination); o.start(t + at); o.stop(t + at + dur + 0.05);
        };
        note(110, 440, 0, 5.8, 0.12, 'triangle'); note(220, 660, 0.4, 5.4, 0.08); note(331, 990, 1.5, 4.3, 0.05);
        const sc = [1047, 1319, 1568, 1760, 2093, 2637];
        for (let i = 0; i < 26; i++) { const f = sc[Math.floor(Math.random() * sc.length)]; note(f, f, 0.2 + i * 0.21 + Math.random() * 0.12, 0.5, 0.02 + 0.03 * (i / 26)); }
      } catch (e) {}
    };
    self._setHidden = (on) => { if (on && !self._hidden) hideAt = time > 1 ? performance.now() : -1e9; self._hidden = !!on; apT = -1; };
    self._appear = () => { if (!self._hidden || apT >= 0) return false; apT = 0; apStart = performance.now(); hitK = 'expecto'; hitT = 0; msp = []; mq = []; chime(); return true; };
    const emerge = (dt) => {
      if (!self._hidden) return;
      const fd = (performance.now() - hideAt) / 700;
      if (apT < 0 && fd < 1) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.max(0, fd); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore(); return; }
      if (S.mode !== 'normal') {   // nascosta durante un incantesimo: nel buio si rimette tutto a posto
        Object.assign(S, { stir: 0, lobes: null, fing: null, ftr: null, fph: null, smile: false, tgt: null, tint: 0, xeye: 0, alpha: 1, smear: null }); exp = []; sparks = []; flame = []; endFx(); S.squint = 0;
      }
      // tenuta ferma al centro finche' e' nascosta o sta uscendo
      C.x = C.tx = VX; C.y = C.ty = VY; C.z = C.tz = 150; C.vx = C.vy = C.vz = 0; C.turnT = 0; C.pitchT = 0; Bh.kind = 'face'; Bh.t = 0;
      const W = cv.width, H = cv.height;
      if (apT < 0) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore(); return; }
      apT = (performance.now() - apStart) / 1000;   // tempo reale: non rallenta se cala la fluidita'
      const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
      const lit = sm(apT / 1.1), u = sm((apT - WAIT) / RISE), loose = 1 - u;
      const U = R * scaleAt(C.z) * view.s, X = view.ox + VX * view.s, Y = view.oy + VY * view.s;
      const floor = Math.min(H - 0.5 * U, Y + 2 * U), stretch = 1 + 0.55 * loose, thin = 1 - 0.45 * loose;
      const off = loose * (floor - Y + 4 * U * stretch);
      if (u < 1) {
        // UN solo disegno per fotogramma (niente fettine, quindi niente righe): la luce cresce dal terreno
        const hw = Math.min(3.4 * U, X, W - X), hh = Math.min(3.8 * U, Y, H - Y), Q = 1;
        const bw = Math.ceil(2 * hw * Q), bh = Math.ceil(2 * hh * Q);
        if (!buf) buf = document.createElement('canvas');
        if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
        const b = buf.getContext('2d');
        const sx = 0.3 + 0.7 * u, sy = 0.08 + 0.92 * u, cy = floor + (Y - floor) * u;
        b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, bw, bh);
        b.drawImage(cv, X - hw, Y - hh, 2 * hw, 2 * hh, 0, 0, bw, bh);
        b.globalCompositeOperation = 'destination-in'; b.save(); b.translate(bw / 2, bh / 2); b.scale(bw / 2, bh / 2);
        const m = b.createRadialGradient(0, 0, 0.5, 0, 0, 1);
        m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = m; b.fillRect(-1, -1, 2, 2); b.restore();
        // dissolvenza morbida nel terreno
        const yb = (dy) => ((dy - cy) / (2 * hh * sy) + 0.5) * bh;
        const y0 = yb(floor - 0.6 * U), y1 = Math.max(y0 + 1, yb(floor + 0.5 * U));
        const fg = b.createLinearGradient(0, y0, 0, y1);
        fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,' + loose + ')');
        b.globalCompositeOperation = 'destination-out'; b.fillStyle = fg; b.fillRect(0, y0, bw, Math.max(0, bh - y0));
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        if (apT > WAIT) {
          const sway = Math.sin(apT * 3.1) * 0.16 * loose, breath = 1 + Math.sin(apT * 5.3) * 0.07 * loose;
          ctx.globalAlpha = sm(u * 2.5);
          ctx.setTransform(sx * breath, 0, sway, sy, X, cy);
          ctx.drawImage(buf, -hw, -hh, 2 * hw, 2 * hh);
          if (Math.random() < loose * 0.35) msp.push({ k: 'expecto', type: 4, oy: (cy - Y) / U, a: -Math.PI / 2 + MR(-1.1, 1.1), r: MR(0.2, 0.7), v: MR(0.004, 0.012), tw: 0,
            s: MR(0.3, 0.55), l: 1, amp: 0.8, dec: 0.02, wait: 0, c: 'hsla(195,100%,80%,' });
        }
        ctx.restore();
      }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      // luce sul terreno
      const glow = lit * (1 - sm((apT - 4.5) / 1.5));
      ctx.globalCompositeOperation = 'lighter'; ctx.translate(X, floor); ctx.scale(1, 0.18);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, U * 2.2);
      rg.addColorStop(0, 'rgba(160,240,255,' + 0.8 * glow + ')'); rg.addColorStop(1, 'rgba(0,120,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, U * 2.2, 0, 7); ctx.fill();
      ctx.restore();
      // stelline per tutta l'apparizione: all'inizio invisibili, poi sempre piu' luminose
      for (let i = 0; i < 2; i++) {
        if (msp.length > 60) break;
        const ground = apT < WAIT + 0.3 || Math.random() < 0.6;
        const px = MR(-1.8, 1.8), py = ground ? (floor - Y) / U + MR(-0.25, 0.1) : MR(Math.min(1.4, off / U - 2), (floor - Y) / U);
        msp.push({ k: 'expecto', type: Math.random() < 0.75 ? 0 : 3, a: Math.atan2(py, px), r: Math.hypot(px, py), v: MR(0, 0.008), tw: 0,
          s: MR(0.1, 0.3), l: 1, amp: lit, dec: MR(0.012, 0.03), wait: 0, c: 'hsla(' + MR(40, 200) + ',100%,' + MR(70, 92) + '%,' });
      }
      if (apT >= APP) { self._hidden = false; apT = -1; pickBehavior(); }
    };
    self._fxDraw = (dt) => {
      emerge(dt);
      const f = dt * 60;
      mq = mq.filter((w) => { w.wait -= dt; if (w.wait <= 0) { w.go(); return false; } return true; });
      msp = msp.filter((p) => p.l > 0);
      const k = scaleAt(C.z), X0 = view.ox + (VX + (C.x - VX) * k) * view.s, Y0 = view.oy + (VY + (C.y - VY) * k) * view.s, U = R * k * view.s;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.lineCap = 'round';
      for (const p of msp) {
        if (p.wait > 0) { p.wait -= dt; continue; }
        p.l -= p.dec * f; if (p.l <= 0) continue; p.r += p.v * f; p.a += p.tw * f;
        const al = p.amp == null ? p.l : p.amp * Math.sin(Math.PI * (1 - p.l));
        const cs = Math.cos(p.a), sn = Math.sin(p.a), X = X0 + cs * p.r * U, Y = Y0 + ((p.oy || 0) + sn * p.r) * U, z = p.s * (p.amp == null ? p.l : 0.4 + 0.6 * al) * U;
        ctx.strokeStyle = ctx.fillStyle = p.c + al + ')'; ctx.lineWidth = Math.max(1.5, U * 0.025);
        if (p.seed == null) p.seed = Math.random() * 9;
        const d = Math.max(10, z);
        if (p.type === 0 || p.type === 3) glint(X, Y, d * (p.type === 3 ? 2.2 : 3.6), al, p.seed, p.k);
        else if (p.type === 1) { puff(X, Y, d * 5, d * 0.9, p.a, al, p.seed, p.k); glint(X + cs * d, Y + sn * d, d * 1.8, al, p.seed, p.k); }   // scia di luce
        else if (p.type === 2) { puff(X, Y, d * 2.6, d * 2.6, 0, al, p.seed, p.k); puff(X, Y, d * 0.8, d * 0.8, 0, al, 0, p.k); }               // lucciola
        else puff(X + Math.sin(p.seed + p.r * 3) * d, Y, d * 4.5, d * 3, p.a + p.r, al * 0.45, p.seed, p.k);                              // sbuffo di fumo
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      hit(dt, X0, Y0, U); fling(dt);
      ctx.restore();
    };

    // ---- draw(): disegno
    const draw = () => {
      const dpr = Math.min(QL[ql][0], window.devicePixelRatio || 1);
      const rect = cv.getBoundingClientRect();
      const cssW = Math.max(cv.clientWidth, rect.width), cssH = Math.max(cv.clientHeight, rect.height);
      if (!cssW || !cssH) return;
      const cw = Math.round(Math.min(3000, cssW * dpr)), ch = Math.round(Math.min(3000, cssH * dpr));
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      // scena larga quanto lo schermo, alta sempre 440: stessa scala in x e y
      const nLW = Math.max(LH, LH * cw / ch);
      if (Math.abs(nLW - LW) > 0.5) {
        const sh = (nLW - LW) / 2;
        LW = nLW; VX = LW / 2;
        C.x += sh; C.tx += sh;
        for (const arr of [trail, shade, wisps, fire, tongues, flame, drips, exp, sparks]) for (const p of arr) if (p && p.x != null) p.x += sh;
        for (const tr of eyeTrail) for (const p of tr) p.x += sh;
        for (const tr of eyeTongues) for (const p of tr) p.x += sh;
        if (S.bx != null) S.bx += sh;
        if (S.cx != null) S.cx += sh;
        if (S.tgt) S.tgt.x += sh;
        if (S.smear) S.smear.x += sh;
        if (S.ftr) for (const tr of S.ftr) for (const p of tr) p[0] += sh;
      }
      const s = Math.min(cw / LW, ch / LH);
      view.s = s; view.ox = (cw - LW * s) / 2; view.oy = (ch - LH * s) / 2;
      const Z = self._zone;
      let zpx = null;
      if (Z && Z.on) {
        // misure in dp (pixel CSS) -> pixel del canvas -> unita' di scena
        const k = cw / cssW, zw = Z.w * k, zh = Z.h * k;
        const right = Z.corner === 'tr' || Z.corner === 'br', bottom = Z.corner === 'bl' || Z.corner === 'br';
        zpx = { x: right ? cw - zw : 0, y: bottom ? ch - zh : 0, w: zw, h: zh, cx: right ? cw : 0, cy: bottom ? ch : 0 };
        zone = { x0: (zpx.x - view.ox) / s, y0: (zpx.y - view.oy) / s, x1: (zpx.x + zw - view.ox) / s, y1: (zpx.y + zh - view.oy) / s };
      } else zone = null;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch);
      ctx.setTransform(s, 0, 0, s, view.ox, view.oy);
      // rete di sicurezza: niente viene disegnato fuori dalla scatola
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, LW, LH); ctx.clip();
      // scia di gelatina rimasta sul vetro davanti (accio)
      if (S.smear && S.smear.a > 0.01) {
        const sm = S.smear, dz = scaleAt(sm.z), cOs = col('outer', 0), cMs = col('mid', 0);
        ctx.save(); ctx.translate(VX, VY); ctx.scale(dz, dz); ctx.translate(-VX, -VY);
        ctx.globalCompositeOperation = 'lighter';
        const n = Math.max(2, Math.round((sm.y1 - sm.y0) / 6) + 2);
        for (let i = 0; i < n; i++) {
          const y = sm.y0 + (sm.y1 - sm.y0) * i / (n - 1);
          blob(cOs, sm.x + (n1(i * 0.7) - 0.5) * 14, y, R * 0.95, 0.05 * sm.a);
          blob(cMs, sm.x + (n1(i * 0.7 + 3) - 0.5) * 10, y, R * 0.45, 0.06 * sm.a);
        }
        ctx.restore();
      }
      // prospettiva: piu' e' lontana, piu' e' piccola e vicina al centro della scena
      const dS = scaleAt(C.z);
      curDS = dS;
      ctx.translate(VX, VY); ctx.scale(dS, dS); ctx.translate(-VX, -VY);
      // scrollata dopo un urto
      ctx.translate(C.shx || 0, C.shy || 0);
      SQZ.l = VX - VX / dS; SQZ.r = VX + VX / dS; SQZ.t = VY - VY / dS; SQZ.b = VY + VY / dS; SQZ.zone = 0;   // niente piu' schiacciamento contro le pareti
      // ---- ectoplasma: sembra luce ma e' solido
      // contro una parete si schiaccia (piu' corto verso il muro, piu' largo nell'altro verso),
      // staccandosi rimbalza tremolando; negli scatti si allunga un po' nella direzione del moto
      if (bodyVisible()) {
        const dtj = S.dt || 0.016, Wb = R * BODY;
        const tgx = clamp(Math.min(C.x - SQZ.l, SQZ.r - C.x) / Wb, 0.55, 1);
        const tgy = clamp((C.y - SQZ.t) / (Wb * 0.9), 0.55, 1);
        JL.vx += ((tgx - JL.sx) * 180 - JL.vx * 9) * dtj; JL.sx += JL.vx * dtj;
        JL.vy += ((tgy - JL.sy) * 180 - JL.vy * 9) * dtj; JL.sy += JL.vy * dtj;
        const qx = clamp(JL.sx, 0.45, 1.15), qy = clamp(JL.sy, 0.45, 1.15);
        ctx.translate(C.x, C.y);
        ctx.scale(qx * (1 + (1 - qy) * 0.6), qy * (1 + (1 - qx) * 0.6));
        const spd = Math.hypot(C.vx, C.vy);
        if (spd > 20) {
          const st = Math.min(0.16, spd / 2600), an = Math.atan2(C.vy, C.vx);
          ctx.rotate(an); ctx.scale(1 + st * 0.35, 1 / (1 + st * 0.35)); ctx.rotate(-an);
        }
        ctx.translate(-C.x, -C.y);
        if (Math.abs(S.roll || 0) > 0.002) { ctx.translate(C.x, C.y + R * 0.25); ctx.rotate(S.roll); ctx.translate(-C.x, -C.y - R * 0.25); }
        if (S.spx !== 1 || S.spy !== 1) { ctx.translate(C.x, C.y); ctx.scale(S.spx, S.spy); ctx.translate(-C.x, -C.y); }
      } else { JL.sx = 1; JL.vx = 0; JL.sy = 1; JL.vy = 0; }
      ctx.globalCompositeOperation = 'lighter';

      const A = S.alpha * (S.gfade == null ? 1 : S.gfade) * (1 - 0.1 * (C.z / DEPTH)), tint = S.tint; // da lontano un po' piu' tenue
      // tipo di corpo: strati (attuale) | plasma | scintille | candela
      const CORPO = (self.props && self.props.corpo) || 'scintille';
      if (bodyVisible() && A > 0.005 && spine.length) {
        const Reff = R * S.pulse;
        lightOn();
        ctx.globalCompositeOperation = 'screen';
        const mlt = S.mode === 'gelatina' ? S.melt : 0;
        // vicinissimo al vetro (Accio) l'alone si stringe, cosi' non disegna una cornice
        nearK = 1 - 0.94 * smoothst(0.86, 1.05, scaleAt(C.z));
        if (mlt !== 0) {
          const yb = C.y + R * 0.9, sy = mlt > 0 ? 1 - 0.8 * mlt : 1 - mlt * 0.9, sx = mlt > 0 ? 1 + 0.9 * mlt : 1 + mlt * 0.45;
          ctx.save(); ctx.translate(C.x, yb); ctx.scale(sx, sy); ctx.translate(-C.x, -yb);
        }
        // corpo a strati
        const flAmp = 0.4 * (1 + 1.5 * tint);
        // proposta occhi scelta: attuale | maschera | lanterna | nucleo | cartoon
        const OV = (self.props && self.props.occhi) || 'ombra';
        const ES = { attuale: 1, maschera: 1.1, 'maschera noBK': 1.1, lanterna: 1.35, nucleo: 1.15, cartoon: 1.12, anello: 1.1, sfera: 1.2, ombra: 1.12, mix: 1.15 }[OV] || 1;
        const NUC = OV === 'nucleo' || OV === 'mix';
        // primo strato: bagliore largo e tenue che segue la forma della fiamma (sostituisce l'alone tondo)
        const layers = [['outer', 2.7, 1.0, 0.045, 19], ['outer', 1.8, 1.0, 0.1 * nearK, 1], ['mid', 1.2, 0.72, 0.17, 7], ['core', 0.76, 0.4, 0.22, 13]];
        for (const Ly of (CORPO === 'strati' ? layers : CORPO === 'scintille' ? layers.slice(1) : [])) {
          let c = Ly[0] === 'core' ? col(Ly[0], tint) : vivid(col(Ly[0], tint), 1.35);
          if (AQUA[Ly[0]]) c = q8(mix3(c, AQUA[Ly[0]], (self._hueOn ? 0 : 0.45) * Math.max(0, 1 - 2.2 * tint) * (1 - (S.purp || 0))));
          const m = Math.max(2, Math.round(spine.length * Ly[2]));
          for (let i = 0; i < m; i++) {
            const p = spine[i], sv = i / (m - 1);
            // proposta "nucleo": la parte piu' chiara del corpo sale sopra gli occhi
            if (NUC && Ly[0] === 'core' && sv < 0.35) continue;
            const headDim = (NUC && Ly[0] === 'mid') ? 0.45 + 0.55 * Math.min(1, sv / 0.3) : 1;
            const prof = Math.pow(1 - sv, 1.1) * (1 + 0.3 * Math.sin(Math.PI * Math.min(1, sv / 0.3)));
            const fl = 1 + flAmp * (n1(time * 8 + i * 0.7 + Ly[4]) - 0.5) * sv;
            const wob = (n1(time * 5 + i * 0.35 + Ly[4] * 2) - 0.5) * Reff * 0.9 * sv * sv;
            const rad = Reff * BODY * Ly[1] * prof * fl * (CORPO === 'scintille' ? 0.8 : 1) + 2;
            if (Ly[0] === 'core' && S.nap > 0.05) { blob(c, p.x, p.y, rad * (1 + 0.7 * S.nap), Ly[3] * A * (1 - 0.6 * S.nap), p.z); continue; }   // nel sonno niente macchia chiara al centro
            blob(c, p.x + p.nx * wob, p.y + p.ny * wob, rad, Ly[3] * self._bd.la[Ly[0] === 'outer' ? 0 : Ly[0] === 'mid' ? 1 : 2] * (0.55 + 0.45 * (1 - sv)) * headDim * A * (S.lobes && S.mode === 'vieni' ? 1 - 0.8 * S.stir : 1), p.z);
          }
        }
        // lingue
        const cO = col('outer', tint), cM = col('mid', tint), cC = col('core', tint);
        for (const g of (CORPO === 'strati' ? tongues : [])) {
          const sv = g.age / g.life;
          const a = Math.sin(Math.PI * Math.min(1, sv * 1.4)) * (1 - sv) * A;
          const r = g.r * (1 - sv * 0.5);
          blob(cO, g.x, g.y + r * 0.4, r * 2.2, 0.3 * a);
          blob(cM, g.x, g.y, r * 1.3, 0.55 * a);
          blob(cM, g.x, g.y - r * 0.6, r, 0.4 * a);
          blob(cC, g.x, g.y + r * 0.2, r * 0.6, 0.5 * a);
        }
        // riflesso di luce
        const lon = -0.55 + C.turn * 0.9, lat = 0.45 - C.pitch * 0.35;
        if (!NUC) if (CORPO === 'strati') blob(cC, C.x + 0.9 * Reff * Math.sin(lon) * Math.cos(lat), C.y - 0.9 * Reff * Math.sin(lat), 0.55 * Reff, 0.22 * A);

        if (CORPO !== 'strati') drawAltBody(CORPO, Reff, A, cO, cM, cC);
        if (mlt !== 0) ctx.restore();
        // grattatina: mescolando si aprono buchi nel corpo, come olio che galleggia sull'acqua
        if (S.mode === 'vieni' && S.stir > 0.02 && S.mst === 'mercurio' && S.ftr) {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          const sp0 = sprite([0, 0, 0]);
          S.ftr.forEach((tr, i) => {
            const w = S.fing ? S.fing[i].w : 1;
            // solco continuo: tra un punto e l'altro della scia riempio con tante macchie fitte
            for (let j = 0; j < tr.length - 1; j++) {
              const a0 = tr[j], a1 = tr[j + 1];
              const r0 = R * (0.16 - 0.008 * j) * S.stir * w, r1 = R * (0.16 - 0.008 * (j + 1)) * S.stir * w;
              if (r0 <= 0.5) break;
              const dd = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), n = Math.max(1, Math.ceil(dd / (Math.min(r0, r1) * 0.35 + 0.5)));
              for (let q = 0; q < n; q++) {
                const u2 = q / n, x = a0[0] + (a1[0] - a0[0]) * u2, y = a0[1] + (a1[1] - a0[1]) * u2, r = r0 + (r1 - r0) * u2;
                ctx.globalAlpha = Math.min(1, 0.32 * (1 - (j + u2) / tr.length) * S.stir * w);
                ctx.drawImage(sp0, sqx(x) - r * 1.6, sqy(y) - r * 1.6, r * 3.2, r * 3.2);
              }
            }
          });
          ctx.restore();
        }
        if (S.mode === 'vieni' && S.stir > 0.02 && S.mst === 'vortice') {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          const hk = S.stir, sp0 = sprite([0, 0, 0]);
          for (let i = 0; i < 6; i++) {
            const life = n1(time * 1.6 + i * 13.7);                       // si aprono e si richiudono in fretta
            const open = smoothst(0.4, 0.7, life) * hk;
            if (open < 0.03) continue;
            // una striscia irregolare che segue il vortice: tante macchie di grandezza diversa lungo una curva
            const a0 = time * (3.5 + i * 0.4) + i * 1.9, rad = R * (0.25 + 0.5 * n1(i * 4.1 + time * 0.8));
            for (let j = 0; j < 8; j++) {
              const a = a0 + j * 0.11 * (1 + n1(i + j * 0.7 + time)), rr = rad * (1 + (n1(time * 2 + i * 3 + j) - 0.5) * 0.35);
              const hx = C.x + Math.cos(a) * rr, hy = C.y + Math.sin(a) * rr * 0.8;
              const r = R * (0.1 + 0.14 * n1(i * 7 + j * 1.3 + time * 1.5)) * open * (0.35 + 0.65 * Math.sin(Math.PI * (j + 0.5) / 8));
              ctx.globalAlpha = Math.min(1, 0.9 * open);
              ctx.drawImage(sp0, sqx(hx) - r * 1.7, sqy(hy) - r * 1.7, r * 3.4, r * 3.4);
            }
          }
          ctx.restore();
        }
        // pozza e gocce di ectoplasma (gelatina)
        if (S.mode === 'gelatina' || drips.length) {
          const floorY = S.mode === 'gelatina' && S.gfloor != null ? S.gfloor : VY + VY / dS - 6 - IN * 2.2, m = clamp(mlt, 0, 1);
          if (m > 0.02) {
            ctx.save(); ctx.translate(C.x, floorY); ctx.scale(1, 0.32); ctx.translate(-C.x, -floorY);
            blob(cO, C.x, floorY, R * (0.5 + 1.1 * m), 0.32 * m * A);
            blob(cM, C.x, floorY, R * (0.3 + 0.8 * m), 0.3 * m * A);
            blob(cC, C.x, floorY, R * (0.15 + 0.45 * m), 0.22 * m * A);
            ctx.restore();
          }
          for (const d of drips) {
            if (d.bubble) { const k = d.age / d.life; blob(cC, d.x, d.y, d.r * (1 + k), 0.5 * (1 - k) * A); continue; }
            if (d.ay == null) continue;
            const len = Math.max(0, d.y - d.ay), tl = d.st === 1 ? len * Math.max(0, d.th) : len;
            // attacco al corpo: un rigonfiamento da cui parte la colata
            blob(cM, d.ax, d.ay - d.r * 0.6, d.r * 2.2, 0.28 * A); blob(cC, d.ax, d.ay - d.r * 0.3, d.r * 1.2, 0.3 * A);
            const thin = d.st === 2 ? Math.max(0.25, d.th) : 1;
            // filo: piu' spesso vicino al corpo, sottilissimo in mezzo
            const n = Math.max(2, Math.ceil(tl / 6));
            for (let j = 0; j <= n; j++) {
              const u = j / n, y = d.ay + tl * u, x = d.ax + Math.sin(u * 3 + d.ph + d.age * 1.5) * 1.5 * u;
              const w = d.r * (0.28 + 0.8 * Math.pow(1 - u, 2.5)) * thin;
              blob(cM, x, y, w * 2.4, 0.18 * A);
              blob(cC, x, y, w, 0.26 * A);
            }
            // la goccia in fondo al filo (o il punto in cui tocca la pozza)
            if (d.st === 2) { blob(cM, d.ax, d.y, d.r * 1.8, 0.22 * A); continue; }
            blob(cO, d.ax, d.y, d.r * 2.3, 0.2 * A);
            blob(cM, d.ax, d.y, d.r * 1.35, 0.42 * A);
            blob(cC, d.ax, d.y - d.r * 0.25, d.r * 0.75, 0.4 * A);
          }
        }
        // lampo dell'accensione in testa (incendio)
        if (S.hflash > 0.01) { blob([255, 230, 170], C.x, C.y - R * 0.95, R * 0.7, 0.6 * S.hflash * A); blob([255, 255, 255], C.x, C.y - R * 0.95, R * 0.25, 0.8 * S.hflash * A); }
        // lampo dell'impatto (accio)
        if (S.flash > 0.01) blob([235, 250, 255], C.x, C.y, R * 0.95, 0.35 * S.flash * A);
        // Finite: un luccichio che annulla l'incantesimo
        if (S.sparkle > 0.01) { const g = S.sparkle; blob([200, 255, 245], C.x, C.y, R * (1 + 1.4 * (1 - g)), 0.4 * g * A); }
        // colpito dalla gelatina: lampo viola che si allarga
        if (S.gflash > 0.01) { const g = S.gflash; blob([170, 90, 255], C.x, C.y, R * (1.2 + 1.6 * (1 - g)), 0.55 * g * A); blob([245, 225, 255], C.x, C.y, R * 0.8 * g, 0.5 * g * A); }

        lightOff('source-over');
        // occhi 3D
        const Rs = 0.86 * Reff, EY = self._eyes, er = 0.25 * Reff * ES * EY.size * (S.eyeBig || 1);
        er0e = er;
        const ap = S.blinkT > 0 ? Math.abs(Math.cos(Math.PI * (1 - S.blinkT / BL))) : 1;
        // durante il battito si spegne anche l'alone: la chiusura si vede bene
        const apH = 0.25 + 0.75 * ap;
        const eyes = [];
        [-EY.sep, EY.sep].forEach((lon0, idx) => {
          const Lg = lon0 + C.turn * 0.95, B = -0.05 + EY.up - C.pitch * 0.4; // occhi un po' piu' in basso
          const ej = (S.ej && S.ej[idx]) || { x: 0, y: 0 };
          const jk = Math.min(1, 0.46 / EY.sep) * (EY.sep > 0.5 ? 0.75 : 1), jx = ej.x * jk, jy = ej.y * jk;   // occhi distanti: ballano meno, restano nel corpo
          eyes.push({ idx: idx, x: C.x + Rs * Math.sin(Lg) * Math.cos(B) + jx, y: C.y - Rs * Math.sin(B) + (S.eyeDy || 0) + jy, z: Math.cos(Lg) * Math.cos(B), L: Lg, B: B });
        });
        eyes.sort((a, b) => a.z - b.z);
        const dkc = col('dark', tint), ec = rgb(col('eye', tint));
        // strati della fiamma NERA: [colore, k, frazione, alpha, seed] come il corpo
        // piu' larga e tonda attorno all'occhio, poco a punta
        // colori BLU della fiammella degli occhi (con il crucio virano al rosso scuro)
        const tk = Math.round(tint * 10) / 10;
        const mixC = (a, b) => [a[0] + (b[0] - a[0]) * tk, a[1] + (b[1] - a[1]) * tk, a[2] + (b[2] - a[2]) * tk];
        const bOut = mixC([25, 75, 215], [170, 30, 10]), bMid = mixC([15, 60, 200], [140, 22, 6]), bCore = mixC([8, 35, 150], [95, 12, 2]);
        const blk = [[bOut, 2.1, 1.0, 0.3, 3], [bMid, 1.6, 0.8, 0.45, 9], [bCore, 1.15, 0.6, 0.7, 15]];
        const EN = 12, Lf = er * 1.7 * (1 + 0.35 * tint), lean = -C.vx * 0.0008;

        // proposta "maschera": una zona scura e morbida dietro tutti e due gli occhi, come un viso in ombra
        // "maschera noBK": come la maschera, ma invece del nero un tono scuro del colore del corpo
        if (OV === 'maschera' || OV === 'maschera noBK' || OV === 'mix' || OV === 'sfera') {
          const vs = eyes.filter((e) => e.z > 0.02);
          if (vs.length) {
            const mx = vs.reduce((s, e) => s + e.x, 0) / vs.length, my = vs.reduce((s, e) => s + e.y, 0) / vs.length;
            let mk = mixC([3, 8, 34], [40, 6, 0]);
            if (OV === 'maschera noBK') {
              const bc = mix3(col('outer', tint), AQUA.outer, (self._hueOn ? 0 : 0.45) * Math.max(0, 1 - 2.2 * tint) * (1 - (S.purp || 0)));
              mk = q8([bc[0] * 0.1, bc[1] * 0.1, bc[2] * 0.1]);
            }
            ctx.globalCompositeOperation = 'source-over';
            if (OV === 'maschera noBK') {
              // l'alone si disegna dopo, insieme al bianco, con la sua stessa forma
            } else {
              blob(mk, mx, my, er * 4.6, 0.5 * A);
              for (const e of vs) eblob(mk, e, 0, 0, er * 2.7, 0.65 * A);
            }
          }
        }

        // 1) aloni dietro agli occhi
        for (const e of eyes) {
          if (e.z <= 0.02) continue;
          e.vis = Math.min(1, (e.z - 0.02) / 0.25);
          e.rw = Math.max(0.3, er * Math.min(1.12, Math.cos(e.L) / Math.cos(self._eyes.sep)));   // di fronte tondi; girandosi si stringono (tridimensionalita')
          e.vis *= smoothst(0.05, 0.3, e.rw / er);   // l'occhio di taglio sfuma, non resta una lineetta
          // chiusi non spariscono: restano una linea spessa
          const rawH = Math.cos(e.B) / Math.cos(0.06) * ap * (1 - S.squint);
          e.rh = Math.max(er * 0.2, er * rawH * EY.tall);
          // quanto e' chiuso: da 0 (aperto) a 1 (chiuso -> resta solo la pennellata delle ciglia)
          e.cl = Math.max(0, Math.min(1, (0.42 - rawH) / 0.27));
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalCompositeOperation = 'source-over';
          const sd = e.idx * 31.7;
          // alone blu mobile e molto sfumato dietro l'occhio (nessuna punta):
          // tante macchie larghe e tenui che si spostano piano, respirano e cambiano forma
          ctx.globalCompositeOperation = 'source-over';
          if (OV === 'anello') {
            // proposta "anello": disco blu notte dietro l'occhio, crea lo stacco tra bianco e anello luminoso
            eblob(mixC([4, 12, 50], [50, 6, 0]), e, 0, 0, er * 2.2, 0.85 * e.vis * A);
            continue;
          }
          if (OV === 'maschera' || OV === 'maschera noBK' || OV === 'cartoon' || OV === 'mix' || OV === 'sfera') continue;
          const hk = OV === 'lanterna' ? 1.6 : 1;
          eblob(bOut, e, 0, 0, er * 3.3, 0.14 * hk * e.vis * A);
          for (let j = 0; j < 7; j++) {
            const ox = (n1(time * 0.9 + j * 3.1 + sd) - 0.5) * er * 0.9;
            const oy = (n1(time * 0.8 + j * 5.7 + sd + 40) - 0.5) * er * 0.7;
            const rr = er * (2.1 + 0.7 * n1(time * 1.3 + j * 2.3 + sd)) * (1 + 0.15 * tint);
            eblob(j % 2 ? bMid : bCore, e, ox, oy, rr, 0.13 * hk * e.vis * A);
          }
          ctx.globalCompositeOperation = 'source-over';
        }
        // 2) cerchi bianchi sopra, dopo tutte e due le fiamme
        const ecol = col('eye', tint);
        for (const e of eyes) {
          if (e.z <= 0.02) continue;
          const eb = er; // la forma ovale la da' eblob
          const va = e.vis * A;
          // il bianco: cerchio (tagliato dalla palpebra) oppure mezzaluna sorridente nel saluto
          // occhio felice "a ciglio": pennellata ad arco, esterno corto e arrotondato,
          // coda interna lunga che scende verso il centro del viso e si assottiglia
          const smilePts = () => {
            const d = e.x < C.x ? 1 : -1, kx = Math.max(0.35, e.rw / er);
            const P = [[-1.15, 0.25], [-0.55, -0.62], [0.55, -0.62], [1.0, 0.45]];
            const out = [];
            for (let i = 0; i <= 24; i++) {
              const t = i / 24, u = 1 - t;
              const bx = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
              const by = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
              const w = er * 0.34 * (0.6 + 0.4 * Math.sin(Math.PI * t * 0.9)) * (1 - 0.9 * t * t * t);
              out.push({ x: e.x + bx * er * d * kx, y: e.y + by * er, w: w });
            }
            return out;
          };
          // occhio chiuso: arco delle ciglia (pancia in basso), piu' spesso al centro e appuntito ai lati
          const lashPts = () => {
            const kx = Math.max(0.35, e.rw / er), out = [];
            for (let i = 0; i <= 20; i++) {
              const t = i / 20, u = t * 2 - 1;
              out.push({ x: e.x + u * er * 1.05 * kx, y: e.y + er * (0.1 + 0.24 * (1 - u * u)), w: er * 0.22 * Math.pow(Math.sin(Math.PI * t), 0.8) + er * 0.02 });
            }
            return out;
          };
          // occhio strizzato ">" (o "<"), come una pennellata: la punta verso il centro del viso e' spessa e appuntita,
          // il braccio di sopra e' lungo, pesante e arcuato verso l'alto, quello di sotto piu' corto e sottile;
          // tutte e due le braccia finiscono a punta verso l'esterno
          // m = 0: e' ancora il ciglio chiuso (le due braccia coincidono con l'arco), m = 1: ">" pieno
          const chevPts = (m) => {
            const d = e.x < C.x ? 1 : -1, kx = Math.max(0.35, e.rw / er), arms = [];
            const V = [0.72, 0.04];
            // [punto finale esterno, punto di controllo della curva, spessore massimo]
            for (const A of [[[-1.2, -0.7], [-0.2, -0.66], 0.6], [[-1.0, 0.66], [-0.15, 0.38], 0.46]]) {
              const P2 = A[0], P1 = A[1], W = A[2];
              // la punta interna sporge un poco oltre il vertice: le due braccia si incrociano e fanno lo spigolo
              const dx = V[0] - P1[0], dy = V[1] - P1[1], dl = Math.hypot(dx, dy);
              const P0 = [V[0] + dx / dl * 0.1, V[1] + dy / dl * 0.1];
              const out = [];
              for (let i = 0; i <= 22; i++) {
                const t = i / 22, u = 1 - t;
                const bx = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], by = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1];
                const w = er * W * Math.min(1, 0.35 + t / 0.12) * Math.pow(1 - t, 0.8);
                // lo stesso punto sul ciglio chiuso: dall'estremita' interna a quella esterna
                const lu = 1 - 2 * t, lx = lu * 1.05, ly = 0.1 + 0.24 * (1 - lu * lu), lw = er * (0.22 * Math.pow(Math.sin(Math.PI * t), 0.8) + 0.02);
                out.push({ x: e.x + (lx + (bx - lx) * m) * er * d * kx, y: e.y + (ly + (by - ly) * m) * er, w: Math.max(0.3, lw + (w - lw) * m) });
              }
              arms.push(out);
            }
            return arms;
          };
          // riempie la pennellata con spessore variabile (mul = quanto piu' larga)
          const fillStroke = (pts, mul, noCap) => {
            const L = [], Rr = [];
            for (let i = 0; i < pts.length; i++) {
              const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
              let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
              const hw = pts[i].w * mul / 2;
              L.push([pts[i].x - ty * hw, pts[i].y + tx * hw]); Rr.push([pts[i].x + ty * hw, pts[i].y - tx * hw]);
            }
            ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
            for (const q of L) ctx.lineTo(q[0], q[1]);
            for (let i = Rr.length - 1; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]);
            ctx.closePath(); ctx.fill();
            if (!noCap) { ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, pts[0].w * mul / 2, 0, Math.PI * 2); ctx.fill(); }
          };
          // occhio "di luce": niente bordo netto, sfuma verso l'esterno, ha volume e vibra appena
          // dk: se passato, disegna la stessa forma tutta in quel colore scuro (serve per l'alone "maschera noBK")
          const drawWhite = (edge, dk, ak) => {
            const vA = va * (ak == null ? 1 : ak);
            const ce = dk || col('eye', tint);
            const ed = dk || (Array.isArray(edge) ? edge : mixC([200, 235, 255], [255, 220, 190]));
            const c3 = (c) => Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]);
            const sh = 1 + 0.035 * Math.sin(time * 7.3 + e.idx * 2.1);
            ctx.globalCompositeOperation = 'source-over';
            if (S.smile) {
              // occhi felici a ciglio, con i bordi sfumati
              const sp = smilePts();
              for (const st of [[2.2, 0.14, ed], [1.5, 0.4, ed], [1, 1, dk || [255, 255, 255]]]) {
                ctx.globalAlpha = vA * st[1]; ctx.fillStyle = 'rgb(' + c3(st[2]) + ')';
                fillStroke(sp, st[0] * sh);
              }
              return;
            }
            const xe = (S.mode === 'crucio' || S.mode === 'stop') ? (S.xeye || 0) : 0;
            const cl = e.cl || 0;
            const shut = xe > 0.01 ? Math.max(cl, xe) : cl;
            if (xe > 0.01) {
              // crucio: l'occhio chiuso (ciglio ad arco) si trasforma piano piano in ">  <": la punta interna del ciglio
              // diventa lo spigolo e il ciglio si apre in due braccia. Colori del saluto, braccia piene (non trasparenti)
              const arms = chevPts(xe), edC = dk || [200, 235, 255];
              if (dk && xe > 0.05) {
                // per aloni e bagliori: riempie anche l'apertura tra le braccia, cosi' dietro non resta un "dente" di luce
                ctx.globalAlpha = vA * shut * xe * 0.4; ctx.fillStyle = 'rgb(' + c3(dk) + ')';
                ctx.beginPath(); ctx.moveTo(arms[0][0].x, arms[0][0].y);
                for (const q of arms[0]) ctx.lineTo(q.x, q.y);
                for (let k = arms[1].length - 1; k >= 0; k--) ctx.lineTo(arms[1][k].x, arms[1][k].y);
                ctx.closePath(); ctx.fill();
              }
              for (const st of [[1.7, 0.14, edC], [1.3, 0.4, edC], [1, 1, dk || [255, 255, 255]]]) {
                ctx.globalAlpha = vA * st[1] * shut; ctx.fillStyle = 'rgb(' + c3(st[2]) + ')';
                for (const arm of arms) fillStroke(arm, st[0] * sh, true);
              }
              if (shut > 0.99) return;
            } else if (cl > 0.01) {
              // occhio chiuso: pennellata delle ciglia ad arco verso il basso, assottigliata alle punte
              const lp = lashPts();
              for (const st of [[2.2, 0.14, ed], [1.5, 0.4, ed], [1, 1, dk || [255, 255, 255]]]) {
                ctx.globalAlpha = vA * st[1] * cl; ctx.fillStyle = 'rgb(' + c3(st[2]) + ')';
                fillStroke(lp, st[0] * sh);
              }
              if (cl > 0.99) return;
            }
            const vO = vA * (1 - shut);
            const kx = Math.max(0.05, e.rw / er) * sh, ky = Math.max(0.03, e.rh / er) * (2 - sh);
            const R1 = er * 1.12;
            ctx.save();
            ctx.translate(e.x, e.y); ctx.scale(kx, ky);
            const paint = (c2) => {
              const g = c2.createRadialGradient(0, -er * 0.22, 0, 0, 0, R1);
              g.addColorStop(0, dk ? 'rgba(' + c3(dk) + ',1)' : 'rgba(255,255,255,1)');
              g.addColorStop(0.5, 'rgba(' + c3(ce) + ',1)');
              g.addColorStop(0.78, 'rgba(' + c3(ed) + ',0.97)');
              g.addColorStop(0.9, 'rgba(' + c3(ed) + ',0.45)');
              g.addColorStop(1, 'rgba(' + c3(ed) + ',0)');
              c2.fillStyle = g;
              c2.beginPath(); c2.arc(0, 0, R1, 0, Math.PI * 2); c2.fill();
            };
            const bw = S.brow || 0;
            if (Math.abs(bw) > 0.02) {
              // occhio arrabbiato / preoccupato: la palpebra inclinata sfuma, non taglia
              const N = 192, k2 = (N / 2) / (R1 * 1.25);
              const off = self._lidCv || (self._lidCv = document.createElement('canvas'));
              if (off.width !== N) { off.width = N; off.height = N; }
              const g2 = off.getContext('2d');
              g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.globalAlpha = 1; g2.clearRect(0, 0, N, N);
              g2.setTransform(k2, 0, 0, k2, N / 2, N / 2);
              paint(g2);
              const dIn = e.x < C.x ? 1 : -1, y0 = -R1 + Math.abs(bw) * R1 * (bw > 0 ? 0.66 : 0.46), sl = bw * 0.6 * dIn;
              const nl = Math.hypot(sl, 1), nx = -sl / nl, ny = 1 / nl, soft = R1 * 0.32;
              const lg = g2.createLinearGradient(-nx * soft, y0 - ny * soft, nx * soft, y0 + ny * soft);
              lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
              g2.globalCompositeOperation = 'destination-out'; g2.fillStyle = lg; g2.fillRect(-4 * R1, -4 * R1, 8 * R1, 8 * R1);
              g2.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = vO; ctx.drawImage(off, -N / 2 / k2, -N / 2 / k2, N / k2, N / k2);
            } else { ctx.globalAlpha = vO; paint(ctx); }
            ctx.restore();
          };
          // alone "maschera noBK": tono scuro del corpo con la STESSA forma dell'occhio (battito, palpebra, sorriso, crucio)
          // bagliori e ombre dietro all'occhio: sempre con la forma dell'occhio bianco (cerchio, ciglio chiuso,
          // palpebra, sorriso, ">  <"). E' la sagoma stessa ingrandita e sfocata: la sagoma vera si disegna
          // fuori dal riquadro e qui arriva solo la sua ombra morbida, senza bordi.
          // layers: [ingrandimento, sfocatura, intensita']
          const shapeGlow = (c3, layers) => {
            // l'alone e' l'ombra sfocata della sagoma dell'occhio, fatta su una tela nascosta grande quanto l'occhio:
            // la sagoma sta appena fuori dalla tela e dentro arriva solo la sua ombra; poi la tela si copia sullo schermo.
            // Cosi' nello schermo non spunta mai niente da un'altra parte.
            const main = ctx;
            const m = (main.getTransform && main.getTransform()) || null;
            if (!m || !main.canvas) return;
            const dp = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1, mx = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
            const xeN = (S.mode === 'crucio' || S.mode === 'stop') ? (S.xeye || 0) : 0;
            // forme sottili (ciglio chiuso, sorriso, ">  <"): alone stretto e poco sfocato, cosi' non diventa un pallino
            const thin = S.smile ? 1 : Math.max(xeN * 0.35, (e.cl || 0) * (1 - xeN));
            const hk = Math.max(0.35, Math.min(1, e.rh / er)) * (1 - thin) + 0.45 * thin;
            const bk = (0.4 + 0.6 * hk) * (1 - 0.55 * thin);
            const ex = m.a * e.x + m.c * e.y + m.e, ey = m.b * e.x + m.d * e.y + m.f;   // occhio in pixel dello schermo
            const A = self._glA || (self._glA = document.createElement('canvas')), ga = A.getContext('2d');
            const cs = 'rgb(' + c3.map(Math.round).join(',') + ')';
            for (const ps of layers) {
              const sx = 1 + (ps[0] - 1) * (1 - 0.5 * thin), sy = 1 + (ps[0] - 1) * hk * (1 - 0.5 * thin);
              const blurPx = Math.max(1, er * ps[1] * bk * dp);
              const half = er * 2.3 * Math.max(sx, sy) * mx + blurPx * 1.6;   // mezzo lato della zona, in pixel dello schermo
              const k = Math.min(1, 160 / half);                               // tela piccola: veloce anche sull'iPad
              const n = Math.max(8, Math.ceil(half * 2 * k));
              const FX = 324; if (A.width !== FX) { A.width = FX; A.height = FX; } ga.setTransform(1, 0, 0, 1, 0, 0); ga.clearRect(0, 0, FX, FX);
              // sagoma spostata di n pixel a destra (fuori dalla tela), ombra riportata indietro di n pixel
              ga.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, n / 2 - (m.a * e.x + m.c * e.y) * k + FX, n / 2 - (m.b * e.x + m.d * e.y) * k);
              ga.translate(e.x, e.y); ga.scale(sx, sy); ga.translate(-e.x, -e.y);
              ga.globalCompositeOperation = 'source-over'; ga.globalAlpha = 1;
              ga.shadowColor = cs; ga.shadowOffsetX = -FX; ga.shadowOffsetY = 0; ga.shadowBlur = blurPx * k;
              ctx = ga;
              try { drawWhite(ec, c3, 1 / Math.max(0.01, va)); } finally { ctx = main; }
              ga.shadowColor = 'rgba(0,0,0,0)'; ga.shadowBlur = 0; ga.shadowOffsetX = 0;
              main.save();
              main.setTransform(1, 0, 0, 1, 0, 0);
              main.globalAlpha = Math.min(1, ps[2] * va);
              main.drawImage(A, 0, 0, n, n, ex - half, ey - half, half * 2, half * 2);
              main.restore();
            }
          };
          const haloNoBK = () => {
            const bc = mix3(col('outer', tint), AQUA.outer, (self._hueOn ? 0 : 0.45) * Math.max(0, 1 - 2.2 * tint) * (1 - (S.purp || 0)));
            // non nero: lo stesso colore del corpo, solo piu' scuro e profondo
            ctx.globalCompositeOperation = 'source-over';
            shapeGlow([bc[0] * 0.45, bc[1] * 0.45, bc[2] * 0.5], [[1.6, 1.4, 0.85], [1.3, 0.9, 0.8], [1.1, 0.5, 0.6]]);
          };
          // bagliore chiaro dietro l'occhio (prima era un disco tondo)
          ctx.globalCompositeOperation = 'lighter';
          shapeGlow(cM, [[1.9, 1.3, 0.45 * e.vis * A / Math.max(0.01, va)]]);
          if (S.smile) {
            if (OV === 'maschera noBK') haloNoBK();
            // nel saluto anche l'alone prende la forma dell'arco: fondo scuro e bagliore lungo la mezzaluna
            const pts = smilePts().filter((p, i) => i % 2 === 0).map((p) => [p.x, p.y]);
            ctx.globalCompositeOperation = 'source-over';
            const back = mixC([4, 12, 50], [50, 6, 0]);
            for (const q of pts) blob(back, q[0], q[1], er * 0.85, 0.35 * va);
            ctx.globalCompositeOperation = 'lighter';
            for (const q of pts) blob(ecol, q[0], q[1], er * 0.6, 0.3 * va);
            drawWhite(ec);
          } else if (OV === 'cartoon') {
            // anello blu notte pieno e morbido attorno al bianco
            const rc = mixC([6, 18, 72], [60, 8, 0]);
            ctx.globalCompositeOperation = 'source-over';
            eblob(rc, e, 0, 0, eb * 2.0, 0.6 * va);
            if (!S.smile) { ctx.globalAlpha = va; ctx.fillStyle = rgb(rc); ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rw + er * 0.38, e.rh + er * 0.38 * ap, 0, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalCompositeOperation = 'lighter';
            eblob(ecol, e, 0, 0, eb * 1.2, 0.5 * apH * va);
            drawWhite(ec);
          } else if (OV === 'anello') {
            // anello sottile azzurro brillante, staccato dal bianco da una fascia scura
            const cy = mixC([110, 225, 255], [255, 150, 90]);
            ctx.globalCompositeOperation = 'lighter';
            eblob(cy, e, 0, 0, eb * 2.3, 0.45 * apH * va);
            if (!S.smile) {
              ctx.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = va; ctx.strokeStyle = rgb(cy); ctx.lineWidth = er * 0.16;
              ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rw + er * 0.5, e.rh + er * 0.5 * ap, 0, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.globalCompositeOperation = 'lighter';
            eblob(ecol, e, 0, 0, eb * 1.15, 0.6 * apH * va);
            drawWhite(ec);
          } else if (OV === 'sfera') {
            // sfera di luce: bianco pieno in alto, azzurro verso il bordo
            ctx.globalCompositeOperation = 'lighter';
            eblob(ecol, e, 0, 0, eb * 1.9, 0.5 * apH * va);
            eblob(ecol, e, 0, 0, eb * 1.3, 0.7 * apH * va);
            drawWhite(mixC([120, 200, 255], [255, 160, 110]));
          } else if (OV === 'maschera noBK') {
            haloNoBK();
            ctx.globalCompositeOperation = 'lighter';
            shapeGlow(ecol, [[1.25, 0.5, 0.8 * apH]]);
            drawWhite(ec);
          } else if (OV === 'ombra') {
            // ombra scura sotto ogni occhio: lo fa "staccare" dalla fiamma
            ctx.globalCompositeOperation = 'source-over';
            eblob(mixC([2, 6, 26], [35, 5, 0]), e, 0, er * 0.55, er * 1.7, 0.8 * va);
            ctx.globalCompositeOperation = 'lighter';
            eblob(ecol, e, 0, 0, eb * 1.6, 0.6 * apH * va);
            eblob(ecol, e, 0, 0, eb * 1.15, 0.9 * apH * va);
            drawWhite(ec);
          } else {
            // alone bianco; nella proposta "lanterna" e' piu' ampio e pulsa piano
            const pl = OV === 'lanterna' ? 0.85 + 0.15 * Math.sin(time * 2.2 + e.idx) : 1;
            const wide = OV === 'lanterna' ? 1.35 : 1;
            ctx.globalCompositeOperation = 'lighter';
            eblob(ecol, e, 0, 0, eb * 1.9 * wide, 0.55 * pl * apH * va);
            eblob(ecol, e, 0, 0, eb * 1.4 * wide, 0.85 * pl * apH * va);
            eblob(ecol, e, 0, 0, eb * 1.15, 1.0 * apH * va);
            drawWhite(ec);
          }
        }
        ctx.globalCompositeOperation = 'lighter';
        // fiammella in testa e fumo (incendio)
        if (flame.length) lightOn();
        for (const f of flame) {
          const sv = f.age / f.life;
          if (f.smoke) { ctx.globalCompositeOperation = 'screen'; blob([70, 90, 120], f.x, f.y, f.r * (1 + 2.2 * sv), 0.1 * (1 - sv) * A, f.z); continue; }
          // fuoco: cuore bianco piccolo, poi giallo, arancio e rosso ben presenti; sfumato, non a pallini
          const c = sv < 0.15 ? mix3([255, 200, 48], [255, 128, 0], sv / 0.15)
            : sv < 0.5 ? mix3([255, 128, 0], [255, 48, 0], (sv - 0.15) / 0.35)
            : mix3([255, 48, 0], [190, 0, 0], (sv - 0.5) / 0.5);
          const a = (sv < 0.1 ? sv / 0.1 : 1) * Math.pow(1 - sv, 1.1) * A; if (a < 0.03) continue;
          // un po' di colore "coprente" per non sparire sull'azzurro, ma largo e morbido
          ctx.globalCompositeOperation = 'source-over';
          blob([200, 24, 0], f.x, f.y, f.r * 1.5 * (1 - 0.45 * sv), a * 0.24, f.z);
          ctx.globalCompositeOperation = 'screen';
          blob(q8(c), f.x, f.y, f.r * 1.25 * (1 - 0.6 * sv), a * 0.46, f.z);
          if (f.seed % 1 < 0.2) blob([255, 48, 0], f.x, f.y, f.r * 2.3, a * 0.17, f.z);   // alone rosso: pochi ma pieni, altrimenti vira al verde
          if (sv < 0.4) blob([255, 222, 110], f.x, f.y, f.r * 0.8, a * 0.34 * (1 - sv / 0.4), f.z);
        }
        if (flame.length) { lightOff('source-over'); ctx.globalCompositeOperation = 'lighter'; }
      }

      // esplosione e fiammifero
      for (const p of exp) {
        const r = p.life / p.max, a = 0.9 * r, rad = p.r * r;
        blob([255, 255, 255], p.x, p.y, rad * 2.45, a * 0.08);
        blob(q8(expColor(r)), p.x, p.y, rad * 1.28, a * 0.42);
      }
      for (const p of sparks) {
        const r = p.life / p.max, a = 0.8 * r, rad = p.r * r;
        blob([255, 255, 255], p.x, p.y, rad * 2.45, a * 0.08);
        blob(p.warm ? [255, 219, 150] : [0, 199, 255], p.x, p.y, rad * 1.28, a * 0.42);
      }
      ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      zNow = zpx;
    };

    // ---- bordi: una sola maschera arrotondata e molto graduale, creata una volta sola.
    // Tutto (corpo, fumo, scintille, luci) si spegne nel nero prima del bordo: mai un taglio, mai un rettangolo.
    let zNow = null, mask = null, maskK = 0;
    const edges = () => {
      const W = cv.width, H = cv.height, ar = Math.round(W / H * 100);
      if (!mask || maskK !== ar) {
        maskK = ar; const mh = 256, mw = Math.max(64, Math.round(mh * W / H));
        mask = document.createElement('canvas'); mask.width = mw; mask.height = mh;
        const g = mask.getContext('2d'), im = g.createImageData(mw, mh), d = im.data, f = mh * 0.115, rad = mh * 0.2, in0 = f + rad;
        for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
          const px = Math.max(0, in0 - Math.min(x, mw - 1 - x)), py = Math.max(0, in0 - Math.min(y, mh - 1 - y));
          const u = clamp((Math.hypot(px, py) - rad) / f, 0, 1), a = u * u * u * (u * (u * 6 - 15) + 10);
          d[(y * mw + x) * 4 + 3] = a >= 0.995 ? 255 : clamp(a * 255 + (Math.random() - 0.5) * 1.6, 0, 255);
        }
        g.putImageData(im, 0, 0);
      }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(mask, 0, 0, W, H);
      const Z = self._zone, zpx = zNow;
      if (zpx && Z) {
        // angolo coperto: nero pieno sulla zona, che sfuma dolcemente verso il resto della scena
        const r0 = Math.hypot(zpx.w, zpx.h), r1 = r0 * 2.2;
        const g = ctx.createRadialGradient(zpx.cx, zpx.cy, 0, zpx.cx, zpx.cy, r1);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(r0 / r1, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        if (Z.show) {
          // anteprima: dove mettere il nastro
          ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,220,120,0.95)';
          ctx.strokeRect(zpx.x + 2, zpx.y + 2, zpx.w - 4, zpx.h - 4); ctx.setLineDash([]);
        }
      }
      ctx.restore();
    };

    // ---- fluidita': se l'iPad non sta dietro si abbassa di un livello; se abbassare non aiuta si torna su
    let qSum = 0, qN = 0, qWait = 90, qPrev = 0, qFail = 0, q0 = 0;
    self._q = () => ({ livello: ql + 1, fps: Math.round(fpsV), immagini: spriteN });
    let fpsV = 60;
    const adapt = (ms) => {
      if (ms <= 0 || ms > 250) { qSum = 0; qN = 0; return; }   // pausa o cambio di app: non conta
      fpsV += (1000 / ms - fpsV) * 0.03;
      if (qWait > 0) { qWait--; return; }
      qSum += ms; if (++qN < 90) return;
      const avg = qSum / qN; qSum = 0; qN = 0;
      if (avg > 19.5 && ql < QL.length - 1) { if (!qPrev) { qPrev = avg; q0 = ql; } ql++; qWait = 20; return; }
      if (qPrev && avg > 19.5 && avg < 36 && avg > qPrev * 0.9) { ql = q0; qWait = 1200 * ++qFail; }   // nemmeno al minimo cambia: ritento tra un po'
      qPrev = 0;
    };

    let last = performance.now();
    const loop = (now) => {
      if (!self._cv) { self._raf = null; return; }
      self._raf = requestAnimationFrame(loop);
      const raw = now - last, tot = raw > 400 ? 0.05 : Math.max(0, raw / 1000), dt = Math.min(0.1, tot); last = now;
      adapt(raw); tickN++;
      // se un fotogramma tarda, il movimento recupera: mai al rallentatore
      const ns = Math.max(1, Math.ceil(tot / 0.05 - 1e-6)); for (let i = 0; i < ns; i++) step(tot / ns);
      S.dt = dt;
      draw();
      self._fxDraw(dt);
      edges();
    };
    this._raf = requestAnimationFrame(loop);
  }
}

// ---- API usata dall'app (voce, telecomando, menu)
(function () {
  const wisp = new Component();
  const FXK = { incendio: 1, gelatina: 1, accio: 1, vieni: 1 };
  window.Wisp = {
    // impostazioni prima di start(): { grandezza: 5/3 } = creatura piu' grande di 2/3
    config(p) { Object.assign(wisp.props, p || {}); },
    start(canvas) { wisp._cv = canvas; wisp._audio(); wisp._run(); },
    unlockAudio(fresh) { wisp._unlock(!!fresh); },
    audioState() { return wisp._ac ? wisp._ac.state : 'none'; },
    testSound() { wisp._audio(); wisp._play('ciao'); },
    quality() { return wisp._q ? wisp._q() : null; },
    // angolo coperto: { on, corner: 'tr'|'tl'|'br'|'bl', w, h (dp), show }
    setZone(z) { wisp._zone = z; },
    setShade(k) { wisp._shade = k; },
    setHue(h) { wisp._hue = h; if (wisp._pickHue) wisp._pickHue(h); },
    setBody(n) { wisp._bodyN = n; if (wisp._pickBody) wisp._pickBody(n); },
    setEyes(n) { wisp._eyesN = n; if (wisp._pickEyes) wisp._pickEyes(n); },
    setTrail(n) { wisp._trail = n; },
    setSleep(sec) { wisp._sleepAfter = sec; },
    sleepNow() { if (wisp._sleepNow) wisp._sleepNow(); },
    talk() { if (wisp._talkTick) wisp._talkTick(); },
    clap() { if (wisp._clap) wisp._clap(); },
    hidden() { return !!wisp._hidden; },
    life() { return wisp._life ? wisp._life() : null; },
    setHidden(on) { if (wisp._setHidden) wisp._setHidden(on); else wisp._hidden = !!on; },
    // comandi: crucio, finite (stop), ciao, incendio, gelatina, accio, vieni
    command(cmd) {
      wisp._audio();
      // solo le magie (non ciao / vieni qui); se un incantesimo e' gia' in corso parte solo con finite
      if (cmd === 'expecto') { if (wisp._appear) wisp._appear(); return; }
      if (wisp._hidden) return;   // nascosta: ascolta solo Expecto Fatuus
      if (cmd === 'piwo') { if (wisp._call) wisp._call(); return; }
      if (cmd === 'accio') return;   // tolto: con il riflesso sul vetro non rendeva
      if (wisp._act) wisp._act();
      const idle = wisp._S && wisp._S.mode === 'normal';
      if (cmd === 'depulso' || cmd === 'stupeficium') { if (idle && wisp._throw) { wisp._spell('depulso'); wisp._throw(); } return; }
      if (wisp._spell && (cmd === 'finite' || cmd === 'stop' || (idle && (cmd === 'crucio' || cmd === 'incendio' || cmd === 'gelatina' || cmd === 'accio')))) wisp._spell(cmd === 'stop' ? 'finite' : cmd);
      if (cmd === 'crucio') wisp._crucioCmd = true;
      else if (cmd === 'finite' || cmd === 'stop') { if (wisp._unthrow) wisp._unthrow(); wisp._stopCmd = true; }
      else if (cmd === 'ciao') wisp._ciaoCmd = true;
      else if (FXK[cmd]) wisp._fxCmd = cmd;
    },
    // stato attuale (per i test): 'normal', 'crucio', 'incendio', ...
    mode() { return wisp._S ? wisp._S.mode : null; },
    // l'animazione la mette in pausa la WebView stessa; qui solo l'audio
    pause() { if (wisp._ac) { try { wisp._ac.suspend(); } catch (e) {} } },
    resume() { wisp._wake(); }
  };
})();
