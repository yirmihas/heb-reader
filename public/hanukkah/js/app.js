// The Story of the Maccabees — the history behind Hanukkah, in simple Hebrew.
// Eight chapters; finishing a chapter's questions lights one candle of the hanukkiah.

(function () {
  const { CHAPTERS, GLOSSARY, SCENES, EVENTS, WORDS } = window
  const CREDITS = window.CREDITS || {}
  const app = document.getElementById('app')

  // ── Persistence ─────────────────────────────────────────────
  const store = {
    get(k, d) { try { const v = localStorage.getItem('hk.' + k); return v ? JSON.parse(v) : d } catch { return d } },
    set(k, v) { try { localStorage.setItem('hk.' + k, JSON.stringify(v)) } catch {} },
  }
  const settings = Object.assign({ nikud: true, sound: true }, store.get('settings', {}))
  const done = new Set(store.get('done', []))
  const saveDone = () => store.set('done', [...done])

  // ── Helpers ─────────────────────────────────────────────────
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const heb = s => (settings.nikud ? s : s.replace(/[֑-ׇ]/g, ''))
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const img = k => `img/${k}.jpg`
  const credit = k => { const c = CREDITS[k]; return c ? `${c.artist} · ${c.license}` : '' }
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  // "{text|term}" → tappable term; everything else plain
  const marked = s => esc(heb(s)).replace(/\{([^|}]+)\|([a-z-]+)\}/g, (_, t, k) => `<span class="term" data-term="${k}">${t}</span>`)

  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
  }

  // ── Sound ───────────────────────────────────────────────────
  let actx = null
  function tone(freqs, { dur = 0.5, gap = 0.1, vol = 0.08, type = 'sine' } = {}) {
    if (!settings.sound) return
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)()
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * gap
        o.type = type; o.frequency.value = f
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05)
      })
    } catch {}
  }
  const sfx = {
    yes: () => tone([523.25, 783.99], { dur: 0.55 }),
    no: () => tone([196], { dur: 0.25, vol: 0.05, type: 'triangle' }),
    light: () => tone([392, 523.25, 659.25, 783.99, 1046.5], { dur: 0.9, gap: 0.12 }),
  }

  // ── Screens & sheets ────────────────────────────────────────
  function show(node) { closeSheet(); app.innerHTML = ''; app.appendChild(node); window.scrollTo(0, 0) }
  function openSheet(node) {
    closeSheet()
    const scrim = h('<div class="scrim"></div>')
    scrim.addEventListener('click', closeSheet)
    const sheet = h('<div class="sheet" role="dialog"></div>')
    sheet.appendChild(node)
    document.body.append(scrim, sheet)
    return sheet
  }
  function closeSheet() { document.querySelectorAll('.scrim, .sheet').forEach(n => n.remove()) }

  // ── The hanukkiah ───────────────────────────────────────────
  // Candles are placed right to left; night 1 is on the far right.
  function hanukkiah(lit, { fresh = -1 } = {}) {
    const xs = [420, 375, 330, 285, 175, 130, 85, 40]
    const candle = (x, y, i, on, isNew) => `
      <g class="${on ? 'lit' : ''} ${isNew ? 'new' : ''}">
        <circle class="glow" cx="${x}" cy="${y - 14}" r="34" fill="url(#glow)"/>
        <rect class="candle ${on ? 'lit' : ''}" x="${x - 6}" y="${y}" width="12" height="44" rx="2"/>
        <line x1="${x}" y1="${y}" x2="${x}" y2="${y - 5}" stroke="#3a2a18" stroke-width="1.5"/>
        <path class="flame" d="M${x} ${y - 30} C ${x + 9} ${y - 18}, ${x + 7} ${y - 6}, ${x} ${y - 5} C ${x - 7} ${y - 6}, ${x - 9} ${y - 18}, ${x} ${y - 30} Z" fill="url(#flame)"/>
      </g>`
    return `
      <svg class="hanukkiah" viewBox="0 0 460 300" aria-label="Hanukkiah with ${lit.length} of 8 candles lit">
        <defs>
          <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d58e"/><stop offset=".5" stop-color="#c9973f"/><stop offset="1" stop-color="#8a6324"/></linearGradient>
          <radialGradient id="flame" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#fff8dc"/><stop offset=".45" stop-color="#ffd36b"/><stop offset="1" stop-color="#ff8a2a"/></radialGradient>
          <radialGradient id="glow"><stop offset="0" stop-color="rgba(255,205,110,.55)"/><stop offset="1" stop-color="rgba(255,205,110,0)"/></radialGradient>
        </defs>
        <path class="metal" d="M30 136 H430 a6 6 0 0 1 0 12 H30 a6 6 0 0 1 0 -12Z"/>
        ${xs.map(x => `<path class="metal" d="M${x - 11} 126 h22 l-3 12 h-16z"/>`).join('')}
        <path class="metal" d="M222 94 h16 v176 h-16z"/>
        <path class="metal" d="M216 86 h28 l-4 12 h-20z"/>
        <path class="metal" d="M170 286 Q230 238 290 286 Z"/>
        <path class="metal" d="M150 286 h160 a5 5 0 0 1 0 10 h-160 a5 5 0 0 1 0 -10z"/>
        ${candle(230, 42, -1, true, false)}
        ${xs.map((x, i) => candle(x, 82, i, lit.includes(i + 1), fresh === i + 1)).join('')}
      </svg>`
  }

  // ── Map scenes ──────────────────────────────────────────────
  function mountScene(box, key, { animate = true } = {}) {
    const sc = SCENES[key]
    const map = new AtlasMap(box, {})
    const proj = window.atlasGeo().projection
    if (sc.areas) map.setClasses(sc.areas)
    const [[a, b], [c, d]] = sc.view
    const pts = [[a, b], [c, b], [a, d], [c, d], [(a + c) / 2, b], [(a + c) / 2, d]].map(p => proj(p))
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
    const view = map.viewFor([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { pad: 0, minW: 1 })
    map.zoomTo(view, false)
    const u = n => map.px(n, view.w)
    const NS = 'http://www.w3.org/2000/svg'
    const el = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n }

    if (sc.route) {
      const p = sc.route.map(q => proj(q))
      const d = 'M' + p.map(q => q.join(',')).join(' L')
      const id = 'm' + Math.random().toString(36).slice(2)
      const mask = el('mask', { id })
      const reveal = el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': u(16), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': animate ? 1 : 0 })
      mask.appendChild(reveal)
      map.svg.querySelector('defs').appendChild(mask)
      const route = el('path', { d, class: 'route', mask: `url(#${id})` })
      map.marks.appendChild(route)
      if (animate) reveal.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 4200, delay: 500, easing: 'ease-in-out', fill: 'forwards' })
    }
    ;(sc.places || []).forEach((pl, i) => {
      const [x, y] = proj(pl.at)
      const g = el('g', { class: 'fade-in', style: `animation-delay:${animate ? 0.6 + i * 0.5 : 0}s` })
      if (pl.star) {
        const s = u(9), pts = []
        for (let k = 0; k < 10; k++) { const ang = (Math.PI / 5) * k - Math.PI / 2, r = k % 2 ? s * 0.45 : s; pts.push(`${x + Math.cos(ang) * r},${y + Math.sin(ang) * r}`) }
        g.appendChild(el('polygon', { points: pts.join(' '), class: 'place-star' }))
      } else if (pl.sword) {
        g.appendChild(el('path', { d: `M${x - u(6)} ${y - u(6)} L${x + u(6)} ${y + u(6)} M${x + u(6)} ${y - u(6)} L${x - u(6)} ${y + u(6)}`, stroke: '#8a3f1e', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' }))
      } else g.appendChild(el('circle', { cx: x, cy: y, r: u(5), class: 'place-dot' }))
      const below = pl.dy === 1
      const t1 = el('text', { x, y: below ? y + u(26) : y - u(14), class: 'place-he', 'font-size': u(19) }); t1.textContent = heb(pl.he)
      const t2 = el('text', { x, y: below ? y + u(41) : y - u(36), class: 'place-en', 'font-size': u(13) }); t2.textContent = pl.en
      g.append(t1, t2)
      map.marks.appendChild(g)
    })
    if (sc.areas && (sc.areas.ptolemy || sc.areas.seleucid) && key === 'kingdoms') {
      box.appendChild(h(`<div class="legend">
        <span><i style="background:#7fa0c7"></i><span class="he">${heb('מַלְכֵי מִצְרַיִם')}</span></span>
        <span><i style="background:#d08a5f"></i><span class="he">${heb('מַלְכֵי סוּרְיָה')}</span></span>
        <span><i style="background:#e6b85c"></i><span class="he">${heb('יְהוּדָה')}</span></span></div>`))
    }
    return map
  }

  // ── Glossary popover ────────────────────────────────────────
  function gloss(key) {
    const g = GLOSSARY[key]; if (!g) return
    const node = h(`<div class="gloss">
      <div class="g-media">${g.img ? `<img src="${img(g.img)}" alt="">` : g.map ? '<div class="map-box"></div>' : ''}</div>
      <div class="g-body">
        <div class="g-he" lang="he">${heb(g.he)}</div>
        <div class="g-en">${esc(g.en)}</div>
        <p class="g-note">${esc(g.note)}</p>
        ${g.img && credit(g.img) ? `<div class="g-credit">${esc(credit(g.img))}</div>` : ''}
        <div class="g-close"><button class="btn btn-ghost">Close</button></div>
      </div></div>`)
    if (!g.img && !g.map) node.querySelector('.g-media').remove()
    node.querySelector('.g-close button').addEventListener('click', closeSheet)
    openSheet(node)
    if (g.map) mountScene(node.querySelector('.map-box'), g.map, { animate: false })
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('.term')
    if (t) gloss(t.dataset.term)
  })

  // ── Home ────────────────────────────────────────────────────
  function home() {
    const lit = [...done]
    const node = h(`
      <section class="screen">
        <div class="home-head">
          <div class="caps">The true story of Hanukkah</div>
          <h1 lang="he">${heb('סִפּוּר הַמַּכַּבִּים')}</h1>
        </div>
        ${hanukkiah(lit)}
        <div class="candle-count">${lit.length === 8 ? '<b>All eight candles are lit!</b> חַג שָׂמֵחַ' : `<b>${lit.length}</b> of 8 candles lit — read a chapter to light the next one`}</div>
        <div class="meander"></div>
        <div class="chapters">
          ${CHAPTERS.map(c => `
            <button class="ch-card ${done.has(c.id) ? 'done' : ''}" data-ch="${c.id}">
              <span class="thumb"><img src="${img(c.img)}" alt=""><span class="num">${c.id}</span></span>
              <span class="txt">
                <span class="t-he" lang="he">${heb(c.title)}</span>
                <span class="t-en">${esc(c.titleEn)}</span>
                <span class="t-yr">${esc(c.year)}</span>
              </span>
              ${done.has(c.id) ? `<svg class="lamp" viewBox="0 0 12 18"><path d="M6 0 C10 6 9 12 6 12 C3 12 2 6 6 0Z" fill="#ffcf6b"/><rect x="4" y="12" width="4" height="6" fill="#f4ead6"/></svg>` : ''}
            </button>`).join('')}
        </div>
        <div class="meander"></div>
        <div class="games2">
          <button class="g2" data-g="timeline"><img src="${img('alexander')}" alt=""><span class="he" lang="he">${heb('צִיר הַזְּמַן')}</span><span class="en">Timeline</span><span class="d">What happened first?</span></button>
          <button class="g2" data-g="words"><img src="${img('dreidel')}" alt=""><span class="he" lang="he">${heb('מִלִּים')}</span><span class="en">Words</span><span class="d">Pictures and words of Hanukkah</span></button>
        </div>
        ${location.pathname.split('/').filter(Boolean).length ? '<a class="all-games" href="/">← All games</a>' : ''}
        <button class="settings-chip" data-act="settings"><span>${settings.nikud ? 'with nikud' : 'without nikud'}</span> · <span>${settings.sound ? 'sound on' : 'silent'}</span> · <span>Settings</span></button>
      </section>`)
    node.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => chapter(+b.dataset.ch)))
    node.querySelector('[data-g=timeline]').addEventListener('click', timeline)
    node.querySelector('[data-g=words]').addEventListener('click', words)
    node.querySelector('[data-act=settings]').addEventListener('click', openSettings)
    show(node)
  }

  function openSettings() {
    const node = h(`<div class="set">
      <h2>Settings</h2>
      <div class="set-group"><div class="set-label">Nikud</div><div class="chips" data-k="nikud">
        <button class="chip ${settings.nikud ? 'on' : ''}" data-v="1"><span class="he">חֲנֻכָּה</span> With</button>
        <button class="chip ${!settings.nikud ? 'on' : ''}" data-v="0"><span class="he">חנוכה</span> Without</button>
      </div></div>
      <div class="set-group"><div class="set-label">Sound</div><div class="chips" data-k="sound">
        <button class="chip ${settings.sound ? 'on' : ''}" data-v="1">On</button>
        <button class="chip ${!settings.sound ? 'on' : ''}" data-v="0">Off</button>
      </div></div>
      <div class="set-group"><div class="set-label">Candles</div><div class="chips"><button class="chip" data-act="reset">Put out all candles (${done.size})</button></div></div>
      <div style="display:flex;justify-content:center"><button class="btn btn-terra" data-act="done">Done</button></div>
    </div>`)
    node.querySelectorAll('.chips[data-k]').forEach(g => g.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return
      settings[g.dataset.k] = b.dataset.v === '1'; store.set('settings', settings)
      g.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b))
    }))
    const reset = node.querySelector('[data-act=reset]')
    reset.addEventListener('click', () => {
      if (reset.dataset.armed) { done.clear(); saveDone(); reset.textContent = 'All candles are out'; return }
      reset.dataset.armed = '1'; reset.textContent = 'Tap again to put them out'
    })
    node.querySelector('[data-act=done]').addEventListener('click', () => { closeSheet(); home() })
    openSheet(node)
  }

  // ── Chapter: read line by line, then three questions ────────
  function chapter(id) {
    const c = CHAPTERS.find(x => x.id === id)
    let shown = 1
    let showEn = store.get('showEn', false)
    const node = h(`
      <section class="screen">
        <div class="topbar">
          <button class="icon-btn" data-act="home" aria-label="Home">${ICON.home}</button>
          <div class="where"><span class="caps">Chapter ${c.id} of 8</span><span class="he" lang="he">${heb(c.title)}</span></div>
          <span style="width:46px"></span>
        </div>
        <div class="media">
          <span class="year">${esc(c.year.split(' · ')[0])}</span>
          ${c.scene ? `<div class="tabs"><button class="on" data-tab="img">Picture</button><button data-tab="map">Map</button></div>` : ''}
          <div class="pane" data-pane="img"><img src="${img(c.img)}" alt=""><div class="cap">${esc(credit(c.img))}</div></div>
          ${c.scene ? '<div class="pane" data-pane="map" hidden><div class="map-box"></div></div>' : ''}
        </div>
        <div class="scroll ${showEn ? 'show-en' : ''}">
          <div class="body"></div>
        </div>
      </section>`)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    show(node)

    // picture / map tabs — the map animates the first time it is opened
    let mapped = false
    node.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      node.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b))
      node.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab })
      if (b.dataset.tab === 'map' && !mapped) { mapped = true; mountScene(node.querySelector('[data-pane=map] .map-box'), c.scene) }
    }))

    const scroll = node.querySelector('.scroll'), body = node.querySelector('.body')
    function renderReading() {
      const last = shown >= c.lines.length
      body.innerHTML = `
        <div class="lines">${c.lines.slice(0, shown).map(([he, en], i) => `<p class="line ${i < shown - 1 ? 'past' : ''}" lang="he">${marked(he)}<span class="en" lang="en">${esc(en)}</span></p>`).join('')}</div>
        <div class="read-ctrl">
          <button class="en-toggle">${showEn ? 'Hide English' : 'Show English (for grown-ups)'}</button>
          <span class="line-dots">${c.lines.map((_, i) => `<i class="${i < shown ? 'on' : ''}"></i>`).join('')}</span>
        </div>
        <div style="display:flex;justify-content:center;margin-top:14px">
          ${last ? `<button class="btn btn-terra" data-act="quiz"><span class="he">${heb('לַשְּׁאֵלוֹת')}</span> · Questions</button>` : `<button class="btn btn-gold" data-act="next"><span class="he">${heb('הַמְשֵׁךְ')}</span> · Next</button>`}
        </div>
        ${last ? `<details class="grownups"><summary>For grown-ups · the history</summary><p>${esc(c.grownups)}</p></details>` : ''}`
      body.querySelector('.en-toggle').addEventListener('click', () => {
        showEn = !showEn; store.set('showEn', showEn); scroll.classList.toggle('show-en', showEn); renderReading()
      })
      body.querySelector('[data-act=next]')?.addEventListener('click', () => { shown++; renderReading(); body.querySelector('.line:last-child')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) })
      body.querySelector('[data-act=quiz]')?.addEventListener('click', () => quiz(0))
    }

    const results = []
    function quiz(qi) {
      const q = c.quiz[qi]
      let firstTry = true
      const opts = q.tf ? [{ label: 'נָכוֹן', ok: q.answer === true }, { label: 'לֹא נָכוֹן', ok: q.answer === false }]
        : shuffle(q.choices.map((ch, i) => ({ label: ch, ok: i === q.answer })))
      body.innerHTML = `
        <div class="quiz">
          <div class="q-dots">${c.quiz.map((_, i) => `<i class="${i <= qi ? 'on' : ''}"></i>`).join('')}</div>
          <div class="q-head">
            ${q.tf ? `<div class="tf-label">True or false? · נָכוֹן אוֹ לֹא?</div>` : ''}
            <div class="he" lang="he">${marked(q.q)}</div>
            <div class="en">${esc(q.qen)}</div>
          </div>
          <div class="choices ${q.pic ? 'pics' : q.tf ? 'two' : ''}"></div>
        </div>`
      const box = body.querySelector('.choices')
      opts.forEach(o => {
        const b = q.pic ? h(`<button class="choice pic"><img src="${img(o.label)}" alt=""></button>`) : h(`<button class="choice" lang="he">${heb(o.label)}</button>`)
        b.addEventListener('click', async () => {
          if (!o.ok) { firstTry = false; sfx.no(); b.classList.add('nope'); return }
          sfx.yes(); b.classList.add('yes'); box.classList.add('locked'); results.push(firstTry)
          await sleep(900)
          qi + 1 < c.quiz.length ? quiz(qi + 1) : candleLit(c)
        })
        box.appendChild(b)
      })
      scroll.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    renderReading()
  }

  function candleLit(c) {
    const isNew = !done.has(c.id)
    done.add(c.id); saveDone()
    const all = done.size === 8
    const next = CHAPTERS.find(x => x.id === c.id + 1)
    const node = h(`
      <section class="screen lit-screen">
        <div class="caps">Chapter ${c.id} complete</div>
        ${hanukkiah([...done], { fresh: isNew ? c.id : -1 })}
        <div class="he-big" lang="he">${heb(all ? 'כָּל הַנֵּרוֹת דּוֹלְקִים!' : 'הִדְלַקְתָּ נֵר!')}</div>
        <div class="msg">${all ? 'You read the whole story. חַג שָׂמֵחַ — Happy Hanukkah!' : `You lit a candle — ${done.size} of 8.`}</div>
        <div class="btns">
          ${next ? `<button class="btn btn-gold" data-act="next">Chapter ${next.id} · <span class="he">${heb(next.title)}</span></button>` : `<button class="btn btn-gold" data-act="timeline">Play the Timeline</button>`}
          <button class="btn btn-ghost" data-act="home">Home</button>
        </div>
      </section>`)
    node.querySelector('[data-act=next]')?.addEventListener('click', () => chapter(next.id))
    node.querySelector('[data-act=timeline]')?.addEventListener('click', timeline)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    show(node)
    setTimeout(sfx.light, 300)
  }

  // ── Timeline: tap the events in the order they happened ─────
  function timeline() {
    const picked = shuffle(EVENTS.map((e, i) => ({ ...e, i }))).slice(0, 5).sort((a, b) => a.i - b.i)
    let nextIdx = 0, mistakes = 0
    const node = h(`
      <section class="screen">
        <div class="topbar">
          <button class="icon-btn" data-act="home" aria-label="Home">${ICON.home}</button>
          <div class="where"><span class="caps">Timeline</span><span class="he" lang="he">${heb('צִיר הַזְּמַן')}</span></div>
          <span style="width:46px"></span>
        </div>
        <div class="prompt-line"><div class="he" lang="he">${heb('מָה קָרָה קֹדֶם?')}</div><div class="en">Tap the events in the order they happened — earliest first.</div></div>
        <div class="tl-track">${picked.map((_, i) => `<div class="tl-slot empty" data-slot="${i}"><span class="pin">${i + 1}</span><span class="body">…</span></div>`).join('')}</div>
        <div class="tl-cards"></div>
      </section>`)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    const cards = node.querySelector('.tl-cards')
    shuffle(picked).forEach(ev => {
      const b = h(`<button class="tl-card"><img src="${img(ev.img)}" alt=""><span class="he" lang="he">${heb(ev.he)}</span></button>`)
      b.addEventListener('click', async () => {
        if (ev !== picked[nextIdx]) { mistakes++; sfx.no(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return }
        sfx.yes()
        const slot = node.querySelector(`[data-slot="${nextIdx}"]`)
        slot.classList.remove('empty'); slot.classList.add('filled')
        slot.querySelector('.body').outerHTML = `<span class="body"><img src="${img(ev.img)}" alt=""><span class="he" lang="he">${heb(ev.he)}</span><span class="yr">${ev.year}</span></span>`
        b.classList.add('gone')
        setTimeout(() => b.remove(), 350)
        nextIdx++
        if (nextIdx === picked.length) { await sleep(900); finish('Timeline complete', `${mistakes === 0 ? '<b>Perfect order!</b>' : `Done, with <b>${mistakes}</b> ${mistakes === 1 ? 'mix-up' : 'mix-ups'}`}`, timeline) }
      })
      cards.appendChild(b)
    })
    show(node)
  }

  // ── Words: picture ↔ word ───────────────────────────────────
  function words() {
    const rounds = shuffle(WORDS).slice(0, 8)
    const results = []
    let qi = 0
    const node = h(`
      <section class="screen">
        <div class="topbar">
          <button class="icon-btn" data-act="home" aria-label="Home">${ICON.home}</button>
          <div class="progress">${rounds.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div>
        </div>
        <div class="stage"></div>
      </section>`)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    const stage = node.querySelector('.stage')
    show(node)
    function ask() {
      const w = rounds[qi]
      let firstTry = true
      node.querySelectorAll('.progress i').forEach((d, i) => { d.className = i < results.length ? (results[i] ? 'ok' : 'meh') : i === qi ? 'now' : '' })
      const opts = shuffle([w, ...shuffle(WORDS.filter(x => x !== w && x.img !== w.img)).slice(0, 2)])
      const picMode = qi % 2 === 1
      stage.innerHTML = picMode
        ? `<div class="word-big" lang="he">${heb(w.he)}</div><div class="prompt-line" style="margin:6px 0 16px"><div class="en">Find the picture</div></div><div class="choices pics"></div>`
        : `<div class="word-stage"><img src="${img(w.img)}" alt=""></div><div class="prompt-line" style="margin:14px 0"><div class="en">What is in the picture?</div></div><div class="choices dark-choices"></div>`
      const box = stage.querySelector('.choices')
      opts.forEach(o => {
        const b = picMode ? h(`<button class="choice pic"><img src="${img(o.img)}" alt=""></button>`) : h(`<button class="choice" lang="he">${heb(o.he)}</button>`)
        b.addEventListener('click', async () => {
          if (o !== w) { firstTry = false; sfx.no(); b.classList.add('nope'); return }
          sfx.yes(); b.classList.add('yes'); box.classList.add('locked'); results.push(firstTry)
          await sleep(900)
          qi++
          if (qi < rounds.length) ask()
          else finish('Words complete', `<b>${results.filter(Boolean).length}</b> of ${rounds.length} right on the first try`, words)
        })
        box.appendChild(b)
      })
    }
    ask()
  }

  function finish(title, tally, again) {
    const node = h(`
      <section class="screen done-screen">
        <div class="caps">${esc(title)}</div>
        <div class="he-big" lang="he">${heb('כָּל הַכָּבוֹד!')}</div>
        <div class="tally">${tally}</div>
        <div class="meander" style="width:220px"></div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
          <button class="btn btn-gold" data-act="again">Play again</button>
          <button class="btn btn-ghost" data-act="home">Home</button>
        </div>
      </section>`)
    node.querySelector('[data-act=again]').addEventListener('click', again)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    show(node)
    sfx.light()
  }

  ;(document.fonts ? document.fonts.load('700 40px "Frank Ruhl Libre"', 'חֲנֻכָּה') : Promise.resolve()).finally(home)
})()
