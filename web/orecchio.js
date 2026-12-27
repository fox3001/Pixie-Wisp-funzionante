// L'ORECCHIO DI PIWO: riconoscimento vocale che gira tutto dentro la pagina (Vosk, licenza Apache 2.0).
// Non usa l'ascolto di Apple/Google: non scade, non serve Internet dopo il caricamento, funziona anche dall'icona sulla Home.
// Il modello italiano non conosce «Accio» o «Crucio»: qui ogni incantesimo e' descritto con parole che hanno lo stesso suono.
(function () {
  // il comando, ovunque nella frase
  const G = {
    crucio: ['cruccio', 'tu cio', 'tu ciò', 'cu cio', 'cruz cio', 'brucio', 'eco insana', 'ecco insana', 'eco in sana', 'ecco in sana'],
    finite: ['finite', 'finite in cantate', 'finite incantati', 'finite incantata'],
    incendio: ['incendio', "l'incendio"],
    ciao: ['ciao'],
    vieni: ['vieni qui', 'vieni qua'],
    expecto: ['expect o fa tu', 'spetto fa tu', 'spetto fa tusk', 'expect o fa tusk', 'spetto fatu', 'aspetto fa tusk', 'experto fa tu', 'experto fa tusk', 'o fa tusk'],
    depulso: ['de polso', 'de pulse o', 'dep uso', 'stupì fi ci um', 'stupì fi cio', 'fi ci um', 'superfici um', 'superfici cio', 'superfici un', 'tutto fi cio', 'tu fi cio', 'superfici tusk', 'superfici fi cio'],
    gelatina: ['loco motor bibi', 'loco moto bibi', 'loco moto welby', 'loco motor welby', 'locomotore bibi', 'e pozzi mise', 'epo si mise', 'epo xi mise', 'e pochi mise']
  };
  // valgono solo se dette DA SOLE, tra due silenzi
  const SOLO = {
    crucio: ['tuccio', 'cucù', 'crucis'],
    ciao: ['ciò', 'cio', 'so', 'ciò più', 'so più', 'cia'], depulso: ['superfici', 'superficie', 'di polso'], incendio: ['incentivo', 'incendi'],
    vieni: ['tieni qui', 'vai tieni qui'], expecto: ['aspetto fa tu', 'fa tusk', 'e fa tu', 'rispetto fa tusk', 'rispetto fa tu'], finite: ['finiti', 'limite'], gelatina: ['locomotore welby']
  };
  // parole normali: servono da "esca", cosi' una frase qualsiasi non viene scambiata per un incantesimo
  const OTHER = ("faccio braccio laccio ghiaccio spaccio anch'io agio ho o a e è il la lo le i gli un una di da in con su per tra che chi non si ci mi ti vi se ma più come cosa questo questa quello quella sono sei siamo hanno ha abbiamo fare fatto fatta detto tutto tutti tutte bene adesso ora qui dentro dietro sotto sopra tavolo scatola vetro buio luce notte magia mago bacchetta bambini signori buonasera benvenuti guardate guarda vedete attenzione silenzio piano ancora sempre poi quando dove perché allora dunque ecco viene vengono venite venire vicino tieni so ciò cioè dio finito finita finiti finire fine fino infinite limite incendi incidente incentivo incantesimi incantesimo accende accendere spegne facciamo diciamo lasciamo possiamo dobbiamo parliamo aspetto aspetta rispetto effetto petto esperto polso impulso deposito deposto depresso diffuso espulso stupendo stupefacente superficie superficiale superfici tuccio tuo tu troppo grosso rosso croce lucio cristo trucco trucchi locomotiva pochi mesi impossibile possibile fattura fatti fate autobus giusto applauso spettacolo creatura piccolo piccola grande molto poco paura buona casa gatto acqua fuoco vento pioggia mano mani occhi testa grazie sì no va vai andiamo vediamo provare vuole può dopo tempo oggi sera anni volta mondo vita faccia dice lascia cucina parte passo pensiero capisce nessuno brucia bruciare laboratorio ingannare chiavi chiamate pompieri davanti posto gioco mangia idea").split(' ');
  // il nome «Piwo»: il modello lo sente come "vivo", "pio", "pippo"... Vale ovunque nella frase
  const NAME = new Set(['vivo', 'pio', 'pino', 'pippo', 'privo', 'pivio']);
  const NAME_TXT = /^(ehi |dai |vai |e |o )?(più|piccolo)$|^dove sei più$/;   // «più» da solo, non in mezzo a un discorso
  const named = (w, T) => w.some((x, i) => NAME.has(x) && (!T || !T[i] || T[i].conf >= 0.5)) || NAME_TXT.test(w.join(' '));
  const grammar = () => {
    const out = [];
    for (const d of [G, SOLO]) for (const c in d) for (const p of d[c]) if (out.indexOf(p) < 0) out.push(p);
    for (const w of OTHER.concat(['a cio', 'ehi', 'piove', 'divo'], [...NAME])) if (out.indexOf(w) < 0) out.push(w);
    return JSON.stringify(out.concat('[unk]'));
  };
  // comandi presenti in un elenco di parole: [{c, a, b}] dalla parola a alla parola b (esclusa)
  const PAT = [];
  for (const c in G) for (const p of G[c]) PAT.push([p.split(' '), c]);
  PAT.sort((x, y) => y[0].length - x[0].length);
  const find = (w) => {
    const out = [];
    for (let i = 0; i < w.length;) {
      const m = PAT.find((p) => p[0].every((x, k) => w[i + k] === x));
      if (m) { out.push({ c: m[1], a: i, b: i + m[0].length }); i += m[0].length; } else i++;
    }
    return out;
  };
  // paroline che possono stare attaccate al comando: «Piwo, incendio!» (Piwo lo sente come "piu'", "piccolo"...)
  const NEAR = new Set(["più", 'piccolo', 'pio', 'dai', 'vai', 'e', 'o', 'a', 'ora', 'adesso', 'allora', 'no', 'per', 'da', 'si', 'sì', '[unk]', 'ehi', 'pi'].concat([...NAME]));
  // Regola severa: un incantesimo vale solo se e' detto STACCATO dal resto, con una piccola pausa prima e dopo,
  // e se il riconoscitore ne e' abbastanza sicuro. Nel mezzo di un discorso non parte niente.
  class Judge {
    constructor() { this.reset(); }
    reset() { this.n = 0; this.key = ''; this.cnt = 0; this.nm = 0; this.called = false; }
    // mentre si parla (ogni decimo di secondo): risponde subito solo se finora e' stato detto il comando e basta
    // quiet: la voce si e' appena fermata, quindi non serve aspettare altre conferme
    partial(text, quiet) {
      const w = text.split(' ').filter(Boolean), h = find(w), key = w.join();
      this.nm = !this.called && w.some((x) => NAME.has(x)) ? this.nm + 1 : 0;
      if (this.nm >= 4 && h.length <= this.n) { this.called = true; this.nm = 0; return ['piwo']; }
      const extra = w.filter((x, i) => !NEAR.has(x) && !h.some((q) => i >= q.a && i < q.b)).length;
      if (h.length <= this.n || extra > 0) { this.key = ''; this.cnt = 0; return []; }
      if (key === this.key) this.cnt++; else { this.key = key; this.cnt = 1; }
      const last = h[h.length - 1].c;
      // quante conferme (da un decimo di secondo) servono: 1 = immediata. Crucio, che fa esplodere Piwo, ne vuole sempre 3
      if (this.cnt < (quiet ? 1 : last === 'crucio' || last === 'ciao' ? Math.max(3, Judge.need) : Judge.need)) return [];
      const o = h.slice(this.n).map((x) => x.c); this.n = h.length; return o;
    }
    // fine della frase: qui ci sono anche i tempi e la sicurezza di ogni parola
    final(res) {
      const text = (res.text || '').trim(), w = text.split(' ').filter(Boolean), T = res.result || [], h = find(w), done = this.n, was = this.called;
      const sure = (a, b) => { let t = 0; for (let i = a; i < b; i++) t += T[i] ? T[i].conf : 1; return t / (b - a); };
      this.reset();
      const call = !was && named(w, T) ? ['piwo'] : [];
      if (!h.length && !done) { for (const c in SOLO) if (SOLO[c].indexOf(text) >= 0 && sure(0, w.length) >= 0.66) return [c]; return call; }
      const out = h.slice(done).filter((x) => {
        const s = sure(x.a, x.b);
        if (w.every((q, i) => NEAR.has(q) || h.some((y) => i >= y.a && i < y.b))) return s >= 0.45;
        const before = x.a === 0 || !T[x.a] || T[x.a].start - T[x.a - 1].end >= 0.25, after = x.b >= w.length || !T[x.b] || T[x.b].start - T[x.b - 1].end >= 0.25;
        return before && after && s >= 0.7;
      }).map((x) => x.c);
      return out.length || done ? out : call;
    }
  }

  Judge.need = 1;

  // ---------------------------------------------------------------- ascolto continuo + guardiano
  // cb: { onCommand(c), onText(testo), onState(stato, dettaglio) }
  class Ear {
    constructor(cb) {
      this.cb = cb; this.on = false; this.model = null; this.rec = null; this.judge = new Judge();
      this.level = 0; this.stats = { rianimato: 0, dal: 0 }; this.gain = 1;
      setInterval(() => this.watch(), 1000);
    }
    state(s, d) { this.st = s; this.cb.onState(s, d || ''); }
    async start() {
      if (this.on) return; this.on = true; this.stats.dal = Date.now(); this.tries = 0;
      await this.openMic();          // subito, dentro il tocco: qui l'iPad chiede il permesso
      this.loadModel();
    }
    stop() { this.on = false; this.closeMic(); if (this.rec) { try { this.rec.remove(); } catch (e) {} this.rec = null; } this.state('spento'); }
    ready() { return this.on && !!this.rec && !!this.ac && Date.now() - this.frameAt < 2000; }
    // ---- riconoscitore
    async loadModel() {
      if (this.model || this.loading) return;
      this.loading = true; this.state('carico');
      try {
        if (!window.Vosk) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vosk.js?v=1'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('rete')); }; document.head.appendChild(s); });
        const m = new window.Vosk.Model(new URL('modello-it.tar.gz', location.href).href, -1);
        await new Promise((ok, no) => {
          m.on('load', (e) => (e.result ? ok() : no(new Error('modello'))));
          m.on('error', (e) => no(new Error(e.error || 'modello')));
          m.worker.addEventListener('error', (e) => no(new Error(e.message || 'worker')));
          setTimeout(() => no(new Error('tempo scaduto')), 240000);
        }).catch((e) => { m.worker.terminate(); throw e; });
        this.model = m; this.loading = false; this.sent = this.got = 0; this.gotAt = Date.now(); this.tries = 0;
        if (this.on && this.rate) this.newRec(); else this.state('pronto');
      } catch (e) {
        this.loading = false; this.tries++; this.state('errore', e.message);
        setTimeout(() => this.loadModel(), Math.min(60000, 4000 * this.tries));
      }
    }
    newRec() {
      if (!this.model || !this.rate) return;
      const old = this.rec; if (old) { try { old.remove(); } catch (e) {} }
      const r = new this.model.KaldiRecognizer(this.rate, grammar()); r.setWords(true);
      this.rec = r; this.recAt = Date.now(); this.recRate = this.rate; this.judge.reset(); this.sent = this.got = 0; this.gotAt = Date.now(); this.quiet = 0;
      r.on('partialresult', (m) => { if (this.rec !== r) return; this.reply(); const t = m.result.partial || '';  this.quiet = t ? 0 : this.quiet + 1; const c = this.judge.partial(t, this.low >= 2); if (/[a-zà-ù]/.test(t.replace(/\[unk\]/g, ''))) { if (t !== this.lastP) { this.lastP = t; this.lastPt = Date.now(); } if (!c.length && Date.now() - this.lastPt < 900) this.cb.onTalk && this.cb.onTalk(); } this.fire(c); });
      r.on('result', (m) => { if (this.rec !== r) return; this.reply(); const t = m.result.text || ''; const c = this.judge.final(m.result); if (t && t !== '[unk]') this.cb.onText(t); this.fire(c); });
      r.on('error', () => { this.bad = true; });
      if (this.on) this.state('ascolto');
    }
    reply() { this.got++; this.gotAt = Date.now(); }
    fire(list) { for (const c of list) this.cb.onCommand(c); }
    // ---- microfono
    async openMic() {
      if (this.opening) return; this.opening = true; this.openAt = Date.now();
      try {
        const base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
        let s = await navigator.mediaDevices.getUserMedia({ audio: base });
        // con una cassa Bluetooth l'iPad potrebbe usare il microfono della cassa: si preferisce quello dell'iPad
        try {
          const mine = /ipad|iphone|integrato|built.?in|interno/i, lab = s.getAudioTracks()[0].label;
          if (lab && !mine.test(lab)) {
            const d = (await navigator.mediaDevices.enumerateDevices()).find((x) => x.kind === 'audioinput' && mine.test(x.label));
            if (d) { const s2 = await navigator.mediaDevices.getUserMedia({ audio: Object.assign({ deviceId: { exact: d.deviceId } }, base) }); s.getTracks().forEach((t) => t.stop()); s = s2; }
          }
        } catch (e) {}
        if (!this.on) { s.getTracks().forEach((t) => t.stop()); this.opening = false; return; }
        this.closeMic();
        this.stream = s; this.track = s.getAudioTracks()[0]; this.micName = this.track.label;
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = this.ac = new AC(); this.rate = ac.sampleRate;
        try { ac.resume(); } catch (e) {}
        const src = this.src = ac.createMediaStreamSource(s), mute = ac.createGain(); mute.gain.value = 0; mute.connect(ac.destination);
        const N = Math.round(this.rate / 10);
        let node = null;
        if (ac.audioWorklet) {
          const code = 'registerProcessor("orecchio",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(' + N + ');this.n=0}process(i){const c=i[0]&&i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===' + N + '){this.port.postMessage(this.b);this.b=new Float32Array(' + N + ');this.n=0}}return true}})';
          const u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
          try { await ac.audioWorklet.addModule(u); node = new AudioWorkletNode(ac, 'orecchio'); node.port.onmessage = (e) => { if (this.ac === ac) this.audio(e.data); }; } catch (e) { node = null; }
          URL.revokeObjectURL(u);
        }
        if (!node) { node = ac.createScriptProcessor(4096, 1, 1); node.onaudioprocess = (e) => { if (this.ac === ac) this.audio(new Float32Array(e.inputBuffer.getChannelData(0))); }; }
        if (this.ac !== ac) return;
        this.node = node; src.connect(node); node.connect(mute);
        this.frameAt = this.soundAt = Date.now(); this.mutedAt = 0; this.denied = false;
        if (this.model && (!this.rec || this.recRate !== this.rate)) this.newRec(); else if (this.rec) this.state('ascolto');
      } catch (e) {
        this.denied = e.name === 'NotAllowedError'; this.state(this.denied ? 'negato' : 'errore', e.name);
      }
      this.opening = false; this.openAt = Date.now();
    }
    closeMic() {
      const s = this.stream, ac = this.ac; this.stream = this.track = this.ac = null;
      if (s) s.getTracks().forEach((t) => t.stop());
      if (ac) { try { const r = ac.close(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
    }
    // un decimo di secondo di audio
    audio(b) {
      const now = Date.now(); this.frameAt = now;
      // il box e la distanza "mangiano" i suoni acuti (c, s, f, t...): qui si rialzano, due volte di seguito
      const f = 1 - Math.exp(-2 * Math.PI * 1097 / this.rate); let l1 = this.l1 || 0, l2 = this.l2 || 0;
      for (let i = 0; i < b.length; i++) { const x = b[i]; l1 += (x - l1) * f; const y = 2 * x - l1; l2 += (y - l2) * f; b[i] = 2 * y - l2; }
      this.l1 = l1; this.l2 = l2;
      let pk = 0; for (let i = 0; i < b.length; i += 2) { const v = Math.abs(b[i]); if (v > pk) pk = v; }
      if (pk > 1e-7) this.soundAt = now;
      this.level = Math.max(pk, this.level * 0.8);
      this.claps(b, now);
      // la voce e' appena caduta? (2 decimi di quiete): allora il comando sentito fin qui e' completo e parte subito
      this.top = Math.max(pk, (this.top || 0) * 0.93); this.low = pk < this.top * 0.13 ? (this.low || 0) + 1 : 0;
      // volume automatico: la voce arriva piano, attraverso il box. Scende subito, risale lentamente
      const want = Math.min(20, 0.5 / Math.max(pk, 0.004));
      this.gain = want < this.gain ? want : this.gain + (want - this.gain) * 0.02;
      if (!this.rec || !this.on) return;
      if (this.sent - this.got > 25) return;     // il riconoscitore e' indietro: si salta un pezzetto invece di accumulare ritardo
      const g = this.gain, d = new Float32Array(b.length); for (let i = 0; i < b.length; i++) d[i] = Math.max(-1, Math.min(1, b[i] * g));
      this.sent++; this.rec.acceptWaveformFloat(d, this.rate);
    }
    // ---- battimani: uno schiocco secco, che parte dal nulla e muore subito. La musica (note, archi, piano) dura di piu',
    // e se gli schiocchi si ripetono di continuo (percussioni, applausi) vengono ignorati
    claps(b, now) {
      const n = Math.round(this.rate * 0.005), H = this.H || (this.H = []); let p = this.cp || 0;
      for (let i = 0; i + n <= b.length; i += n) {
        let e = 0, z = 0; for (let k = 0; k < n; k++) { const v = b[i + k], d = v - p; e += v * v; z += d * d; p = v; }
        H.push([Math.sqrt(e / n), Math.sqrt(z / n)]); if (H.length > 90) H.shift();
        if (H.length < 90) continue;
        const c = H[50], j = 50;                                          // si decide con 200 ms di ritardo: cosi' si vede anche la coda
        if (c[0] < 0.018 || H[j - 1][0] > c[0] || H[j + 1][0] > c[0]) continue;
        const avg = (a, q) => { let t = 0; for (let k = a; k < q; k++) t += H[k][0]; return t / (q - a); };
        const before = avg(j - 45, j - 4), t60 = avg(j + 10, j + 16), t130 = avg(j + 22, j + 38), rise = H[j - 3][0];
        const bright = c[1] / c[0] * this.rate / 48000;                   // quanto e' "secco" (acuti) lo schiocco
        if (c[0] > before * 7 && rise < c[0] * 0.35 && t60 < c[0] * 0.3 && t130 < c[0] * 0.13 && bright > 0.1) {
          const q = (this.hits || []).filter((t) => now - t < 6000); this.hits = q.concat(now);
          if (q.length < 3 && this.cb.onClap) this.cb.onClap();
        }
      }
      this.cp = p;
    }
    // ---- guardiano: ogni secondo controlla che tutto sia vivo e, se serve, ripara da solo
    watch() {
      if (!this.on || document.visibilityState !== 'visible') { this.seen = 0; return; }
      const now = Date.now();
      // subito dopo una pausa della pagina (o un rallentamento) si da' tempo all'audio di ripartire
      if (!this.seen || now - this.seen > 4000) { this.frameAt = this.soundAt = this.gotAt = now; } this.seen = now;
      if (!this.opening || now - this.openAt > 20000) {
        this.opening = this.opening && now - this.openAt <= 20000;
        const t = this.track;
        if (!t || !this.ac) { if (now - this.openAt > (this.denied ? 10000 : 3000)) this.heal('microfono chiuso'); }
        else {
          if (this.ac.state !== 'running') { try { const r = this.ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
          if (t.muted) this.mutedAt = this.mutedAt || now; else this.mutedAt = 0;
          if (t.readyState === 'ended') this.heal('microfono finito');
          else if (this.mutedAt && now - this.mutedAt > 3000) this.heal('microfono muto');
          else if (now - this.frameAt > 3500) this.heal('nessun suono in arrivo');
          else if (now - this.soundAt > 6000) this.heal('silenzio assoluto');
        }
      }
      if (this.rec) {
        // riconoscitore bloccato: lo si ricarica da capo (il modello e' gia' in memoria sull'iPad)
        if (this.sent - this.got > 5 && now - this.gotAt > 9000) {
          try { this.model.worker.terminate(); } catch (e) {}
          this.model = this.rec = null; this.stats.rianimato++; this.last = 'riconoscitore bloccato'; this.loadModel();
        // ogni 4 minuti, in un momento di silenzio, si riparte puliti: memoria sempre leggera (dura un decimo di secondo)
        } else if (this.bad || (now - this.recAt > 240000 && this.quiet > 15)) { this.bad = false; this.newRec(); }
      }
    }
    heal(why) { this.stats.rianimato++; this.last = why; this.frameAt = this.soundAt = Date.now(); this.mutedAt = 0; this.openMic(); }
  }
  window.Orecchio = { Ear, Judge, grammar, find };
})();
