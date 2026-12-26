// Puts the 3D figures on the cards of a page: v3.html and home.html use it.
//   const cards = Cards3D({ root, sex, clips, ..., drawn })
//   cards.figure(name, key)   the picture part of a card, as HTML
//   cards.refresh()           after new cards have been put into `root`
// clips: { key: clip } with one clip or a list that takes turns. byName: { move: clip } comes first.
// labels: { clip: text } for lists. notes: { key: text } where a figure shows only a part of the move. turn: { key: radians }.
// drawn(canvas, key, time, kind) draws the 2D figure: for moves without a clip, while a clip loads, and without WebGL.
function Cards3D({ root, sex, clips, byName = {}, labels = {}, notes = {}, turn = {}, drawn }) {
  const DATA = 'v3/data', RED = 0xff4f2e;
  const HOLD = 4;             // seconds a stretch stays in its end position
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const clipsFor = (name, key) => [byName[name] ?? clips[key] ?? []].flat();
  let active = [];            // one entry per card on the page
  let lib = null, figures = null, catalog = {};   // the 3D code, once it has loaded
  let flat = false;           // true when this browser can't show 3D

  const started = (async () => {
    try {
      const [code, list] = await Promise.all([import(new URL('v3/figures.js', document.baseURI)), fetch(DATA + '/catalog.json').then(r => r.ok ? r.json() : Promise.reject(r.status))]);
      catalog = list; lib = code;
      figures = new code.Figures(DATA, sex, id => catalog[id].muscles.map(m => m[1]), RED);
    } catch (e) { console.warn('3D figures are off:', e); flat = true; }
  })();

  function figure(name, key) {
    const solid = clipsFor(name, key).length > 0;
    const canvas = `<canvas data-a="${key}" data-name="${esc(name)}" role="img" aria-label="Animation: ${esc(name)}"></canvas>`;
    return solid
      ? `<button class="fig solid" aria-label="Open ${esc(name)} in a bigger view">${canvas}${notes[key] ? `<i>${notes[key]}</i>` : ''}</button>`
      : `<div class="fig still">${canvas}<i>2D</i></div>`;
  }

  function refresh() {
    active = [...root.querySelectorAll('.fig canvas')].map(cv => {
      const key = cv.dataset.a, name = cv.dataset.name, kind = cv.closest('section').className;
      return { cv, key, name, kind, clips: clipsFor(name, key), hold: kind === 'post', yaw: turn[key] ?? 0, since: 0, start: 0, drawn: 0, shown: '', asked: new Set() };
    });
  }

  // Which clip and frame a card shows `s` seconds after it started. A stretch pauses in its end position.
  function moment(a, s) {
    const spans = a.clips.map(id => { const f = figures.get(id); return f && f.skin.frames / f.skin.clip.header.fps + (a.hold ? HOLD : 0); });
    if (spans.some(x => !x)) return null;
    let r = s % spans.reduce((x, y) => x + y, 0), i = 0;
    while (r >= spans[i]) r -= spans[i++];
    const f = figures.get(a.clips[i]), fps = f.skin.clip.header.fps;
    if (a.hold) { const top = (catalog[f.id].hold ?? 0) / fps; r = r < top ? r : Math.max(top, r - HOLD); }
    return { f, frame: Math.min(f.skin.frames - 1, Math.floor(r * fps)) };
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let lastTidy = 0;
  function tick(t) {
    requestAnimationFrame(tick);
    if (sheet.open) return;
    const due = [], near = new Set();
    for (const a of active) {
      const r = a.cv.getBoundingClientRect(), seen = r.bottom > 0 && r.top < innerHeight;
      const solid = a.clips.length && !flat && !a.failed;
      if (solid && figures && r.bottom > -innerHeight / 2 && r.top < innerHeight * 1.75) for (const id of a.clips) {   // load a little ahead
        near.add(id);
        if (figures.get(id) || a.asked.has(id)) continue;
        a.asked.add(id);
        figures.loaded(id).then(() => a.asked.delete(id)).catch(e => { if (!a.failed) { console.warn('No 3D for', id, e); a.failed = true; figures.forget(id); } });
      }
      if (!seen) { a.since = 0; continue; }
      a.since ||= t;
      const m = solid && figures && !figures.lost && moment(a, a.start ? (t - a.start) / 1000 : 0);
      if (m) { a.start ||= t; due.push([a, m]); }
      else if (!solid || a.failed || t - a.since > 600) { a.shown = ''; drawn(a.cv, a.key, t, a.kind); }
    }
    // Draw the figures that waited longest, and stop when this screen refresh is used up.
    due.sort((p, q) => p[0].drawn - q[0].drawn);
    const from = performance.now();
    for (const [a, { f, frame }] of due) {
      const yaw = a.yaw + (calm.matches ? 0 : 0.22 * Math.sin((t - a.start) / 2600));
      const key = f.id + frame + (a.turning ? yaw : '') + a.cv.clientWidth;
      if (key === a.shown && !a.hold) continue;
      if (a.hold && t - a.drawn < 32) continue;
      figures.draw(a.cv, f, frame, yaw);
      a.shown = key; a.drawn = t;
      if (performance.now() - from > 9) break;
    }
    if (figures && t - lastTidy > 2000) { lastTidy = t; figures.tidy(near); }
  }

  // ---------- Turn a figure on its card, or tap it ----------
  let press = null;
  const cardOf = b => active.find(a => b.contains(a.cv));
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('.solid'); if (!b || e.button) return;
    const a = cardOf(b); press = { a, x: e.clientX, yaw: a.yaw, moved: false, id: e.pointerId };
  });
  addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    const dx = e.clientX - press.x;
    if (Math.abs(dx) > 6) press.moved = press.a.turning = true;
    if (press.moved) press.a.yaw = press.yaw - dx * 0.012;
  });
  const letGo = () => { if (press) { press.a.turning = false; const p = press; setTimeout(() => { if (press === p) press = null; }, 80); } };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
  root.addEventListener('click', e => {
    const b = e.target.closest('.solid'); if (!b) return;
    if (press?.moved) return;                    // it was a turn, not a tap
    openSheet(cardOf(b));
  });

  // ---------- Big view ----------
  document.body.insertAdjacentHTML('beforeend', `<dialog class="sheet" id="sheet" aria-labelledby="sheetName">
    <header><div style="flex:1"><h2 id="sheetName"></h2><p id="sheetMuscles"></p></div><button id="sheetClose">Close</button></header>
    <div class="stage"><canvas id="sheetCanvas" aria-label="3D figure. Drag to turn, pinch to zoom."></canvas><p class="say" id="sheetSay"></p></div>
    <footer>
      <div class="row"><button id="sheetPlay">Pause</button><button id="sheetSlow" aria-pressed="false">Slow</button><span class="row" id="sheetClips"></span></div>
      <p id="sheetHint" style="margin-top:10px">Common mistakes: tap one to see it, tap again for good form.</p>
      <div class="row" id="sheetMistakes"></div>
    </footer></dialog>`);
  const $ = id => document.getElementById(id), sheet = $('sheet');
  let player = null, sheetClip = '', mistake = null;
  async function openSheet(a) {
    await started;
    if (flat || a.failed) return;
    sheet.showModal();
    $('sheetName').textContent = a.name;
    if (!player) {
      try { player = new lib.ExercisePlayer($('sheetCanvas'), { data: DATA, accent: RED }); }
      catch (e) { console.warn(e); $('sheetSay').textContent = "This browser can't open the big view."; return; }
    }
    player.speed = 1; $('sheetSlow').setAttribute('aria-pressed', false);
    $('sheetClips').replaceChildren(...(a.clips.length > 1 ? a.clips.map(id => chip(labels[id], () => loadSheet(id), id)) : []));
    loadSheet(a.clips[0]);
  }
  function chip(text, onclick, id) { const b = document.createElement('button'); b.textContent = text; b.onclick = onclick; b.dataset.id = id; return b; }
  async function loadSheet(id) {
    sheetClip = id; mistake = null;
    const { muscles, mistakes = [] } = catalog[id];
    $('sheetMuscles').textContent = muscles.map(m => m[0]).join(', ');
    $('sheetMistakes').replaceChildren(...mistakes.map(([mid, region, label]) => {
      const b = chip(label, () => { mistake = mistake?.id === mid ? null : { id: mid, region }; player.compare(mistake); paintSheet(); }, mid);
      b.className = 'bad'; return b;
    }));
    $('sheetHint').hidden = !mistakes.length;
    player.play(); paintSheet();
    $('sheetSay').textContent = 'Loading…';
    try { if (await player.load(id, sex, muscles.map(m => m[1])) && sheetClip === id) $('sheetSay').textContent = ''; }
    catch (e) { if (sheetClip === id && e.name !== 'AbortError') { console.warn(e); $('sheetSay').textContent = "Couldn't load this figure. Check your connection, then close and try again."; } }
  }
  function paintSheet() {
    for (const b of $('sheetMistakes').children) b.setAttribute('aria-pressed', b.dataset.id === mistake?.id);
    for (const b of $('sheetClips').children) b.setAttribute('aria-pressed', b.dataset.id === sheetClip);
    $('sheetPlay').textContent = player.playing ? 'Pause' : 'Play';
  }
  $('sheetClose').onclick = () => sheet.close();
  $('sheetPlay').onclick = () => { if (!player) return; player.playing ? player.pause() : player.play(); paintSheet(); };
  $('sheetSlow').onclick = e => { if (!player) return; const slow = player.speed === 1; player.speed = slow ? 0.4 : 1; e.target.setAttribute('aria-pressed', slow); };
  sheet.addEventListener('close', () => player?.pause());

  requestAnimationFrame(tick);
  return { figure, refresh, get state() { return { active, figures, flat }; } };
}
