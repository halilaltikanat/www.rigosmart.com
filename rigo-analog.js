/* Rigo Analog FX faceplates — rigo-analog.js  (v1.0, vanilla JS, no libraries)
 *
 * Drop-in companion to the app's own editor:
 *   window.RigoFX.render(el, slot, data, onChange(p, raw01))       <- existing modern editor
 *   window.RigoAnalog.render(el, slot, data, onChange(p, raw01))   <- this pack, same signature
 *
 *   data = { type, name, cat, pars:[{p,name,v}], info:[{p,name,unit,min,max,scale,enum}], onPick? , onProgram? }
 *   raw values are always 0..1, exactly like the existing OSC parameter layer.
 *
 * Every control also fires a DOM event on the host element (bubbles):
 *   'rigo:param'   detail = {slot, p, name, raw, value, text, final}
 *   'rigo:program' detail = {slot, type}          (program buttons on the hall unit)
 *
 * render() returns a handle:
 *   handle.setValue(pOrName, raw)   update from the console (does NOT call onChange)
 *   handle.setMeter(key, value)     'gr' | 'grL' | 'grR' (dB of gain reduction, positive), 'out' (dBFS)
 *   handle.destroy()
 *
 * Faceplate designs are original Rigo models. They are inspired by the general look of
 * classic studio rack gear but use no manufacturer names, logos or copied trade dress.
 */
(function () {
  'use strict';

  /* ---------------- value helpers (same maths as fx.js) ---------------- */
  const clamp01 = r => Math.max(0, Math.min(1, +r || 0));
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const nEnum = inf => (inf.enum && inf.enum.length) || (inf.max - inf.min + 1) || 2;

  function eng(inf, r) {
    r = clamp01(r);
    const a = +inf.min, b = +inf.max;
    if (inf.scale === 'enum') { const n = nEnum(inf); const i = Math.round(r * (n - 1)); return inf.enum ? inf.enum[i] : a + i; }
    if (inf.scale === 'log' && a > 0) return a * Math.pow(b / a, r);
    return a + (b - a) * r;
  }
  function toRaw(inf, v) {
    const a = +inf.min, b = +inf.max;
    if (inf.scale === 'log' && a > 0) return clamp01(Math.log(v / a) / Math.log(b / a));
    return clamp01((v - a) / ((b - a) || 1));
  }
  function num(v) {
    const x = Math.abs(v);
    return x < 10 ? v.toFixed(2) : x < 100 ? v.toFixed(1) : v.toFixed(0);
  }
  function fmt(inf, r) {
    const v = eng(inf, r);
    if (typeof v === 'string') return v;
    const u = inf.unit || '';
    if (u === 'ms' && v >= 1000) return (v / 1000).toFixed(2) + ' s';
    if (u === 'Hz' && v >= 1000) return (v / 1000).toFixed(2) + ' kHz';
    if (u === 'dB') return (v > 0.004 ? '+' : '') + num(v) + ' dB';
    return num(v) + (u ? ' ' + u : '');
  }
  /* engineering value in base units: seconds for time, Hz for frequency */
  function seconds(inf, r) { const v = +eng(inf, r); return inf.unit === 'ms' ? v / 1000 : v; }

  function h(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  /* ---------------- faceplate models ---------------- */
  const has = re => d => re.test(String(d.name || d.type || ''));
  const MODELS = [
    { id: 'geq',    test: has(/graphic/i),            fin: 'silver', u: 3, k: 'silver', name: 'CONTOUR',   num: 'G-31',  sub: '31-Band Graphic Equalizer' },
    { id: 'deess',  test: has(/de-?ess/i),            fin: 'black',  u: 1, k: 'blue',   name: 'SIBILA',    num: 'DS-2',  sub: 'Dual-Band De-Esser',
      hero: ['LO BAND L', 'HI BAND L', 'LO BAND R', 'HI BAND R'] },
    { id: 'limit',  test: has(/limit/i),              fin: 'black',  u: 1, k: 'teal',   name: 'BRICKWALL', num: 'PL-1',  sub: 'Precision Peak Limiter',
      hero: ['INPUT GAIN', 'OUT GAIN', 'SQUEEZE', 'KNEE', 'ATTACK', 'RELEASE'] },
    { id: 'varimu', test: has(/comp|combinator/i),    fin: 'hammer', u: 3, k: '',       name: 'VALVEMU',   num: 'VM-1',  sub: 'Variable-Mu Tube Compressor',
      hero: ['INPUT GAIN', 'THRESHOLD', 'TIME', 'BIAS', 'OUTPUT GAIN'], mid: ['BALANCE'] },
    { id: 'plate',  test: has(/plate/i),              fin: 'cream',  u: 2, k: 'cream',  name: 'PLATINUM',  num: 'PT-2',  sub: 'Steel Plate Reverberator',
      hero: ['DECAY', 'PRE DELAY', 'DAMPING', 'LEVEL'], mid: ['SIZE', 'DIFFUSE', 'LO CUT', 'HI CUT', 'BASS MULT', 'XOVER', 'MOD DEPTH', 'MOD SPEED'] },
    { id: 'delay',  test: has(/delay|tap|echo/i),     fin: 'green',  u: 2, k: 'silver', name: 'ECHOLINE',  num: 'TD-3',  sub: 'Stereo Tape Echo',
      hero: ['TIME', 'FEED L', 'FEED R', 'MIX'], mid: ['FACTOR L', 'FACTOR R', 'OFFSET L/R', 'LO CUT', 'HI CUT', 'FEED LO CUT', 'FEED HI CUT'] },
    { id: 'chorus', test: has(/chorus|flang|phas|ensemble|modulation|rotary|tremolo/i), fin: 'navy', u: 2, k: 'blue', name: 'DRIFT', num: 'BB-2', sub: 'Bucket-Brigade Ensemble',
      hero: ['SPEED', 'WIDTH L', 'WIDTH R', 'MIX'], mid: ['DELAY L', 'DELAY R', 'PHASE', 'WAVE', 'SPREAD', 'LO CUT', 'HI CUT'] },
    { id: 'hall',   test: d => /reverb/i.test(d.cat || '') || has(/reverb|hall|room|chamber|ambience/i)(d),
                                                     fin: 'black',  u: 2, k: 'teal',   name: 'AURORA',    num: 'HL-1',  sub: 'Digital Hall Processor',
      hero: ['PRE DELAY', 'DECAY', 'SIZE', 'DAMPING', 'LEVEL'], mid: ['DIFFUSE', 'LO CUT', 'HI CUT', 'BASS MULT', 'SPREAD', 'SHAPE', 'MOD SPEED', 'MOD DEPTH', 'XOVER'] },
  ];
  const GENERIC = { id: 'generic', fin: 'black', u: 1, k: '', name: 'UTILITY', num: 'RX', sub: 'Rigo Effect Unit' };
  function pick(data) { return MODELS.find(m => m.test(data)) || GENERIC; }

  /* ---------------- the renderer ---------------- */
  function render(el, slot, data, onChange) {
    if (el.__rigoAnalog) el.__rigoAnalog.destroy();
    data = data || {};
    const model = pick(data);
    const info = {}, order = [], byName = new Map();
    (data.info || []).forEach(inf => { info[inf.p] = inf; order.push(inf.p); byName.set(norm(inf.name), inf.p); });
    const S = { val: {}, def: {}, ts: 0, ctl: {}, used: new Set(), hooks: [], touch: [], meters: {}, timers: [] };
    (data.pars || []).forEach(x => { S.val[x.p] = clamp01(x.v); S.def[x.p] = clamp01(x.v); });
    order.forEach(p => { if (!(p in S.val)) { S.val[p] = 0.5; S.def[p] = 0.5; } });

    const emit = (type, detail) => el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
    const ctx = {
      data, slot, info, S, model,
      find(name) { const p = byName.get(norm(name)); return p == null ? -1 : p; },
      take(name) { const p = ctx.find(name); if (p < 0 || S.used.has(p)) return -1; S.used.add(p); return p; },
      eng: p => eng(info[p], S.val[p]),
      sec: p => seconds(info[p], S.val[p]),
      text: p => fmt(info[p], S.val[p]),
      onParam(f) { S.hooks.push(f); },
      onTouch(f) { S.touch.push(f); },
      apply(p, r) {              /* visual update only */
        S.val[p] = clamp01(r);
        if (S.ctl[p]) S.ctl[p].update(S.val[p]);
        S.hooks.forEach(f => f(p, S.val[p]));
      },
      set(p, r, final) {         /* user gesture: update + send */
        ctx.apply(p, r);
        S.touch.forEach(f => f(p));
        const now = performance.now();
        if (final || now - S.ts > 60) {
          S.ts = now;
          if (onChange) onChange(p, S.val[p]);
          const inf = info[p];
          emit('rigo:param', { slot, p, name: inf.name, raw: S.val[p], value: eng(inf, S.val[p]), text: fmt(inf, S.val[p]), final: !!final });
        }
      },
      program(type) {
        emit('rigo:program', { slot, type });
        if (typeof data.onProgram === 'function') data.onProgram(type);
        else if (typeof data.onPick === 'function') data.onPick(type);
      },
      every(ms, f) { const t = setInterval(f, ms); S.timers.push(t); },
    };

    /* ---- shell ---- */
    el.innerHTML = '';
    const unit = h('div', `ra-unit ra-fin-${model.fin} ra-u${model.u} ra-model-${model.id}`);
    unit.dataset.slot = slot;
    const ear = () => { const e = h('div', 'ra-ear'); for (let i = 0; i < (model.u > 1 ? 2 : 1); i++) { const s = h('i', 'ra-screw'); s.style.setProperty('--sr', (20 + ((slot * 37 + i * 61) % 140)) + 'deg'); e.append(s); } return e; };
    const face = h('div', 'ra-face');
    unit.append(ear(), face, ear());
    el.append(unit);

    const brand = h('div', 'ra-brand');
    const badge = h('div', 'ra-badge'); badge.append(h('i'), document.createTextNode('rigo'));
    const mdl = h('div', 'ra-model', model.name); mdl.append(h('small', null, model.num));
    brand.append(badge, mdl, h('div', 'ra-sub', model.sub));
    brand.append(h('div', 'ra-slotlbl', `FX ${slot} · ${String(data.name || data.type || '').toUpperCase()}`));
    if (typeof data.onPick === 'function') {
      const b = h('button', 'ra-change', 'Change…'); b.type = 'button';
      b.onclick = e => { e.stopPropagation(); data.onPick(); };
      brand.append(b);
    }
    face.append(brand);
    ctx.face = face;

    /* ---- per-model body ---- */
    (BUILD[model.id] || BUILD.generic)(ctx);

    /* ---- anything the faceplate did not place: small controls, nothing gets lost ---- */
    const rest = order.filter(p => !S.used.has(p));
    if (rest.length) {
      const aux = h('div', 'ra-aux');
      rest.forEach(p => { S.used.add(p); aux.append(control(ctx, p, 'sm', model.k)); });
      face.append(aux);
    }

    order.forEach(p => ctx.apply(p, S.val[p]));

    const handle = {
      el: unit, model: model.id,
      setValue(pn, r) { const p = typeof pn === 'number' ? pn : ctx.find(pn); if (p >= 0 && info[p]) ctx.apply(p, r); },
      setMeter(key, v) { S.meters[key] = v; (S.meterFns || []).forEach(f => f(key, v)); },
      destroy() { S.timers.forEach(clearInterval); el.__rigoAnalog = null; },
    };
    el.__rigoAnalog = handle;
    return handle;
  }

  /* ---------------- controls ---------------- */
  const KS = { lg: 64, md: 46, sm: 34 };

  function control(ctx, p, size, variant, label) {
    const inf = ctx.info[p];
    if (inf.scale === 'enum' && nEnum(inf) <= 4) return switchCtl(ctx, p, label);
    return knob(ctx, p, size, variant, label);
  }

  function knob(ctx, p, size, variant, label) {
    const inf = ctx.info[p], S = ctx.S;
    const steps = inf.scale === 'enum' ? nEnum(inf) : 0;
    const snap = r => steps ? Math.round(r * (steps - 1)) / (steps - 1) : r;
    const w = h('div', `ra-ctl ra-k-${size}` + (variant ? ` ra-k-${variant}` : ''));
    w.tabIndex = 0; w.setAttribute('role', 'slider'); w.setAttribute('aria-label', label || inf.name);
    w.setAttribute('aria-valuemin', '0'); w.setAttribute('aria-valuemax', '100');
    const wrap = h('div', 'ra-kwrap'), k = h('div', 'ra-knob');
    const R = KS[size] / 2 + 7, nt = steps && steps <= 12 ? steps : 11;
    for (let i = 0; i < nt; i++) { const t = h('span', 'ra-tick'); t.style.transform = `rotate(${-135 + i * 270 / (nt - 1)}deg) translateY(-${R}px)`; wrap.append(t); }
    wrap.append(k);
    const vl = h('div', 'ra-val');
    w.append(wrap, h('div', 'ra-lbl', label || inf.name), vl);

    S.ctl[p] = { update(r) {
      k.style.setProperty('--rot', (-135 + r * 270) + 'deg');
      const t = fmt(inf, r); vl.textContent = t;
      w.setAttribute('aria-valuenow', Math.round(r * 100)); w.setAttribute('aria-valuetext', t);
    } };

    let drag = null;
    k.addEventListener('pointerdown', e => {
      e.preventDefault(); k.setPointerCapture(e.pointerId); w.focus({ preventScroll: true });
      drag = { x: e.clientX, y: e.clientY, r0: S.val[p] }; w.classList.add('ra-dragging');
    });
    k.addEventListener('pointermove', e => {
      if (!drag) return;
      const d = (drag.y - e.clientY) + (e.clientX - drag.x) * 0.5;
      ctx.set(p, snap(clamp01(drag.r0 + d / (e.shiftKey ? 1000 : 220))), false);
    });
    const end = () => { if (!drag) return; drag = null; w.classList.remove('ra-dragging'); ctx.set(p, S.val[p], true); };
    k.addEventListener('pointerup', end); k.addEventListener('pointercancel', end);
    k.addEventListener('dblclick', () => ctx.set(p, S.def[p], true));
    k.addEventListener('wheel', e => {
      e.preventDefault();
      const st = steps ? 1 / (steps - 1) : (e.shiftKey ? 0.002 : 0.01);
      ctx.set(p, snap(clamp01(S.val[p] + (e.deltaY < 0 ? st : -st))), true);
    }, { passive: false });
    w.addEventListener('keydown', e => keyStep(e, ctx, p, steps, snap));
    return w;
  }

  function keyStep(e, ctx, p, steps, snap) {
    const st = steps ? 1 / (steps - 1) : (e.shiftKey ? 0.002 : 0.01);
    const v = ctx.S.val[p];
    const map = { ArrowUp: v + st, ArrowRight: v + st, ArrowDown: v - st, ArrowLeft: v - st, PageUp: v + 0.1, PageDown: v - 0.1, Home: 0, End: 1 };
    if (!(e.key in map)) return;
    e.preventDefault(); ctx.set(p, snap(clamp01(map[e.key])), true);
  }

  function switchCtl(ctx, p, label) {
    const inf = ctx.info[p], n = nEnum(inf);
    const w = h('div', 'ra-sw'), row = h('div', 'ra-swrow');
    w.setAttribute('role', 'radiogroup'); w.setAttribute('aria-label', label || inf.name);
    const btns = [];
    for (let i = 0; i < n; i++) {
      const b = h('button', 'ra-btn', inf.enum ? inf.enum[i] : String(+inf.min + i));
      b.type = 'button'; b.setAttribute('role', 'radio');
      b.onclick = () => ctx.set(p, i / Math.max(1, n - 1), true);
      btns.push(b); row.append(b);
    }
    w.append(row, h('div', 'ra-lbl', label || inf.name));
    ctx.S.ctl[p] = { update(r) {
      const i = Math.round(r * (n - 1));
      btns.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-checked', j === i); });
    } };
    return w;
  }

  function slider(ctx, p, label) {
    const inf = ctx.info[p], S = ctx.S;
    const w = h('div', 'ra-sl'), tr = h('div', 'ra-sltrack'), cap = h('div', 'ra-slcap'), vl = h('div', 'ra-val');
    w.tabIndex = 0; w.setAttribute('role', 'slider'); w.setAttribute('aria-label', label || inf.name);
    w.setAttribute('aria-orientation', 'vertical');
    tr.append(cap); w.append(vl, tr, h('div', 'ra-lbl', label || inf.name));
    S.ctl[p] = { update(r) { cap.style.setProperty('--r', r); const t = fmt(inf, r); vl.textContent = t; w.setAttribute('aria-valuetext', t); w.title = (label || inf.name) + ' ' + t; } };
    let drag = false;
    const at = e => { const b = tr.getBoundingClientRect(); return clamp01(1 - (e.clientY - b.top) / b.height); };
    tr.addEventListener('pointerdown', e => { e.preventDefault(); tr.setPointerCapture(e.pointerId); drag = true; w.classList.add('ra-dragging'); w.focus({ preventScroll: true }); ctx.set(p, at(e), false); });
    tr.addEventListener('pointermove', e => { if (drag) ctx.set(p, at(e), false); });
    const end = () => { if (!drag) return; drag = false; w.classList.remove('ra-dragging'); ctx.set(p, S.val[p], true); };
    tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
    tr.addEventListener('dblclick', () => ctx.set(p, S.def[p], true));
    w.addEventListener('keydown', e => keyStep(e, ctx, p, 0, r => r));
    return w;
  }

  /* place a list of named params as controls; returns the container */
  function group(ctx, names, size, variant) {
    const row = h('div', 'ra-row');
    (names || []).forEach(n => { const p = ctx.take(n); if (p >= 0) row.append(control(ctx, p, size, variant)); });
    return row;
  }
  function knobBlock(ctx) {
    const m = ctx.model, col = h('div', 'ra-col ra-grow');
    col.style.alignItems = 'flex-start';
    col.append(group(ctx, m.hero, 'lg', m.k));
    if (m.mid) col.append(group(ctx, m.mid, 'md', m.k));
    return col;
  }

  /* ---------------- displays & meters ---------------- */
  function vfd(ctx, cls, bars) {
    const d = h('div', 'ra-vfd ' + (cls || '')), l1 = h('div', null, ''), l2 = h('div', 'ra-vfd-l2', '');
    d.append(l1, l2);
    const b = [];
    if (bars) { const bw = h('div', 'ra-vfd-bars'); for (let i = 0; i < bars; i++) { const x = h('i'); bw.append(x); b.push(x); } d.append(bw); }
    ctx.onTouch(p => { l2.textContent = `${String(ctx.info[p].name).toUpperCase()}  ${ctx.text(p)}`; });
    return { el: d, l1, l2, bars: b };
  }

  function ladder(ctx, key, n, label, horizontal) {
    const w = h('div', 'ra-ladder'), row = h('div', 'ra-ladder-row'), segs = [];
    if (!horizontal) row.style.flexDirection = 'column-reverse';
    for (let i = 0; i < n; i++) { const s = h('i', 'ra-seg'); s.style.setProperty('--c', i < n * 0.6 ? 'var(--ra-led-amber)' : 'var(--ra-led-red)'); segs.push(s); row.append(s); }
    w.append(row, h('div', 'ra-meterlbl', label));
    meterFn(ctx, (k, v) => { if (k !== key) return; const lit = Math.round(Math.min(1, v / 20) * n); segs.forEach((s, i) => s.classList.toggle('on', i < lit)); });
    return w;
  }
  function meterFn(ctx, f) { (ctx.S.meterFns = ctx.S.meterFns || []).push(f); }

  function vuMeter(ctx, key) {
    const w = h('div', 'ra-vu');
    const ang = gr => 50 - 100 * Math.min(1, Math.sqrt(Math.max(0, gr) / 20));
    const cx = 85, cy = 118, R = 92;
    let s = '<svg viewBox="0 0 170 104" aria-hidden="true">';
    [20, 10, 7, 5, 3, 2, 1, 0].forEach(g => {
      const a = ang(g) * Math.PI / 180, x1 = cx + Math.sin(a) * R, y1 = cy - Math.cos(a) * R, x2 = cx + Math.sin(a) * (R - 9), y2 = cy - Math.cos(a) * (R - 9);
      const tx = cx + Math.sin(a) * (R - 19), ty = cy - Math.cos(a) * (R - 19);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${g >= 7 ? '#b3261e' : '#2a2620'}" stroke-width="1.6"/>`;
      s += `<text x="${tx}" y="${ty + 3}" font-size="8" font-family="Menlo,monospace" text-anchor="middle" fill="${g >= 7 ? '#b3261e' : '#2a2620'}">${g}</text>`;
    });
    s += `<path d="M ${cx + Math.sin(-50 * Math.PI / 180) * R} ${cy - Math.cos(-50 * Math.PI / 180) * R} A ${R} ${R} 0 0 1 ${cx + Math.sin(50 * Math.PI / 180) * R} ${cy - Math.cos(50 * Math.PI / 180) * R}" fill="none" stroke="#2a2620" stroke-width="1"/>`;
    s += `<text x="85" y="70" font-size="7" letter-spacing="1.5" font-family="Helvetica,Arial" text-anchor="middle" fill="#2a2620">GAIN REDUCTION dB</text>`;
    s += `<g class="ra-needle" style="transform:rotate(50deg)"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 4}" stroke="#111" stroke-width="1.4"/></g>`;
    s += `<circle cx="${cx}" cy="${cy}" r="12" fill="#1b1b1b"/></svg>`;
    w.innerHTML = s;
    w.append(h('div', 'ra-vu-lamp'));
    const nd = w.querySelector('.ra-needle');
    meterFn(ctx, (k, v) => { if (k === key) nd.style.transform = `rotate(${ang(v)}deg)`; });
    return w;
  }

  function gauge(maxSec) {
    const w = h('div', 'ra-gauge');
    let s = '<svg viewBox="0 0 120 72">';
    for (let i = 0; i <= 10; i++) {
      const a = (-80 + i * 16) * Math.PI / 180, x1 = 60 + Math.sin(a) * 52, y1 = 66 - Math.cos(a) * 52, x2 = 60 + Math.sin(a) * 45, y2 = 66 - Math.cos(a) * 45;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2a2620" stroke-width="${i % 5 ? 1 : 2}"/>`;
      if (i % 2 === 0) s += `<text x="${60 + Math.sin(a) * 37}" y="${69 - Math.cos(a) * 37}" font-size="7" text-anchor="middle" font-family="Menlo,monospace" fill="#2a2620">${(maxSec * i / 10).toFixed(0)}</text>`;
    }
    s += '<text x="60" y="48" font-size="6.5" letter-spacing="1.2" text-anchor="middle" font-family="Helvetica,Arial" fill="#6d6455">DECAY s</text>';
    s += '<g class="ra-gn" style="transform-origin:60px 66px;transition:transform .25s"><line x1="60" y1="66" x2="60" y2="16" stroke="#b3261e" stroke-width="1.5"/></g><circle cx="60" cy="66" r="5" fill="#2a2620"/></svg>';
    w.innerHTML = s;
    const n = w.querySelector('.ra-gn');
    return { el: w, set(sec) { n.style.transform = `rotate(${-80 + 160 * Math.min(1, sec / maxSec)}deg)`; } };
  }

  /* ---------------- per-model faceplates ---------------- */
  const BUILD = {
    hall(ctx) {
      const d = vfd(ctx, '', 24);
      d.l1.textContent = `${String(ctx.data.name || 'HALL').toUpperCase()}`;
      d.l2.textContent = 'READY';
      const progs = [['HALL', 'Hall Reverb'], ['ROOM', 'Room Reverb'], ['CHMBR', 'Chamber Reverb'], ['PLATE', 'Plate Reverb'], ['AMB', 'Ambience']];
      const pr = h('div', 'ra-swrow');
      progs.forEach(([lb, type]) => {
        const b = h('button', 'ra-btn' + (norm(type) === norm(ctx.data.name) ? ' on' : ''), lb);
        b.type = 'button'; b.title = type; b.onclick = () => ctx.program(type); pr.append(b);
      });
      const left = h('div', 'ra-col'); left.append(d.el, pr, h('div', 'ra-meterlbl', 'PROGRAM'));
      ctx.face.append(left, h('div', 'ra-sep'), knobBlock(ctx));
      const pd = ctx.find('PRE DELAY'), dc = ctx.find('DECAY'), sz = ctx.find('SIZE');
      const draw = () => {
        const rd = dc >= 0 ? ctx.S.val[dc] : .5, rs = sz >= 0 ? ctx.S.val[sz] : .5, k0 = pd >= 0 ? Math.round(ctx.S.val[pd] * 4) : 0;
        d.bars.forEach((b, i) => { const x = i - k0; b.style.height = x < 0 ? '1px' : (100 * Math.exp(-x / (1.5 + rd * 14)) * (0.55 + 0.45 * rs)).toFixed(1) + '%'; });
      };
      ctx.onParam(draw); draw();
    },

    plate(ctx) {
      const win = h('div', 'ra-platewin'); win.append(h('i'), h('i'), h('i'));
      const g = gauge(10);
      const col = h('div', 'ra-col'); col.append(win, h('div', 'ra-meterlbl', 'PLATE'));
      const gc = h('div', 'ra-col'); gc.append(g.el);
      ctx.face.append(col, gc, h('div', 'ra-sep'), knobBlock(ctx));
      const dc = ctx.find('DECAY');
      const upd = () => { if (dc < 0) return; const s = ctx.sec(dc); g.set(s); win.style.setProperty('--shim', (0.6 + s * 0.45).toFixed(2) + 's'); win.querySelectorAll('i').forEach(i => i.style.animationDuration = (0.6 + s * 0.45).toFixed(2) + 's'); };
      ctx.onParam(upd); upd();
    },

    delay(ctx) {
      const deck = h('div', 'ra-deck'), r1 = h('div', 'ra-reel'), r2 = h('div', 'ra-reel');
      deck.append(r1, h('div', 'ra-head'), r2, h('div', 'ra-tape'));
      const lamp = h('span', 'ra-led on ra-blink'); lamp.style.setProperty('--c', 'var(--ra-led-amber)');
      const tap = h('button', 'ra-btn', 'TAP'); tap.type = 'button';
      const ctr = h('div', 'ra-row'); ctr.style.alignItems = 'center';
      const ll = h('div', 'ra-col'); ll.append(lamp, h('div', 'ra-meterlbl', 'ECHO'));
      ctr.append(ll, tap);
      const mode = ctx.take('MODE');
      if (mode >= 0) ctr.append(control(ctx, mode, 'sm', ctx.model.k));
      const col = h('div', 'ra-col'); col.append(deck, ctr);
      ctx.face.append(col, h('div', 'ra-sep'), knobBlock(ctx));
      const tm = ctx.find('TIME');
      const upd = () => {
        if (tm < 0) return; const s = Math.max(0.02, ctx.sec(tm));
        deck.querySelectorAll('.ra-reel').forEach(r => r.style.setProperty('--spin', (1.2 + s * 2.4).toFixed(2) + 's'));
        lamp.style.setProperty('--period', Math.min(3, Math.max(0.06, s)).toFixed(3) + 's');
      };
      ctx.onParam(upd); upd();
      let taps = [];
      tap.onclick = () => {
        const t = performance.now(); taps = taps.filter(x => t - x < 3000); taps.push(t);
        if (taps.length < 2 || tm < 0) return;
        const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
        const inf = ctx.info[tm]; ctx.set(tm, toRaw(inf, inf.unit === 'ms' ? iv : iv / 1000), true);
      };
    },

    chorus(ctx) {
      const d = vfd(ctx, 'ra-lcd-blue', 0); d.l1.textContent = String(ctx.data.name || 'CHORUS').toUpperCase(); d.l2.textContent = 'READY';
      const lfo = h('span', 'ra-led on ra-blink'); lfo.style.setProperty('--c', 'var(--ra-led-blue)');
      const ll = h('div', 'ra-row'); ll.style.alignItems = 'center'; ll.append(lfo, h('div', 'ra-meterlbl', 'LFO RATE'));
      const col = h('div', 'ra-col'); col.append(d.el, ll);
      ctx.face.append(col, h('div', 'ra-sep'), knobBlock(ctx));
      const sp = ctx.find('SPEED');
      const upd = () => { if (sp < 0) return; const hz = Math.max(0.01, +ctx.eng(sp)); lfo.style.setProperty('--period', Math.min(20, 1 / hz).toFixed(3) + 's'); };
      ctx.onParam(upd); upd();
    },

    geq(ctx) {
      const ps = (ctx.data.info || []).map(i => i.p);
      const master = ps.find(p => /master|level|gain/i.test(ctx.info[p].name));
      const bands = ps.filter(p => p !== master && ctx.info[p].scale !== 'enum').slice(0, 31);
      const inf0 = ctx.info[bands[0]] || { min: -15, max: 15, unit: 'dB' };
      const bank = h('div', 'ra-geq-bank'), sc = h('div', 'ra-geq-scale');
      [inf0.max, 0, inf0.min].forEach(v => sc.append(h('span', null, (v > 0 ? '+' : '') + v)));
      bank.append(sc);
      bands.forEach(p => { ctx.S.used.add(p); bank.append(slider(ctx, p, ctx.info[p].name)); });
      const right = h('div', 'ra-col');
      if (master != null) { ctx.S.used.add(master); right.append(slider(ctx, master, 'MASTER')); }
      const flat = h('button', 'ra-btn', 'FLAT'); flat.type = 'button';
      flat.onclick = () => bands.forEach(p => ctx.set(p, toRaw(ctx.info[p], 0), true));
      right.append(flat);
      const wrap = h('div', 'ra-row'); wrap.style.alignItems = 'flex-end'; wrap.append(bank, right);
      ctx.face.append(wrap);
    },

    varimu(ctx) {
      const act = ctx.take('ACTIVE');
      const tubes = h('div', 'ra-tubes'); tubes.append(h('i', 'ra-tube'), h('i', 'ra-tube'));
      const left = h('div', 'ra-col'); left.append(vuMeter(ctx, 'gr'));
      const tl = h('div', 'ra-row'); tl.style.alignItems = 'center'; tl.append(tubes);
      if (act >= 0) tl.append(control(ctx, act, 'sm'));
      left.append(tl);
      ctx.face.append(left, h('div', 'ra-sep'), knobBlock(ctx));
      if (act >= 0) ctx.onParam((p, r) => { if (p === act) ctx.face.parentNode.classList.toggle('ra-off', r < 0.5); });
      simulate(ctx, 'varimu');
    },

    deess(ctx) {
      const m = h('div', 'ra-row'); m.append(ladder(ctx, 'grL', 10, 'L'), ladder(ctx, 'grR', 10, 'R'));
      const col = h('div', 'ra-col'); col.append(m, h('div', 'ra-meterlbl', 'GR'), group(ctx, ['MODE', 'CH LINK'], 'sm', ctx.model.k));
      ctx.face.append(col, h('div', 'ra-sep'), knobBlock(ctx));
      simulate(ctx, 'deess');
    },

    limit(ctx) {
      const col = h('div', 'ra-col');
      col.append(ladder(ctx, 'gr', 14, 'Gain reduction', true), ladder(ctx, 'outlvl', 14, 'Output', true), group(ctx, ['STEREO LINK', 'AUTO GAIN'], 'sm', ctx.model.k));
      ctx.face.append(col, h('div', 'ra-sep'), knobBlock(ctx));
      simulate(ctx, 'limit');
    },

    generic(ctx) { ctx.face.append(h('div', 'ra-grow')); },
  };

  /* Demo-only meter motion. Real meters: call handle.setMeter() from the console's meter stream.
     Runs only when data.simulateMeters === true. */
  function simulate(ctx, kind) {
    if (!ctx.data.simulateMeters) return;
    let lvl = 0.5;
    const v = n => { const p = ctx.find(n); return p >= 0 ? ctx.S.val[p] : 0.5; };
    const fire = (k, x) => (ctx.S.meterFns || []).forEach(f => f(k, x));
    ctx.every(90, () => {
      lvl = Math.max(0, Math.min(1, lvl + (Math.random() - 0.48) * 0.25));
      if (Math.random() < 0.08) lvl = 0.9 + Math.random() * 0.1;
      if (kind === 'varimu') { const on = v('ACTIVE') >= 0.5; fire('gr', on ? Math.max(0, (lvl * (0.4 + v('INPUT GAIN')) - (1 - v('THRESHOLD')) * 0.8) * 30) : 0); }
      if (kind === 'deess') { fire('grL', Math.max(0, (lvl - 0.45) * 40 * v('HI BAND L') * 2)); fire('grR', Math.max(0, (lvl - 0.45) * 40 * v('HI BAND R') * 2)); }
      if (kind === 'limit') { const g = Math.max(0, (lvl * (0.5 + v('INPUT GAIN')) - 0.6) * 25 * (0.5 + v('SQUEEZE'))); fire('gr', g); fire('outlvl', Math.min(20, 12 + lvl * 8 - g * 0.2)); }
    });
  }

  /* ---------------- demo data (illustrative ranges, NOT console-verified) ---------------- */
  function P(name, unit, min, max, scale, v, en) { return { name, unit, min, max, scale, v, enum: en }; }
  const FREQS = ['20', '25', '31.5', '40', '50', '63', '80', '100', '125', '160', '200', '250', '315', '400', '500', '630', '800', '1k', '1k25', '1k6', '2k', '2k5', '3k15', '4k', '5k', '6k3', '8k', '10k', '12k5', '16k', '20k'];
  const REV = [P('PRE DELAY', 'ms', 0, 200, 'lin', .5), P('DECAY', 's', .2, 10, 'log', .45), P('SIZE', '', 2, 100, 'lin', .5), P('DAMPING', 'Hz', 1000, 20000, 'log', .5), P('DIFFUSE', '', 1, 30, 'lin', .5), P('LEVEL', 'dB', -12, 12, 'lin', .5), P('LO CUT', 'Hz', 10, 500, 'log', .5), P('HI CUT', 'Hz', 200, 20000, 'log', .5), P('BASS MULT', 'x', .5, 2, 'log', .5)];
  const DEMO = {
    'Hall Reverb': REV.concat([P('SPREAD', '', 0, 50, 'lin', .5), P('SHAPE', '', 0, 250, 'lin', .5), P('MOD SPEED', 'Hz', 0, 100, 'lin', .5)]),
    'Plate Reverb': REV.concat([P('XOVER', 'Hz', 10, 500, 'log', .5), P('MOD DEPTH', '', 1, 50, 'lin', .5), P('MOD SPEED', 'Hz', 0, 100, 'lin', .5)]),
    'Stereo Delay': [P('MIX', '%', 0, 100, 'lin', .5), P('TIME', 'ms', 1, 3000, 'lin', .15), P('MODE', '', 0, 1, 'enum', 1, ['M', 'ST']),
      P('FACTOR L', '', 0, 8, 'enum', .5, ['1/4', '3/8', '1/2', '2/3', '1', '4/3', '3/2', '2', '3']), P('FACTOR R', '', 0, 8, 'enum', .5, ['1/4', '3/8', '1/2', '2/3', '1', '4/3', '3/2', '2', '3']),
      P('OFFSET L/R', 'ms', -100, 100, 'lin', .5), P('LO CUT', 'Hz', 10, 500, 'log', .5), P('HI CUT', 'Hz', 200, 20000, 'log', .5),
      P('FEED LO CUT', 'Hz', 10, 500, 'log', .5), P('FEED L', '%', 1, 100, 'lin', .5), P('FEED R', '%', 1, 100, 'lin', .5), P('FEED HI CUT', 'Hz', 200, 20000, 'log', .5)],
    'Stereo Chorus': [P('SPEED', 'Hz', .05, 5, 'log', .5), P('WIDTH L', '%', 0, 100, 'lin', .5), P('WIDTH R', '%', 0, 100, 'lin', .5), P('DELAY L', 'ms', .5, 50, 'log', .4), P('DELAY R', 'ms', .5, 50, 'log', .4),
      P('MIX', '%', 0, 100, 'lin', .5), P('LO CUT', 'Hz', 10, 500, 'log', .5), P('HI CUT', 'Hz', 200, 20000, 'log', .5), P('PHASE', '°', 0, 180, 'lin', .5), P('WAVE', '', 0, 100, 'lin', .5), P('SPREAD', '%', 0, 100, 'lin', .5)],
    'Graphic EQ': FREQS.map((f, i) => P(f, 'dB', -15, 15, 'lin', .5 + 0.12 * Math.sin(i / 4) - (i > 26 ? .06 : 0))).concat([P('Master', 'dB', -15, 15, 'lin', .5)]),
    'Fair Comp': [P('ACTIVE', '', 0, 1, 'enum', 1, ['OFF', 'ON']), P('INPUT GAIN', 'dB', -20, 20, 'lin', .5), P('THRESHOLD', '', 0, 10, 'lin', .5), P('TIME', '', 1, 6, 'enum', .4, ['1', '2', '3', '4', '5', '6']),
      P('BIAS', '%', 0, 100, 'lin', .5), P('OUTPUT GAIN', 'dB', -20, 20, 'lin', .5), P('BALANCE', '', -100, 100, 'lin', .5)],
    'De-Esser': [P('LO BAND L', '', 0, 50, 'lin', .5), P('HI BAND L', '', 0, 50, 'lin', .5), P('LO BAND R', '', 0, 50, 'lin', .5), P('HI BAND R', '', 0, 50, 'lin', .5),
      P('MODE', '', 0, 1, 'enum', 0, ['FEM', 'MALE']), P('CH LINK', '', 0, 1, 'enum', 0, ['ST', 'MS'])],
    'Precision Limiter': [P('INPUT GAIN', 'dB', 0, 24, 'lin', .37), P('OUT GAIN', 'dB', -24, 0, 'lin', .63), P('SQUEEZE', '%', 0, 100, 'lin', .5), P('KNEE', 'dB', 0, 10, 'lin', .5),
      P('ATTACK', 'ms', .05, 1, 'log', .5), P('RELEASE', 'ms', 20, 3000, 'log', .5), P('STEREO LINK', '', 0, 1, 'enum', 1, ['OFF', 'ON']), P('AUTO GAIN', '', 0, 1, 'enum', 0, ['OFF', 'ON'])],
  };
  const CAT = { 'Hall Reverb': 'REVERB', 'Plate Reverb': 'REVERB', 'Stereo Delay': 'DELAY', 'Stereo Chorus': 'MODULATION', 'Graphic EQ': 'GRAPHIC EQ', 'Fair Comp': 'DYNAMICS', 'De-Esser': 'DYNAMICS', 'Precision Limiter': 'DYNAMICS' };
  function demoData(name) {
    const list = DEMO[name]; if (!list) return null;
    return { type: name, name, cat: CAT[name], simulateMeters: true,
      info: list.map((x, p) => ({ p, name: x.name, unit: x.unit, min: x.min, max: x.max, scale: x.scale, enum: x.enum })),
      pars: list.map((x, p) => ({ p, name: x.name, v: x.v })) };
  }

  window.RigoAnalog = {
    version: '1.0.0',
    render, demoData, models: () => MODELS.map(m => m.id),
    supports: data => !!data && pick(data) !== GENERIC,
    modelFor: data => pick(data || {}).id,
    eng, fmt, toRaw,
  };
})();
