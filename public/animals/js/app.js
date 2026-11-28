// The Book of Animals — a Hebrew reading field guide.
// Same rules as the Little Atlas: wrong answers can be retried, only the
// first try counts, a round is 8 animals with a Field Journal page every 3.

(function () {
  const { ANIMALS, HABITATS, FOODS, ACTS, ISO_NUM } = window
  const CREDITS = window.CREDITS || {}
  const byId = new Map(ANIMALS.map(a => [a.id, a]))
  const ROUND = 8
  const JOURNAL_EVERY = 3
  const app = document.getElementById('app')

  // ── Persistence ─────────────────────────────────────────────
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fg.' + k); return v ? JSON.parse(v) : d } catch { return d } },
    set(k, v) { try { localStorage.setItem('fg.' + k, JSON.stringify(v)) } catch {} },
  }
  const settings = Object.assign({ level: 1, nikud: true, sound: true, journal: true }, store.get('settings', {}))
  const collected = new Set(store.get('collected', []))
  let journalsRead = store.get('journalsRead', 0)
  const journalStage = () => (journalsRead < 3 ? 1 : journalsRead < 8 ? 2 : 3)
  const saveSettings = () => store.set('settings', settings)
  const saveCollected = () => store.set('collected', [...collected])

  // ── Helpers ─────────────────────────────────────────────────
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const heb = s => (settings.nikud ? s : s.replace(/[֑-ׇ]/g, '')).replace(/'/g, '׳')
  const plain = s => s.replace(/[֑-ׇ']/g, '')
  const sizeClass = s => { const n = plain(s).length; return n > 14 ? 'sm' : n > 9 ? 'md' : '' }
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const imgA = id => `img/animals/${id}.jpg`
  const imgH = id => `img/habitats/${id}.jpg`
  const pos = a => (a.pos ? `style="object-position:${a.pos}"` : '')
  const creditOf = key => { const c = CREDITS[key]; return c ? `Photo: ${c.artist} · ${c.license}` : '' }
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))

  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 5h7v15H4zM13 5h7v15h-7z"/></svg>',
    ornament: '<svg class="ornament" viewBox="0 0 120 12" fill="none" stroke="currentColor" stroke-width="1"><path d="M0 6h48M72 6h48"/><path d="M54 6l6-5 6 5-6 5z" fill="currentColor"/></svg>',
  }

  const LEVELS = [
    { id: 1, en: 'First steps', n: ANIMALS.filter(a => a.lvl <= 1).length },
    { id: 2, en: 'Explorer', n: ANIMALS.filter(a => a.lvl <= 2).length },
    { id: 3, en: 'Naturalist', n: ANIMALS.length },
  ]
  const GAMES = [
    { id: 'who', img: 'lion', he: 'מִי בַּתְּמוּנָה?', en: 'Who is this?', desc: 'Read the names, find the animal' },
    { id: 'find', img: 'macaw', he: 'קְרָא וּמְצָא', en: 'Read & Find', desc: 'Read the word, pick the photograph' },
    { id: 'home', img: 'flamingo', he: 'אֵיפֹה הוּא גָּר?', en: 'Habitats', desc: 'Read the animal, find its home' },
  ]
  const HERO = ['snow-leopard', 'tiger', 'elephant', 'cheetah', 'whale', 'lion', 'zebra', 'flamingo', 'leopard', 'polar-bear']

  // ── Sound: quiet wooden tones ───────────────────────────────
  let actx = null
  function tone(freqs, { dur = 0.4, gap = 0.08, vol = 0.09, type = 'sine' } = {}) {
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
    yes: () => tone([587.33, 880], { dur: 0.6, gap: 0.09 }),
    no: () => tone([220], { dur: 0.25, vol: 0.06, type: 'triangle' }),
    done: () => tone([440, 554.37, 659.25, 880], { dur: 0.8, gap: 0.14 }),
  }

  // ── Screens & sheets ────────────────────────────────────────
  function show(node) { closeSheet(); app.innerHTML = ''; app.appendChild(node); window.scrollTo(0, 0) }
  function openSheet(node, { onClose, dismissable = true } = {}) {
    closeSheet()
    const sheet = h('<div class="sheet" role="dialog"></div>')
    sheet.appendChild(node)
    if (dismissable) {
      const scrim = h('<div class="scrim"></div>')
      scrim.addEventListener('click', () => { closeSheet(); onClose && onClose() })
      document.body.append(scrim)
    } else document.body.append(h('<div class="scrim"></div>'))
    document.body.append(sheet)
    return sheet
  }
  function closeSheet() { document.querySelectorAll('.scrim, .sheet').forEach(n => n.remove()) }

  // ── Home ────────────────────────────────────────────────────
  function home() {
    const heroId = HERO[Math.floor(Math.random() * HERO.length)]
    const hero = byId.get(heroId)
    const level = LEVELS.find(l => l.id === settings.level)
    const mosaic = shuffle(ANIMALS).slice(0, 6)
    const node = h(`
      <section class="screen home">
        <div class="hero">
          <img src="${imgA(heroId)}" alt="${esc(hero.en)}" ${pos(hero)}>
          <div class="hero-caption">${esc(hero.en)}</div>
          <div class="hero-text">
            <div class="kicker">A Hebrew Field Guide</div>
            <h1 lang="he">${heb('סֵפֶר הַחַיּוֹת')}</h1>
            <div class="sub">The Book of Animals</div>
          </div>
        </div>
        <div class="collected"><b>${collected.size}</b> of ${ANIMALS.length} animals in your collection
          <div class="progress-bar"><span style="width:${(collected.size / ANIMALS.length) * 100}%"></span></div></div>
        <div class="games">
          ${GAMES.map(g => `
            <button class="game-card" data-game="${g.id}">
              <img src="${imgA(g.img)}" alt="" ${pos(byId.get(g.img))}>
              <span class="gc-body">
                <span class="gc-he" lang="he">${heb(g.he)}</span>
                <span class="gc-en">${g.en}</span>
                <span class="gc-desc">${g.desc}</span>
              </span>
            </button>`).join('')}
        </div>
        <button class="wide-card" data-game="collection">
          <span class="mosaic">${mosaic.map(a => `<img src="${imgA(a.id)}" alt="" class="${collected.has(a.id) ? '' : 'locked'}" ${pos(a)}>`).join('')}</span>
          <span><span class="wc-he" lang="he">${heb('הָאוֹסֶף שֶׁלִּי')}</span><br><span class="wc-en">My Collection — every animal you have read</span></span>
          <span class="chev">›</span>
        </button>
        ${location.pathname.split('/').filter(Boolean).length ? '<a class="all-games" href="/">← All games</a>' : ''}
        <button class="settings-chip" data-act="settings">
          <span>${level.en} · ${level.n} animals</span> · <span>${settings.nikud ? 'with nikud' : 'without nikud'}</span> · <span>Settings</span>
        </button>
      </section>`)
    node.querySelectorAll('[data-game]').forEach(b => b.addEventListener('click', () => {
      b.dataset.game === 'collection' ? collection() : startGame(b.dataset.game)
    }))
    node.querySelector('[data-act=settings]').addEventListener('click', () => openSettings(home))
    show(node)
  }

  function openSettings(after) {
    const node = h(`<div class="sheet-pad">
      <h2>Settings · <span lang="he">${heb('הַגְדָּרוֹת')}</span></h2>
      <div class="set-group"><div class="set-label">How many animals</div><div class="chips" data-k="level">
        ${LEVELS.map(l => `<button class="chip ${settings.level === l.id ? 'on' : ''}" data-v="${l.id}">${l.en} <small>(${l.n})</small></button>`).join('')}
      </div></div>
      <div class="set-group"><div class="set-label">Nikud</div><div class="chips" data-k="nikud">
        <button class="chip ${settings.nikud ? 'on' : ''}" data-v="1"><span class="he">אַרְיֵה</span> With nikud</button>
        <button class="chip ${!settings.nikud ? 'on' : ''}" data-v="0"><span class="he">אריה</span> Without</button>
      </div></div>
      <div class="set-group"><div class="set-label">Field Journal · every ${JOURNAL_EVERY} animals · ${journalsRead} pages read</div><div class="chips" data-k="journal">
        <button class="chip ${settings.journal ? 'on' : ''}" data-v="1">On</button>
        <button class="chip ${!settings.journal ? 'on' : ''}" data-v="0">Off</button>
      </div></div>
      <div class="set-group"><div class="set-label">Sound</div><div class="chips" data-k="sound">
        <button class="chip ${settings.sound ? 'on' : ''}" data-v="1">Soft tones</button>
        <button class="chip ${!settings.sound ? 'on' : ''}" data-v="0">Silent</button>
      </div></div>
      <div class="set-group"><div class="set-label">Collection</div><div class="chips">
        <button class="chip" data-act="reset">Clear the collection (${collected.size})</button>
      </div></div>
      <div class="done-row"><button class="btn btn-gold" data-act="done">Done</button></div>
    </div>`)
    node.querySelectorAll('.chips[data-k]').forEach(group => group.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return
      const k = group.dataset.k, v = b.dataset.v
      settings[k] = k === 'level' ? Number(v) : v === '1'
      saveSettings()
      group.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b))
    }))
    const reset = node.querySelector('[data-act=reset]')
    reset.addEventListener('click', () => {
      if (reset.dataset.armed) { collected.clear(); saveCollected(); journalsRead = 0; store.set('journalsRead', 0); reset.textContent = 'Collection cleared'; return }
      reset.dataset.armed = '1'; reset.textContent = 'Tap again to clear everything'
    })
    node.querySelector('[data-act=done]').addEventListener('click', () => { closeSheet(); after() })
    openSheet(node, { onClose: after })
  }

  // ── Rounds ──────────────────────────────────────────────────
  function poolFor() { return ANIMALS.filter(a => a.lvl <= settings.level) }
  function buildRound() {
    const pool = poolFor()
    const fresh = shuffle(pool.filter(a => !collected.has(a.id)))
    const known = shuffle(pool.filter(a => collected.has(a.id)))
    const review = known.slice(0, Math.max(2, ROUND - fresh.length))
    const picked = [...fresh.slice(0, ROUND - Math.min(review.length, 3)), ...review].slice(0, ROUND)
    return { pool, questions: shuffle(picked) }
  }
  // distractors, including one that starts with the same letter so the word must be read
  function nameChoices(target, pool, n) {
    const others = shuffle(ANIMALS.filter(a => a.id !== target.id && pool.includes(a)).concat(shuffle(ANIMALS.filter(a => !pool.includes(a)))))
    const first = plain(target.he)[0]
    const out = []
    const look = others.find(a => plain(a.he)[0] === first)
    if (look) out.push(look)
    for (const a of others) { if (out.length >= n - 1) break; if (!out.includes(a)) out.push(a) }
    return shuffle([target, ...out])
  }

  function startGame(mode) {
    const round = buildRound()
    const slots = settings.journal ? round.questions.map((_, i) => i + 1).filter(i => i % JOURNAL_EVERY === 0 && i < round.questions.length) : []
    const results = [], journalResults = [], earned = []
    let qi = 0

    const trail = []
    round.questions.forEach((_, i) => {
      trail.push(`<span class="dot" data-q="${i}"></span>`)
      if (slots.includes(i + 1)) trail.push(`<span class="dot journal" data-j="${i + 1}">${ICON.book}</span>`)
    })
    const node = h(`
      <section class="screen game mode-${mode}">
        <div class="topbar">
          <button class="icon-btn" data-act="home" aria-label="Home">${ICON.home}</button>
          <div class="trail">${trail.join('')}</div>
          <span class="qcount"></span>
        </div>
        <div class="stage"></div>
        <div class="prompt"></div>
        <div class="answers"></div>
        <div class="journal-wrap" hidden></div>
      </section>`)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    const stage = node.querySelector('.stage'), promptEl = node.querySelector('.prompt'), answers = node.querySelector('.answers')
    const jWrap = node.querySelector('.journal-wrap')
    show(node)

    const setProgress = () => {
      node.querySelectorAll('.dot[data-q]').forEach(d => {
        const i = +d.dataset.q
        d.classList.toggle('now', i === qi)
        if (i < results.length) d.classList.add(results[i] ? 'ok' : 'meh')
      })
      node.querySelector('.qcount').textContent = `${Math.min(qi + 1, round.questions.length)}/${round.questions.length}`
    }

    function ask() {
      const a = round.questions[qi]
      const n = settings.level === 1 ? 3 : 4
      let firstTry = true
      setProgress()
      stage.innerHTML = ''; promptEl.innerHTML = ''; answers.innerHTML = ''
      promptEl.className = 'prompt'

      const answered = (correct, el, box) => {
        if (!correct) { firstTry = false; sfx.no(); el.classList.add('nope'); return }
        if (results.length === qi) results.push(firstTry)
        const isNew = firstTry && !collected.has(a.id)
        if (isNew) { collected.add(a.id); saveCollected(); earned.push(a.id) }
        sfx.yes(); el.classList.add('yes'); box.classList.add('locked')
        setTimeout(() => reveal(a, isNew), 750)
      }

      if (mode === 'who') {
        stage.innerHTML = `<div class="photo vignette stage-photo"><img src="${imgA(a.id)}" alt="" ${pos(a)}></div>`
        promptEl.innerHTML = `<div class="ask">Who is in the photograph?</div>`
        const box = h(`<div class="choices ${n === 3 ? 'n3' : ''}"></div>`)
        const opts = nameChoices(a, round.pool, n)
        if (opts.some(o => plain(o.he).length > 10)) box.classList.add('n3')
        opts.forEach(o => {
          const b = h(`<button class="choice ${sizeClass(o.he)}" lang="he">${heb(o.he)}</button>`)
          b.addEventListener('click', () => answered(o.id === a.id, b, box))
          box.appendChild(b)
        })
        answers.appendChild(box)
      }

      if (mode === 'find') {
        promptEl.classList.add('big')
        promptEl.innerHTML = `<div class="word ${sizeClass(a.he) ? 'sm' : ''}" lang="he">${heb(a.he)}</div>${ICON.ornament}<div class="ask">Find this animal</div>`
        const box = h(`<div class="tiles"></div>`)
        nameChoices(a, round.pool, 4).forEach(o => {
          const t = h(`<button class="tile" aria-label="${esc(o.en)}"><img src="${imgA(o.id)}" alt="" ${pos(o)}></button>`)
          t.addEventListener('click', () => answered(o.id === a.id, t, box))
          box.appendChild(t)
        })
        answers.appendChild(box)
      }

      if (mode === 'home') {
        promptEl.classList.add('big')
        promptEl.innerHTML = `<div class="word ${sizeClass(a.he) ? 'sm' : ''}" lang="he">${heb(a.he)}</div>${ICON.ornament}<div class="ask">Where does it live?</div>`
        const box = h(`<div class="tiles ${n === 3 ? 'n3' : ''}"></div>`)
        const keys = shuffle([a.hab, ...shuffle(Object.keys(HABITATS).filter(k => k !== a.hab)).slice(0, n - 1)])
        keys.forEach(k => {
          const t = h(`<button class="tile"><img src="${imgH(k)}" alt=""><span class="lbl">${heb(HABITATS[k].he)}</span></button>`)
          t.addEventListener('click', () => answered(k === a.hab, t, box))
          box.appendChild(t)
        })
        answers.appendChild(box)
      }
    }

    function reveal(a, isNew) {
      const last = qi === round.questions.length - 1
      const card = specimenCard(a, { badge: isNew ? 'New in your collection' : results[qi] ? 'Well read' : 'Found it', isNew })
      const btn = h(`<div class="sp-actions"><button class="btn btn-gold">${last ? 'Finish' : 'Next animal'} →</button></div>`)
      btn.querySelector('button').addEventListener('click', () => {
        closeSheet(); qi++
        if (qi >= round.questions.length) { setProgress(); score(mode, results, earned, journalResults) }
        else if (slots.includes(qi)) journal(round.questions[qi - 1])
        else ask()
      })
      card.appendChild(btn)
      openSheet(card, { dismissable: false })
      mountRangeMap(card, a)
    }

    // ── Field Journal page ──
    function journal(a) {
      const n = settings.level === 1 ? 3 : 4
      const J = window.buildJournal(a, journalStage(), n)
      let firstTry = true
      node.classList.add('journal-mode'); jWrap.hidden = false
      const tok = t => `<span class="w${t.key ? ' key' : ''}"><span class="pic">${t.pic ? `<img src="${t.pic}" alt="">` : ''}</span><span class="t">${heb(t.t)}</span></span>`
      jWrap.innerHTML = `
        <div class="journal">
          <div class="j-head"><span class="he" lang="he">${heb('יוֹמַן שָׂדֶה')}</span><span class="en">Field Journal · Page ${journalsRead + 1}</span></div>
          <div class="j-text" lang="he">${J.lines.map(l => `<p class="j-line">${l.toks.map(tok).join(' ')}<span class="j-en" lang="en">${esc(l.en)}</span></p>`).join('')}</div>
          <div class="j-q"><span class="he" lang="he">${heb(J.question.he)}</span><span class="j-qen">${esc(J.question.en)}</span></div>
          <div class="j-answers"></div>
          <div class="j-after" hidden><button class="btn btn-gold" data-act="j-next">Continue →</button></div>
        </div>`
      const pics = J.choices[0].img
      const box = h(`<div class="${pics ? 'tiles' : 'choices'} ${J.choices.length === 3 && pics ? 'n3' : ''} ${!pics && (J.choices.length === 3 || J.choices.some(c => plain(c.he).length > 10)) ? 'n3' : ''}"></div>`)
      J.choices.forEach(c => {
        const b = pics
          ? h(`<button class="tile"><img src="${c.img}" alt="">${c.he ? `<span class="lbl">${heb(c.he)}</span>` : ''}</button>`)
          : h(`<button class="choice ${sizeClass(c.he)}" lang="he">${heb(c.he)}</button>`)
        b.addEventListener('click', () => {
          if (!c.correct) { firstTry = false; sfx.no(); b.classList.add('nope'); return }
          sfx.yes(); b.classList.add('yes'); box.classList.add('locked')
          journalResults.push(firstTry)
          journalsRead++; store.set('journalsRead', journalsRead)
          node.querySelector(`.dot[data-j="${qi}"]`)?.classList.add(firstTry ? 'ok' : 'meh')
          jWrap.querySelector('.journal').classList.add('solved')
          const after = jWrap.querySelector('.j-after'); after.hidden = false
          setTimeout(() => after.scrollIntoView({ behavior: 'smooth', block: 'end' }), 350)
        })
        box.appendChild(b)
      })
      jWrap.querySelector('.j-answers').appendChild(box)
      jWrap.querySelector('[data-act=j-next]').addEventListener('click', () => {
        node.classList.remove('journal-mode'); jWrap.hidden = true; ask(); window.scrollTo(0, 0)
      })
      window.scrollTo(0, 0)
    }

    ask()
  }

  // ── Specimen card (reveal + collection) ─────────────────────
  function specimenCard(a, { badge = '', isNew = false } = {}) {
    const hab = HABITATS[a.hab], food = FOODS[a.food], act = ACTS[a.act]
    return h(`
      <div class="specimen">
        <div class="photo sp-photo"><img src="${imgA(a.id)}" alt="${esc(a.en)}" ${pos(a)}></div>
        <div class="sp-head">
          ${badge ? `<div class="sp-badge ${isNew ? 'new' : ''}">${badge}</div>` : ''}
          <div class="sp-he" lang="he">${heb(a.he)}</div>
          <div class="sp-en">${esc(a.en)}</div>
        </div>
        <div class="sp-facts">
          <div><span class="k">Lives</span><span class="he" lang="he">${heb(hab.he)}</span><span class="e">${hab.en}</span></div>
          <div><span class="k">Eats</span><span class="he" lang="he">${heb(food.he)}</span><span class="e">${food.en}</span></div>
          <div><span class="k">Can</span><span class="he" lang="he">${heb(act[a.g])}</span><span class="e">${act.en}</span></div>
        </div>
        <div class="sp-map"><span class="map-cap">${a.where === 'ocean' ? 'Oceans of the world' : 'Where it lives'}</span><div class="map-box"></div></div>
        <p class="sp-fact">${esc(a.fact)}</p>
        <div class="sp-credit credit">${esc(creditOf('animals/' + a.id))}</div>
      </div>`)
  }

  function mountRangeMap(card, a) {
    const box = card.querySelector('.map-box')
    const map = new AtlasMap(box, {})
    if (a.where === 'ocean') { map.svg.classList.add('ocean'); map.fitAll(false); return }
    const isos = a.where.map(c => ISO_NUM[c]).filter(Boolean)
    map.setClasses({ range: isos })
    map.zoomTo(map.viewFor(map.boundsOf(isos), { pad: 0.35, minW: 340 }), false)
  }

  // ── Score ───────────────────────────────────────────────────
  function score(mode, results, earned, journalResults) {
    const correct = results.filter(Boolean).length
    const total = results.length
    const ratio = total ? correct / total : 0
    const title = ratio >= 0.85 ? 'כָּל הַכָּבוֹד!' : ratio >= 0.5 ? 'מְצֻיָּן!' : 'יָפֶה מְאֹד!'
    const node = h(`
      <section class="screen score">
        <div class="kicker">Expedition complete</div>
        <div class="he-title" lang="he">${heb(title)}</div>
        <div class="marks">${results.map((r, i) => `<span class="${r ? 'on' : ''}" style="animation-delay:${0.1 + i * 0.08}s"></span>`).join('')}</div>
        <div class="tally"><b>${correct}</b> of ${total} read right on the first try</div>
        ${journalResults.length ? `<div class="tally">Field Journal: <b>${journalResults.filter(Boolean).length}</b> of ${journalResults.length} pages understood first time</div>` : ''}
        ${earned.length ? `<div class="rule kicker" style="width:100%;max-width:640px">New in your collection</div>
          <div class="plates">${earned.map((id, i) => { const a = byId.get(id); return `<div class="plate" style="animation-delay:${0.3 + i * 0.1}s"><img src="${imgA(id)}" alt="" ${pos(a)}><div class="he" lang="he">${heb(a.he)}</div></div>` }).join('')}</div>`
        : `<div class="tally">Every animal here was already in your collection — a fine review.</div>`}
        <div class="btns">
          <button class="btn btn-gold" data-act="again">Another expedition</button>
          <button class="btn btn-ghost" data-act="collection">My collection</button>
          <button class="btn btn-ghost" data-act="home">Home</button>
        </div>
      </section>`)
    node.querySelector('[data-act=again]').addEventListener('click', () => startGame(mode))
    node.querySelector('[data-act=collection]').addEventListener('click', collection)
    node.querySelector('[data-act=home]').addEventListener('click', home)
    show(node)
    sfx.done()
  }

  // ── Collection ──────────────────────────────────────────────
  function collection() {
    let filter = 'all'
    const node = h(`
      <section class="screen">
        <div class="col-head">
          <button class="icon-btn" data-act="home" aria-label="Home">${ICON.home}</button>
          <div class="title"><span class="he" lang="he">${heb('הָאוֹסֶף שֶׁלִּי')}</span><span class="en">My Collection</span></div>
          <div class="count"><b>${collected.size}/${ANIMALS.length}</b>collected</div>
        </div>
        <div class="filter chips">
          <button class="chip on" data-f="all">All</button>
          ${Object.entries(HABITATS).map(([k, v]) => `<button class="chip" data-f="${k}"><span class="he" lang="he">${heb(v.he)}</span></button>`).join('')}
        </div>
        <div class="cabinet"></div>
        <div class="footer-note">Animals you read right on the first try join your collection in full colour.</div>
      </section>`)
    const cab = node.querySelector('.cabinet')
    const draw = () => {
      const list = ANIMALS.filter(a => filter === 'all' || a.hab === filter)
        .sort((x, y) => (collected.has(y.id) - collected.has(x.id)) || x.lvl - y.lvl)
      cab.innerHTML = list.map(a => `
        <button class="spec ${collected.has(a.id) ? 'got' : 'locked'}" data-id="${a.id}">
          <div class="ph"><img src="${imgA(a.id)}" alt="" loading="lazy" ${pos(a)}></div>
          <div class="he" lang="he">${heb(a.he)}</div><div class="en">${esc(a.en)}</div>
        </button>`).join('')
    }
    node.querySelector('.filter').addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (!b) return
      filter = b.dataset.f
      node.querySelectorAll('.filter .chip').forEach(c => c.classList.toggle('on', c === b))
      draw()
    })
    cab.addEventListener('click', e => {
      const b = e.target.closest('[data-id]'); if (!b) return
      const a = byId.get(b.dataset.id)
      const card = specimenCard(a, { badge: collected.has(a.id) ? 'In your collection' : 'Not yet collected' })
      const close = h(`<div class="sp-actions"><button class="btn btn-ghost">Close</button></div>`)
      close.querySelector('button').addEventListener('click', closeSheet)
      card.appendChild(close)
      openSheet(card)
      mountRangeMap(card, a)
    })
    node.querySelector('[data-act=home]').addEventListener('click', home)
    draw()
    show(node)
  }

  ;(document.fonts ? document.fonts.load('700 40px "Frank Ruhl Libre"', 'אַרְיֵה') : Promise.resolve()).finally(home)
})()
