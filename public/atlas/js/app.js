// The Little Atlas — a Hebrew reading voyage around the world.
// Game rules follow the original heb-reader: wrong answers can be retried,
// only the first try counts toward the score, a round has a fixed length.

(function () {
  const COUNTRIES = window.COUNTRIES
  const byId = new Map(COUNTRIES.map(c => [c.id, c]))
  const byIso = new Map(COUNTRIES.map(c => [c.iso, c]))
  const PLAYABLE = new Set(COUNTRIES.map(c => c.iso))
  const ROUND = 8
  const app = document.getElementById('app')

  // ── Persistence ─────────────────────────────────────────────
  const store = {
    get(k, d) { try { const v = localStorage.getItem('atlas.' + k); return v ? JSON.parse(v) : d } catch { return d } },
    set(k, v) { try { localStorage.setItem('atlas.' + k, JSON.stringify(v)) } catch {} },
  }
  const settings = Object.assign({ region: 'all', level: 1, nikud: true, sound: true, logs: true }, store.get('settings', {}))
  let logsRead = store.get('logsRead', 0)
  // the Captain's Log grows: one sentence at first, then two, then three
  const logStage = () => (logsRead < 3 ? 1 : logsRead < 8 ? 2 : 3)
  const LOG_EVERY = 3
  const stamps = new Set(store.get('stamps', []))
  const saveSettings = () => store.set('settings', settings)
  const saveStamps = () => store.set('stamps', [...stamps])

  // ── Helpers ─────────────────────────────────────────────────
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const flag = a2 => String.fromCodePoint(...[...a2].map(ch => 0x1f1a5 + ch.charCodeAt(0)))
  const heb = s => (settings.nikud ? s : s.replace(/[֑-ׇ]/g, '')).replace(/'/g, '׳')
  const plain = s => s.replace(/[֑-ׇ']/g, '')
  const sizeClass = s => { const n = plain(s).length; return n > 16 ? 'sm' : n > 10 ? 'md' : '' }
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
  const sleep = ms => new Promise(r => setTimeout(r, ms))

  const REGIONS = [
    { id: 'all', en: 'Whole world', he: 'כָּל הָעוֹלָם', icon: '🌍' },
    { id: 'eu', en: 'Europe', he: 'אֵירוֹפָּה', icon: '🏰' },
    { id: 'as', en: 'Asia & Pacific', he: 'אַסְיָה', icon: '🏯' },
    { id: 'af', en: 'Africa', he: 'אַפְרִיקָה', icon: '🦁' },
    { id: 'am', en: 'Americas', he: 'אָמֶרִיקָה', icon: '🦅' },
  ]
  const LEVELS = [
    { id: 1, en: 'Deckhand', stars: '⭐' },
    { id: 2, en: 'Navigator', stars: '⭐⭐' },
    { id: 3, en: 'Captain', stars: '⭐⭐⭐' },
  ]
  const GAMES = [
    { id: 'read', icon: '📜', he: 'קְרָא אֶת הַשֵּׁם', en: 'Read the Name', desc: 'Which name belongs to the glowing land?' },
    { id: 'flags', icon: '🚩', he: 'דְּגָלִים', en: 'Flags', desc: 'Read the name, find its flag' },
    { id: 'capital', icon: '🏛️', he: 'עִיר הַבִּירָה', en: 'Capitals', desc: 'Match the country to its capital city' },
    { id: 'where', icon: '🧭', he: 'אֵיפֹה זֶה?', en: 'Where Is It?', desc: 'Read the name, find it on the map' },
  ]

  // Ornaments
  const CORNER = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 22V8a6 6 0 0 1 6-6h14"/><path d="M6 22V10a4 4 0 0 1 4-4h12"/><circle cx="4" cy="4" r="2" fill="currentColor"/></svg>`
  const COMPASS = `<svg class="compass" viewBox="-50 -50 100 100"><circle r="40" fill="rgba(241,228,196,.55)" stroke="#6b5034" stroke-width="1.2"/><circle r="33" fill="none" stroke="#6b5034" stroke-width=".6" stroke-dasharray="2 2"/><g fill="#6b5034"><path d="M0-46 6-6 0 0-6-6Z"/><path d="M0 46 6 6 0 0-6 6Z" fill="#9a7f5c"/><path d="M46 0 6 6 0 0 6-6Z" fill="#9a7f5c"/><path d="M-46 0-6 6 0 0-6-6Z" fill="#9a7f5c"/></g><path d="M0-46 6-6 0 0Z" fill="#b5442c"/><text y="-30" text-anchor="middle" font-size="11" font-family="IM Fell English SC, serif" fill="#3a2816" dy="-18">N</text></svg>`
  const FLOURISH = `<svg class="flourish" viewBox="0 0 220 16" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 8h70c10 0 12-6 20-6s10 6 16 6 8-6 16-6 10 6 20 6h70"/><circle cx="110" cy="8" r="2.5" fill="currentColor"/></svg>`
  const framed = inner => `<div class="frame">${inner}${COMPASS}<span class="corner tl">${CORNER}</span><span class="corner tr">${CORNER}</span><span class="corner bl">${CORNER}</span><span class="corner br">${CORNER}</span></div>`

  // ── Sound: soft synthesized chimes, no voice ────────────────
  let actx = null
  function tone(freqs, { dur = 0.18, type = 'sine', gap = 0.09, vol = 0.12 } = {}) {
    if (!settings.sound) return
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)()
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain()
        const t = actx.currentTime + i * gap
        o.type = type; o.frequency.value = f
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(vol, t + 0.015)
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
        o.connect(g).connect(actx.destination)
        o.start(t); o.stop(t + dur + 0.05)
      })
    } catch {}
  }
  const sfx = {
    yes: () => tone([523.25, 659.25, 783.99], { dur: 0.35, type: 'triangle' }),
    no: () => tone([196, 174.6], { dur: 0.16, type: 'sine', gap: 0.1, vol: 0.08 }),
    stamp: () => tone([110], { dur: 0.12, type: 'square', vol: 0.05 }),
    fanfare: () => tone([523.25, 659.25, 783.99, 1046.5], { dur: 0.45, type: 'triangle', gap: 0.13 }),
  }

  // ── Screen management ───────────────────────────────────────
  let cleanup = null
  function show(node) {
    if (cleanup) { cleanup(); cleanup = null }
    closeSheet()
    app.innerHTML = ''
    app.appendChild(node)
    window.scrollTo(0, 0)
  }

  function openSheet(node, { onClose, dismissable = true } = {}) {
    closeSheet()
    const sheet = h('<div class="sheet" role="dialog"></div>')
    sheet.appendChild(node)
    if (dismissable) {
      const scrim = h('<div class="scrim"></div>')
      scrim.addEventListener('click', () => { closeSheet(); onClose && onClose() })
      document.body.append(scrim)
    }
    document.body.append(sheet)
    return sheet
  }
  function closeSheet() { document.querySelectorAll('.scrim, .sheet').forEach(n => n.remove()) }

  function makeMap(box, opts) {
    const m = new AtlasMap(box, { playable: PLAYABLE, ...opts })
    m.fitAll(false)
    return m
  }
  function regionView(map, region) {
    if (region === 'all') return map.fitAll()
    const isos = COUNTRIES.filter(c => c.r === region && !['russia', 'fiji'].includes(c.id)).map(c => c.iso)
    return map.zoomTo(map.viewFor(map.boundsOf(isos), { pad: 0.04 }))
  }

  // ── Home ────────────────────────────────────────────────────
  function home() {
    const region = REGIONS.find(r => r.id === settings.region)
    const level = LEVELS.find(l => l.id === settings.level)
    const node = h(`
      <section class="screen home">
        <div class="cartouche">
          <div class="kicker">A Hebrew reading voyage</div>
          <h1 lang="he">${heb('הָאַטְלָס הַקָּטָן')}</h1>
          <div class="sub">The Little Atlas</div>
          ${FLOURISH}
        </div>
        <div class="home-map">${framed('<div class="map-box"></div>')}</div>
        <div class="collected">🏅 <span><b>${stamps.size}</b> of ${COUNTRIES.length} lands stamped in your passport</span></div>
        <div class="games">
          ${GAMES.map(g => `
            <button class="game-card" data-game="${g.id}">
              <span class="gc-icon">${g.icon}</span>
              <span class="gc-he" lang="he">${heb(g.he)}</span>
              <span class="gc-en">${g.en}</span>
              <span class="gc-desc">${g.desc}</span>
            </button>`).join('')}
          <button class="game-card wide" data-game="atlas">
            <span class="gc-icon">🗺️</span>
            <span><span class="gc-he" lang="he">${heb('הָאַטְלָס שֶׁלִּי')}</span><br>
            <span class="gc-en">My Atlas</span> <span class="gc-desc">— explore the world and see your stamps</span></span>
          </button>
        </div>
        ${location.pathname.split('/').filter(Boolean).length ? '<a class="all-games" href="/">← All games</a>' : ''}
        <button class="settings-chip" data-act="settings">
          <span>${region.icon} ${region.en}</span> · <span>${level.stars} ${level.en}</span> · <span>${settings.nikud ? 'with nikud' : 'no nikud'}</span> · <span>⚙︎ change</span>
        </button>
      </section>`)

    show(node)
    const map = makeMap(node.querySelector('.map-box'))
    if (settings.region !== 'all') regionView(map, settings.region)
    map.setClasses({ stamped: [...stamps].map(id => byId.get(id)?.iso).filter(Boolean) })

    node.querySelectorAll('[data-game]').forEach(b => b.addEventListener('click', () => {
      const g = b.dataset.game
      g === 'atlas' ? atlas() : startGame(g)
    }))
    node.querySelector('[data-act=settings]').addEventListener('click', () => openSettings(home))
  }

  function openSettings(after) {
    const node = h(`<div>
      <h2>Ship's Log · <span lang="he">${heb('הַגְדָּרוֹת')}</span></h2>
      <div class="set-group"><div class="set-label">Where shall we sail?</div><div class="chips" data-k="region">
        ${REGIONS.map(r => `<button class="chip ${settings.region === r.id ? 'on' : ''}" data-v="${r.id}"><span>${r.icon}</span><span>${r.en}</span></button>`).join('')}
      </div></div>
      <div class="set-group"><div class="set-label">How many lands?</div><div class="chips" data-k="level">
        ${LEVELS.map(l => `<button class="chip ${settings.level === l.id ? 'on' : ''}" data-v="${l.id}"><span>${l.stars}</span><span>${l.en} <small>(${COUNTRIES.filter(c => c.lvl <= l.id).length} lands)</small></span></button>`).join('')}
      </div></div>
      <div class="set-group"><div class="set-label">Nikud (vowel marks)</div><div class="chips" data-k="nikud">
        <button class="chip ${settings.nikud ? 'on' : ''}" data-v="1"><span class="he">${'שָׁלוֹם'}</span> With nikud</button>
        <button class="chip ${!settings.nikud ? 'on' : ''}" data-v="0"><span class="he">שלום</span> Without</button>
      </div></div>
      <div class="set-group"><div class="set-label">Captain's Log stories (every ${LOG_EVERY} lands · ${logsRead} read so far)</div><div class="chips" data-k="logs">
        <button class="chip ${settings.logs ? 'on' : ''}" data-v="1">📖 On</button>
        <button class="chip ${!settings.logs ? 'on' : ''}" data-v="0">Off</button>
      </div></div>
      <div class="set-group"><div class="set-label">Little chimes</div><div class="chips" data-k="sound">
        <button class="chip ${settings.sound ? 'on' : ''}" data-v="1">🔔 On</button>
        <button class="chip ${!settings.sound ? 'on' : ''}" data-v="0">🔕 Off</button>
      </div></div>
      <div class="set-group"><div class="set-label">Passport</div><div class="chips">
        <button class="chip" data-act="reset">🧽 Clear all stamps (${stamps.size})</button>
      </div></div>
      <div class="done-row"><button class="btn btn-primary" data-act="done">Done</button></div>
    </div>`)
    node.querySelectorAll('.chips[data-k]').forEach(group => {
      group.addEventListener('click', e => {
        const b = e.target.closest('.chip'); if (!b) return
        const k = group.dataset.k, v = b.dataset.v
        settings[k] = k === 'region' ? v : k === 'level' ? Number(v) : v === '1'
        saveSettings()
        group.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b))
      })
    })
    const reset = node.querySelector('[data-act=reset]')
    reset.addEventListener('click', () => {
      if (reset.dataset.armed) { stamps.clear(); saveStamps(); reset.textContent = '✓ Passport cleared'; return }
      reset.dataset.armed = '1'; reset.textContent = 'Tap again to clear every stamp'
    })
    const done = () => { closeSheet(); after() }
    node.querySelector('[data-act=done]').addEventListener('click', done)
    openSheet(node, { onClose: after })
  }

  // ── Round building ──────────────────────────────────────────
  function poolFor(mode) {
    const ok = c => (settings.region === 'all' || c.r === settings.region) && (mode !== 'capital' || c.cap)
    let pool = COUNTRIES.filter(c => ok(c) && c.lvl <= settings.level)
    for (let lvl = settings.level + 1; pool.length < 10 && lvl <= 3; lvl++) pool = COUNTRIES.filter(c => ok(c) && c.lvl <= lvl)
    return pool
  }

  function buildRound(mode) {
    const pool = poolFor(mode)
    const fresh = shuffle(pool.filter(c => !stamps.has(c.id)))
    const known = shuffle(pool.filter(c => stamps.has(c.id)))
    // mostly new lands, with a few already-stamped ones for review
    const review = known.slice(0, Math.max(2, ROUND - fresh.length))
    const picked = [...fresh.slice(0, ROUND - Math.min(review.length, 3)), ...review].slice(0, ROUND)
    return { mode, pool, questions: shuffle(picked) }
  }

  function textChoices(target, pool, n, key) {
    const regionPool = COUNTRIES.filter(c => c.r === target.r && c.id !== target.id && c[key] && c[key] !== target[key])
    const near = shuffle(pool.filter(c => c.id !== target.id && c[key] && c.r === target.r))
    const others = shuffle(regionPool)
    const first = plain(target[key])[0]
    const out = []
    // include one look-alike (same first letter) so the child really reads the word
    const lookAlike = shuffle([...near, ...others]).find(c => plain(c[key])[0] === first)
    if (lookAlike) out.push(lookAlike)
    for (const c of [...near, ...others]) {
      if (out.length >= n - 1) break
      if (!out.includes(c)) out.push(c)
    }
    return shuffle([target, ...out.slice(0, n - 1)])
  }

  function mapCandidates(target, n) {
    const geo = window.atlasGeo()
    const tc = geo.byIso.get(target.iso).centroid
    const near = COUNTRIES.filter(c => c.id !== target.id && geo.byIso.has(c.iso))
      .map(c => { const p = geo.byIso.get(c.iso).centroid; return { c, d: Math.hypot(p[0] - tc[0], p[1] - tc[1]) } })
      .sort((a, b) => a.d - b.d).slice(0, n + 3)
    return shuffle([target, ...shuffle(near).slice(0, n - 1).map(x => x.c)])
  }

  // ── Game ────────────────────────────────────────────────────
  function startGame(mode) {
    const round = buildRound(mode)
    // a Captain's Log page after every few lands (not after the last one)
    const logSlots = settings.logs ? round.questions.map((_, i) => i + 1).filter(i => i % LOG_EVERY === 0 && i < round.questions.length) : []
    const logResults = []
    const results = [] // first-try result per question
    const earned = []
    let qi = 0

    const game = GAMES.find(g => g.id === mode)
    const node = h(`
      <section class="screen game mode-${mode}">
        <div class="topbar">
          <button class="icon-btn" data-act="home" aria-label="Home">⌂</button>
          <div class="voyage"><div class="route"></div>
            ${round.questions.map((_, i) => `<span class="isle" style="left:calc(6px + (100% - 12px) * ${(i + 1) / round.questions.length})"></span>`).join('')}
            ${logSlots.map(i => `<span class="log-isle" data-after="${i}" style="left:calc(6px + (100% - 12px) * ${(i + 0.5) / round.questions.length})">📖</span>`).join('')}
            <span class="ship">⛵</span>
          </div>
          <span class="qcount"></span>
        </div>
        <div class="game-map">${framed('<div class="map-box"></div>')}</div>
        <div class="prompt"></div>
        <div class="choices"></div>
        <div class="logpage" hidden></div>
      </section>`)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    const promptEl = node.querySelector('.prompt')
    const choicesEl = node.querySelector('.choices')
    const ship = node.querySelector('.ship')
    const isles = node.querySelectorAll('.isle')
    const qcount = node.querySelector('.qcount')
    const logEl = node.querySelector('.logpage')

    let onMapTap = null
    show(node)
    const map = makeMap(node.querySelector('.map-box'), { onTap: iso => onMapTap && onMapTap(iso) })

    function setProgress() {
      const total = round.questions.length
      ship.style.left = `calc(6px + (100% - 12px) * ${qi / total})`
      qcount.textContent = `${Math.min(qi + 1, total)}/${total}`
      results.forEach((r, i) => isles[i].classList.add(r ? 'ok' : 'meh'))
    }

    function ask() {
      const target = round.questions[qi]
      let firstTry = true
      setProgress()
      map.clearMarks()
      map.setClasses({ target: [], found: [], cand: [], 'cand-0': [], 'cand-1': [], 'cand-2': [], 'cand-3': [], 'ruled-out': [], faded: [] })
      onMapTap = null
      choicesEl.innerHTML = ''
      choicesEl.className = 'choices'

      const n = settings.level === 1 ? 3 : 4
      const focusTarget = () => {
        const view = map.viewFor(map.boundsOf([target.iso]), { pad: 0.6, minW: 150 })
        map.zoomTo(view).then(() => { if (map.isSmall(target.iso, view.w)) map.addRing(target.iso, { vbW: view.w }) })
        return view
      }

      const answered = (correct, el) => {
        if (!correct) {
          firstTry = false
          sfx.no()
          if (el) el.classList.add('nope')
          return
        }
        if (results.length === qi) results.push(firstTry)
        if (firstTry && !stamps.has(target.id)) { stamps.add(target.id); saveStamps(); earned.push(target.id) }
        sfx.yes()
        if (el) el.classList.add('yes')
        choicesEl.classList.add('locked')
        onMapTap = null
        reveal(target, firstTry && earned.includes(target.id))
      }

      if (mode === 'read') {
        promptEl.innerHTML = `<div class="big-flag">${flag(target.a2)}</div><div class="ask">Which name belongs to the glowing land?</div>`
        map.setClasses({ target: [target.iso] })
        focusTarget()
        const opts = textChoices(target, round.pool, n, 'he')
        renderTextChoices(opts.map(c => ({ c, label: c.he })), target, answered, n)
      }

      if (mode === 'capital') {
        promptEl.innerHTML = `<div class="word-row"><span class="big-flag">${flag(target.a2)}</span><span class="word ${sizeClass(target.he) ? 'sm' : ''}" lang="he">${heb(target.he)}</span></div><div class="ask">What is its capital city?</div>`
        map.setClasses({ target: [target.iso] })
        focusTarget()
        const opts = textChoices(target, round.pool, n, 'cap')
        renderTextChoices(opts.map(c => ({ c, label: c.cap })), target, answered, n)
      }

      if (mode === 'flags') {
        promptEl.innerHTML = `<div class="word ${sizeClass(target.he) ? 'sm' : ''}" lang="he">${heb(target.he)}</div><div class="ask">Find this country's flag</div>`
        regionView(map, target.r === 'as' && ['australia', 'new-zealand', 'fiji'].includes(target.id) ? 'all' : target.r)
        const opts = textChoices(target, round.pool, n, 'he')
        choicesEl.classList.add(n === 3 ? 'n3f' : 'n4')
        opts.forEach(c => {
          const b = h(`<button class="choice flag" aria-label="${c.en} flag">${flag(c.a2)}</button>`)
          b.addEventListener('click', () => answered(c.id === target.id, b))
          choicesEl.appendChild(b)
        })
        if (n === 3) choicesEl.style.gridTemplateColumns = '1fr 1fr 1fr'
        else choicesEl.style.gridTemplateColumns = ''
      }

      if (mode === 'where') {
        choicesEl.style.gridTemplateColumns = ''
        promptEl.innerHTML = `<div class="word ${sizeClass(target.he) ? 'sm' : ''}" lang="he">${heb(target.he)}</div><div class="where-hint"><span class="tap">👆</span> Tap this land on the map</div>`
        const cands = mapCandidates(target, n)
        const cls = { cand: cands.map(c => c.iso) }
        cands.forEach((c, i) => { cls['cand-' + i] = [c.iso] })
        map.setClasses(cls)
        const view = map.viewFor(map.boundsOf(cands.map(c => c.iso)), { pad: 0.2, minW: 140 })
        map.zoomTo(view).then(() => {
          cands.forEach((c, i) => { if (map.isSmall(c.iso, view.w)) map.addRing(c.iso, { cls: 'c-' + i, vbW: view.w }) })
        })
        const out = new Set()
        onMapTap = iso => {
          const c = cands.find(x => x.iso === iso)
          if (!c || out.has(iso)) return
          if (c.id === target.id) {
            map.setClasses({ found: [iso] })
            map.marks.querySelectorAll(`.ring[data-iso="${iso}"]`).forEach(r => r.classList.add('ok'))
            answered(true)
          } else {
            out.add(iso)
            const p = map.paths.get(iso)
            const i = cands.indexOf(c)
            p.classList.remove('cand', 'cand-' + i); p.classList.add('ruled-out')
            map.marks.querySelectorAll(`.ring[data-iso="${iso}"]`).forEach(r => r.classList.add('out'))
            answered(false)
          }
        }
      }
    }

    function renderTextChoices(items, target, answered, n) {
      choicesEl.style.gridTemplateColumns = ''
      const long = items.some(i => plain(i.label).length > 12)
      if (n === 3 || long) choicesEl.classList.add('n3')
      items.forEach(({ c, label }) => {
        const b = h(`<button class="choice ${sizeClass(label)}" lang="he">${heb(label)}</button>`)
        b.addEventListener('click', () => answered(c.id === target.id, b))
        choicesEl.appendChild(b)
      })
    }

    async function reveal(c, newStamp) {
      await sleep(550)
      // show the land on the map with its name and capital
      map.setClasses({ target: [], 'ruled-out': [], cand: [], 'cand-0': [], 'cand-1': [], 'cand-2': [], 'cand-3': [], found: [c.iso] })
      map.clearMarks()
      const view = map.viewFor(map.boundsOf([c.iso]), { pad: 0.7, minW: 160 })
      map.zoomTo(view, true, 900).then(() => {
        if (map.isSmall(c.iso, view.w)) map.addRing(c.iso, { cls: 'ok', vbW: view.w })
        if (c.cap) map.addCapital(c.ll, heb(c.cap), { vbW: view.w })
        else map.addLabel(c.iso, heb(c.he), { vbW: view.w, dy: -30 })
      })

      const last = qi === round.questions.length - 1
      const card = h(`
        <div class="reveal">
          ${newStamp ? `<div class="stamp"><div><span class="s-flag">${flag(c.a2)}</span>New<br>stamp!</div></div>` : ''}
          <div class="yay">${results[qi] ? 'Well read!' : 'You found it!'} · <span lang="he">${heb(results[qi] ? 'כָּל הַכָּבוֹד!' : 'יָפֶה!')}</span></div>
          <div class="r-head"><span class="r-flag">${flag(c.a2)}</span><span class="r-names"><span class="r-he" lang="he">${heb(c.he)}</span><span class="r-en">${c.en}</span></span></div>
          ${c.cap ? `<div class="r-cap"><span class="r-cap-k">Capital ★</span> <span class="he" lang="he">${heb(c.cap)}</span> <span class="r-cap-en">${c.capEn}</span></div>` : ''}
          <p class="r-fact">${c.fact}</p>
          <button class="btn btn-primary" data-act="next">${last ? 'Finish the voyage ⚓' : 'Sail on ⛵'}</button>
        </div>`)
      const next = () => {
        closeSheet()
        qi++
        if (qi >= round.questions.length) { setProgress(); setTimeout(() => score(mode, results, earned, logResults), 450) }
        else if (logSlots.includes(qi)) captainsLog(round.questions[qi - 1])
        else ask()
      }
      card.querySelector('[data-act=next]').addEventListener('click', next)
      await sleep(350)
      if (newStamp) setTimeout(sfx.stamp, 300)
      openSheet(card, { dismissable: false })
    }

    // ── Captain's Log: read a short story about the land just found ──
    function captainsLog(c) {
      const n = settings.level === 1 ? 3 : 4
      const log = window.buildLog(c, logStage(), n, COUNTRIES)
      let firstTry = true
      node.classList.add('log-mode')
      logEl.hidden = false
      const tok = t => `<span class="w${t.key ? ' key' : ''}${t.pic ? ' has-pic' : ''}"><span class="pic" aria-hidden="true">${t.pic || ''}</span><span class="t">${heb(t.t)}</span></span>`
      logEl.innerHTML = `
        <div class="log-card">
          <div class="log-head"><span class="log-icon">📖</span><span><span class="he" lang="he">${heb('יוֹמַן הַמַּסָּע')}</span><span class="log-day">Captain's Log · Day ${logsRead + 1}</span></span></div>
          <div class="log-text" lang="he">${log.lines.map(l => `<p class="log-line">${l.toks.map(tok).join(' ')}<span class="log-en" lang="en">${l.en}</span></p>`).join('')}</div>
          <div class="log-q"><span class="he" lang="he">${heb(log.question.he)}</span><span class="log-qen">${log.question.en}</span></div>
          <div class="log-choices choices k-${log.kind}"></div>
          <div class="log-after" hidden><button class="btn btn-primary" data-act="log-next">Sail on ⛵</button></div>
        </div>`
      const box = logEl.querySelector('.log-choices')
      if (log.choices.length === 3 && log.kind !== 'capital') box.style.gridTemplateColumns = '1fr 1fr 1fr'
      if (log.kind === 'capital' && n === 3) box.classList.add('n3')
      log.choices.forEach(ch => {
        let b
        if (ch.flag) b = h(`<button class="choice flag" aria-label="${ch.label} flag">${flag(ch.flag)}</button>`)
        else if (ch.he) b = h(`<button class="choice ${sizeClass(ch.he)}" lang="he">${heb(ch.he)}</button>`)
        else b = h(`<button class="choice pic ${log.kind === 'count' ? 'count' : ''}" aria-label="${ch.label || ''}">${ch.pic}</button>`)
        b.addEventListener('click', () => {
          if (!ch.correct) { firstTry = false; sfx.no(); b.classList.add('nope'); return }
          sfx.yes()
          b.classList.add('yes')
          box.classList.add('locked')
          logResults.push(firstTry)
          logsRead++; store.set('logsRead', logsRead)
          node.querySelector(`.log-isle[data-after="${qi}"]`)?.classList.add(firstTry ? 'ok' : 'meh')
          logEl.querySelector('.log-card').classList.add('solved')
          const after = logEl.querySelector('.log-after')
          after.hidden = false
          setTimeout(() => after.scrollIntoView({ behavior: 'smooth', block: 'end' }), 350)
        })
        box.appendChild(b)
      })
      logEl.querySelector('[data-act=log-next]').addEventListener('click', () => {
        node.classList.remove('log-mode')
        logEl.hidden = true
        ask()
      })
      window.scrollTo(0, 0)
    }

    ask()
  }

  // ── Score ───────────────────────────────────────────────────
  function score(mode, results, earned, logResults = []) {
    const correct = results.filter(Boolean).length
    const total = results.length
    const ratio = total ? correct / total : 0
    const starsN = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1
    const titles = ['', 'יָפֶה מְאֹד!', 'מְצֻיָּן!', 'כָּל הַכָּבוֹד!']
    const node = h(`
      <section class="screen score">
        <div class="he-title" lang="he">${heb(titles[starsN])}</div>
        <h2>Voyage complete</h2>
        <div class="stars">${[1, 2, 3].map((i) => `<span class="${i <= starsN ? '' : 'off'}" style="animation-delay:${i * 0.18}s">⭐</span>`).join('')}</div>
        <div class="tally">${correct} of ${total} read right on the first try</div>
        ${logResults.length ? `<div class="tally">📖 Captain's log: ${logResults.filter(Boolean).length} of ${logResults.length} stories understood first time</div>` : ''}
        ${earned.length ? `<div class="rule">new stamps in your passport</div>
        <div class="stamp-row">${earned.map((id, i) => { const c = byId.get(id); return `<div class="mini-stamp" style="--rot:${(i % 2 ? 7 : -9)}deg;animation-delay:${0.5 + i * 0.12}s"><span class="s-flag">${flag(c.a2)}</span><span class="he" lang="he">${heb(c.he)}</span></div>` }).join('')}</div>` : `<div class="tally">Every land here was already in your passport — great review!</div>`}
        <div class="btns">
          <button class="btn btn-primary" data-act="again">Sail again ⛵</button>
          <button class="btn btn-ghost" data-act="atlas">🗺️ My Atlas</button>
          <button class="btn btn-ghost" data-act="home">⌂ Harbour</button>
        </div>
      </section>`)
    node.querySelector('[data-act=again]').addEventListener('click', () => startGame(mode))
    node.querySelector('[data-act=atlas]').addEventListener('click', atlas)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    show(node)
    sfx.fanfare()
  }

  // ── Atlas (free exploration) ────────────────────────────────
  function atlas() {
    let region = settings.region
    const node = h(`
      <section class="screen atlas">
        <div class="atlas-head">
          <button class="icon-btn" data-act="home" aria-label="Home">⌂</button>
          <div class="title"><span class="he" lang="he">${heb('הָאַטְלָס שֶׁלִּי')}</span><span class="en">My Atlas · tap any land</span></div>
          <div class="count"><b>${stamps.size}</b> / ${COUNTRIES.length}<br>stamps</div>
        </div>
        <div class="region-tabs chips">${REGIONS.map(r => `<button class="chip ${r.id === region ? 'on' : ''}" data-r="${r.id}">${r.icon} <span class="he" lang="he">${heb(r.he)}</span></button>`).join('')}</div>
        <div class="atlas-map-wrap">${framed('<div class="map-box"><div class="map-tools"><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button></div></div>')}</div>
        <div class="rule">read the names</div>
        <div class="name-grid"></div>
        <div class="footer-note">Golden lands are stamped in your passport. Play the games to collect them all!</div>
      </section>`)
    show(node)
    const box = node.querySelector('.map-box')
    const map = makeMap(box, { interactive: true, onTap: iso => { const c = byIso.get(iso); if (c) info(c) } })
    const focusOn = c => {
      closeSheet()
      map.clearMarks()
      map.setClasses({ selected: [c.iso] })
      const view = map.viewFor(map.boundsOf([c.iso]), { pad: 0.8, minW: 180 })
      map.zoomTo(view).then(() => info(c))
    }
    map.svg.classList.add('explore')
    map.setClasses({ stamped: [...stamps].map(id => byId.get(id)?.iso).filter(Boolean) })
    node.querySelector('[data-z=in]').addEventListener('click', () => map.zoomBy(0.65))
    node.querySelector('[data-z=out]').addEventListener('click', () => map.zoomBy(1.5))
    node.querySelector('[data-act=home]').addEventListener('click', home)

    const grid = node.querySelector('.name-grid')
    const drawNames = () => {
      const list = COUNTRIES.filter(c => region === 'all' || c.r === region)
        .sort((a, b) => plain(a.he).localeCompare(plain(b.he), 'he'))
      grid.innerHTML = list.map(c => `<button class="name-chip ${stamps.has(c.id) ? 'got' : ''}" data-id="${c.id}" lang="he">${heb(c.he)}<span class="f">${stamps.has(c.id) ? flag(c.a2) : ''}</span></button>`).join('')
    }
    grid.addEventListener('click', e => {
      const b = e.target.closest('[data-id]'); if (!b) return
      const c = byId.get(b.dataset.id)
      map.clearMarks()
      map.setClasses({ selected: [c.iso] })
      focusOn(c)
      box.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
    node.querySelector('.region-tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return
      region = b.dataset.r
      node.querySelectorAll('.region-tabs .chip').forEach(x => x.classList.toggle('on', x === b))
      map.clearMarks(); map.setClasses({ selected: [] })
      regionView(map, region)
      drawNames()
    })
    drawNames()
    if (region !== 'all') regionView(map, region)

    function info(c) {
      map.clearMarks()
      map.setClasses({ selected: [c.iso] })
      const v = map.vb
      if (map.isSmall(c.iso, v.w)) map.addRing(c.iso, { vbW: v.w })
      if (c.cap) map.addCapital(c.ll, heb(c.cap), { vbW: v.w })
      const got = stamps.has(c.id)
      const card = h(`
        <div class="reveal">
          ${got ? `<div class="stamp" style="animation:none"><div><span class="s-flag">${flag(c.a2)}</span>Stamped</div></div>` : ''}
          <div class="r-head"><span class="r-flag">${flag(c.a2)}</span><span class="r-names"><span class="r-he" lang="he">${heb(c.he)}</span><span class="r-en">${c.en}</span></span></div>
          ${c.cap ? `<div class="r-cap"><span class="r-cap-k">Capital ★</span> <span class="he" lang="he">${heb(c.cap)}</span> <span class="r-cap-en">${c.capEn}</span></div>` : ''}
          <p class="r-fact">${c.fact}</p>
          ${got ? '' : '<p class="footer-note" style="margin:0 0 10px">Read this land right in a game to earn its stamp.</p>'}
          <button class="btn btn-ghost" data-act="close">Close</button>
        </div>`)
      card.querySelector('[data-act=close]').addEventListener('click', () => { closeSheet(); map.setClasses({ selected: [] }) })
      openSheet(card, { onClose: () => map.setClasses({ selected: [] }) })
    }
  }

  // Open fonts before first paint of Hebrew so nikud don't jump
  ;(document.fonts ? document.fonts.load('700 40px "Frank Ruhl Libre"', 'שָׁלוֹם') : Promise.resolve()).finally(home)
})()
