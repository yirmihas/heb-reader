// The Captain's Log — short first-person sailor stories in Hebrew.
// Every few questions the child reads a log page about the land he just found
// and answers a question about it. Hard words carry a little picture above them;
// the word the question asks about never does, so it has to be read.
//
// buildLog(country, stage, nChoices) → { lines, question, choices }
//   stage 1: one sentence · stage 2: two · stage 3: three

(function () {
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const pick = a => a[Math.floor(Math.random() * a.length)]

  // Picture hints for tricky words (matched with punctuation removed)
  const HINTS = {
    'הַסְּפִינָה': '⛵', 'מֵהַסְּפִינָה': '⛵', 'בַּיָּם': '🌊', 'הָאִי': '🏝️', 'הַתֻּכִּי': '🦜',
    'בַּשּׁוּק': '🧺', 'דּוֹלְפִינִים': '🐬', 'הַבִּירָה': '🏛️', 'בַּשָּׁמַיִם': '🌌',
    'הָרוּחַ': '💨', 'הַגַּלִּים': '🌊', 'הַמַּלָּחִים': '🧑‍🤝‍🧑', 'הָעֹגֶן': '⚓', 'הַשֶּׁמֶשׁ': '🌅',
    'הַמִּפְרָשׂ': '⛵', 'הַמַּפָּה': '🗺️', 'הַמַּצְפֵּן': '🧭', 'רַב-הַחוֹבֵל': '🧑‍✈️', 'שָׁטָה': '🚣',
    'הִגַּעְתִּי': '🏁', 'בַּדֶּרֶךְ': '🛤️',
  }

  // Things to see, find, eat and buy — every answer is a picture
  const SEA = [
    { he: 'לִוְיָתָן', en: 'a whale', pic: '🐋' }, { he: 'דּוֹלְפִין', en: 'a dolphin', pic: '🐬' },
    { he: 'כָּרִישׁ', en: 'a shark', pic: '🦈' }, { he: 'צָב', en: 'a turtle', pic: '🐢' },
    { he: 'תְּמָנוּן', en: 'an octopus', pic: '🐙' }, { he: 'סַרְטָן', en: 'a crab', pic: '🦀' },
    { he: 'דָּג', en: 'a fish', pic: '🐟' },
  ]
  const SKY = [
    { he: 'קֶשֶׁת', en: 'a rainbow', pic: '🌈' }, { he: 'יָרֵחַ', en: 'the moon', pic: '🌙' },
    { he: 'כּוֹכָב', en: 'a star', pic: '⭐' }, { he: 'עָנָן', en: 'a cloud', pic: '☁️' },
    { he: 'בָּרָק', en: 'lightning', pic: '⚡' }, { he: 'צִפּוֹר', en: 'a bird', pic: '🐦' },
  ]
  const FIND = [
    { he: 'אוֹצָר', en: 'a treasure', pic: '💰' }, { he: 'מַפָּה', en: 'a map', pic: '🗺️' },
    { he: 'צֶדֶף', en: 'a seashell', pic: '🐚' }, { he: 'קוֹקוֹס', en: 'a coconut', pic: '🥥' },
    { he: 'מַפְתֵּחַ', en: 'a key', pic: '🔑' }, { he: 'כֶּתֶר', en: 'a crown', pic: '👑' },
  ]
  const FOOD = [
    { he: 'בָּנָנָה', en: 'a banana', pic: '🍌' }, { he: 'תַּפּוּחַ', en: 'an apple', pic: '🍎' },
    { he: 'אֲבַטִּיחַ', en: 'watermelon', pic: '🍉' }, { he: 'עֲנָבִים', en: 'grapes', pic: '🍇' },
    { he: 'תּוּת', en: 'a strawberry', pic: '🍓' }, { he: 'גֶּזֶר', en: 'a carrot', pic: '🥕' },
  ]
  const BUY = [
    { he: 'כּוֹבַע', en: 'a hat', pic: '🎩' }, { he: 'מִשְׁקֶפֶת', en: 'a telescope', pic: '🔭' },
    { he: 'מַצְפֵּן', en: 'a compass', pic: '🧭' }, { he: 'פַּנָּס', en: 'a lantern', pic: '🏮' },
    { he: 'חֶבֶל', en: 'a rope', pic: '🪢' }, { he: 'שָׁעוֹן', en: 'a watch', pic: '⌚' },
  ]
  const LAND = [
    { he: 'פִּיל', en: 'an elephant', pic: '🐘' }, { he: 'גָּמָל', en: 'a camel', pic: '🐫' },
    { he: 'סוּס', en: 'a horse', pic: '🐴' }, { he: 'אַרְיֵה', en: 'a lion', pic: '🦁' },
    { he: 'קוֹף', en: 'a monkey', pic: '🐒' }, { he: 'דֹּב', en: 'a bear', pic: '🐻' },
  ]
  const COUNT = [
    { he: 'שְׁנֵי', en: 'Two', n: 2 }, { he: 'שְׁלוֹשָׁה', en: 'Three', n: 3 },
    { he: 'אַרְבָּעָה', en: 'Four', n: 4 }, { he: 'חֲמִשָּׁה', en: 'Five', n: 5 },
  ]

  // Story lines with no question — they make the page longer to read
  const FLAVOR = [
    { he: 'הָרוּחַ נָשְׁבָה חָזָק.', en: 'The wind blew hard.' },
    { he: 'הַגַּלִּים הָיוּ גְּבוֹהִים מְאֹד.', en: 'The waves were very high.', sea: true },
    { he: 'כָּל הַמַּלָּחִים שָׂמְחוּ.', en: 'All the sailors were happy.' },
    { he: 'הוֹרַדְנוּ אֶת הָעֹגֶן.', en: 'We dropped the anchor.', sea: true },
    { he: 'הַשֶּׁמֶשׁ שָׁקְעָה בַּיָּם.', en: 'The sun set into the sea.', sea: true },
    { he: 'רַב-הַחוֹבֵל בָּדַק אֶת הַמַּפָּה.', en: 'The captain checked the map.' },
    { he: 'הַמִּפְרָשׂ הַגָּדוֹל הָיָה מָלֵא רוּחַ.', en: 'The big sail was full of wind.', sea: true },
    { he: 'אֲנִי מַלָּח אַמִּיץ!', en: 'I am a brave sailor!' },
  ]

  // A question line: the {X} slot is the word the child must read
  const EVENTS = [
    { sea: true, set: SEA, he: 'בַּיָּם רָאִיתִי {X}.', en: 'In the sea I saw {X}.', q: 'מָה רָאִיתִי בַּיָּם?', qen: 'What did I see in the sea?' },
    { sea: true, set: SKY, he: 'מֵהַסְּפִינָה רָאִיתִי {X} בַּשָּׁמַיִם.', en: 'From the ship I saw {X} in the sky.', q: 'מָה רָאִיתִי בַּשָּׁמַיִם?', qen: 'What did I see in the sky?' },
    { sea: true, set: FIND, he: 'עַל הָאִי מָצָאתִי {X}.', en: 'On the island I found {X}.', q: 'מָה מָצָאתִי עַל הָאִי?', qen: 'What did I find on the island?' },
    { set: FOOD, he: 'הַתֻּכִּי שֶׁלִּי אוֹכֵל {X}.', en: 'My parrot is eating {X}.', q: 'מָה אוֹכֵל הַתֻּכִּי?', qen: 'What is the parrot eating?' },
    { set: BUY, he: 'בַּשּׁוּק שֶׁל {CAP} קָנִיתִי {X}.', heNoCap: 'בַּשּׁוּק קָנִיתִי {X}.', en: 'At the market in {CAP} I bought {X}.', enNoCap: 'At the market I bought {X}.', q: 'מָה קָנִיתִי בַּשּׁוּק?', qen: 'What did I buy at the market?' },
    { set: LAND, he: 'בַּדֶּרֶךְ רָאִיתִי {X}.', en: 'On the way I saw {X}.', q: 'מָה רָאִיתִי בַּדֶּרֶךְ?', qen: 'What did I see on the way?' },
    { sea: true, set: COUNT, count: true, he: 'לְיַד הַסְּפִינָה שָׂחוּ {X} דּוֹלְפִינִים.', en: '{X} dolphins swam next to the ship.', q: 'כַּמָּה דּוֹלְפִינִים שָׂחוּ?', qen: 'How many dolphins swam?' },
  ]

  // Turn a Hebrew sentence into word tokens with picture hints
  function tokens(he, key) {
    const out = []
    for (const part of he.split(/(\{X\})/)) {
      if (part === '{X}') { out.push({ t: key, key: true }); continue }
      for (const w of part.split(' ').filter(Boolean)) {
        const bare = w.replace(/[.,!?]/g, '')
        out.push({ t: w, pic: HINTS[bare] || '' })
      }
    }
    // punctuation right after the key word belongs to it
    for (let i = 1; i < out.length; i++) {
      if (/^[.,!?]$/.test(out[i].t)) { out[i - 1].t += out[i].t; out.splice(i, 1) }
    }
    return out
  }

  const theEn = en => (/^(United|Philippines|Netherlands|Dominican)/.test(en) ? 'the ' + en : en)

  // Sentences about the land itself; answers are flags or capitals
  // no sea, no sailing: these lands are reached over land
  const LANDLOCKED = new Set(['switzerland', 'austria', 'hungary', 'czechia', 'slovakia', 'serbia', 'belarus', 'moldova',
    'afghanistan', 'kazakhstan', 'uzbekistan', 'kyrgyzstan', 'mongolia', 'laos', 'nepal', 'bhutan', 'ethiopia', 'uganda',
    'rwanda', 'zimbabwe', 'zambia', 'botswana', 'mali', 'niger', 'chad', 'bolivia', 'paraguay'])

  function destinationLine(c) {
    if (LANDLOCKED.has(c.id)) {
      return {
        line: { toks: tokens('הַיּוֹם הִגַּעְתִּי אֶל {X}.', c.he), en: `Today I arrived in ${theEn(c.en)}.` },
        question: { he: 'לְאֵיזוֹ אֶרֶץ הִגַּעְתִּי?', en: 'Which land did I reach?' },
        kind: 'flag',
      }
    }
    return {
      line: { toks: tokens('הַסְּפִינָה שֶׁלִּי שָׁטָה אֶל {X}.', c.he), en: `My ship is sailing to ${theEn(c.en)}.` },
      question: { he: 'אֶל אֵיזוֹ אֶרֶץ שָׁטָה הַסְּפִינָה?', en: 'Which land is the ship sailing to?' },
      kind: 'flag',
    }
  }
  function capitalLine(c) {
    return {
      line: { toks: [...tokens('עִיר הַבִּירָה שֶׁל', ''), { t: c.he, keyish: true }, { t: 'הִיא', pic: '' }, { t: c.cap + '.', key: true }].filter(t => t.t), en: `The capital of ${theEn(c.en)} is ${c.capEn}.` },
      question: { he: 'מָה שֵׁם עִיר הַבִּירָה?', en: "What is the capital's name?" },
      kind: 'capital',
    }
  }
  function eventLine(c, ev) {
    const item = pick(ev.set)
    const useCap = ev.heNoCap && !c.cap
    let he = useCap ? ev.heNoCap : ev.he
    let en = useCap ? ev.enNoCap : ev.en
    he = he.replace('{CAP}', c.cap || '')
    en = en.replace('{CAP}', c.capEn || '').replace('{X}', item.en)
    // the capital in the market sentence is read, not pictured
    const toks = tokens(he, item.he).map(t => (c.cap && t.t.startsWith(c.cap) ? { ...t, pic: '' } : t))
    return {
      line: { toks: mergeMultiWord(toks, c.cap), en: en.charAt(0).toUpperCase() + en.slice(1) },
      question: { he: ev.q, en: ev.qen },
      kind: ev.count ? 'count' : 'pic',
      item, set: ev.set,
    }
  }
  // keep two-word capitals (e.g. נְיוּ דֶּלְהִי) together as one token
  function mergeMultiWord(toks, cap) {
    if (!cap || !cap.includes(' ')) return toks
    const first = cap.split(' ')[0]
    const i = toks.findIndex(t => t.t === first)
    if (i < 0) return toks
    const n = cap.split(' ').length
    const merged = { t: toks.slice(i, i + n).map(t => t.t).join(' '), pic: '' }
    return [...toks.slice(0, i), merged, ...toks.slice(i + n)]
  }

  function buildLog(c, stage, n, countries) {
    const inland = LANDLOCKED.has(c.id)
    const ev = eventLine(c, pick(EVENTS.filter(e => !(inland && e.sea))))
    const askable = [ev, ev, destinationLine(c)]
    if (c.cap) askable.push(capitalLine(c))

    let lines, asked
    if (stage <= 1) {
      asked = pick(askable)
      lines = [asked.line]
    } else {
      const intro = destinationLine(c)
      const second = c.cap && Math.random() < 0.35 ? capitalLine(c) : ev
      asked = pick([intro, second, second])
      lines = [intro.line]
      if (stage >= 3) { const f = pick(FLAVOR.filter(x => !(inland && x.sea))); lines.push({ toks: tokens(f.he, ''), en: f.en }) }
      lines.push(second.line)
    }
    // only the asked line keeps its key word unpictured; other key words are just plain words
    for (const l of lines) {
      if (l !== asked.line) l.toks = l.toks.map(t => (t.key ? { ...t, key: false, plainKey: true } : t))
    }

    let choices
    if (asked.kind === 'flag') {
      const others = shuffle(countries.filter(x => x.r === c.r && x.id !== c.id)).slice(0, n - 1)
      choices = shuffle([{ correct: true, flag: c.a2, label: c.en }, ...others.map(o => ({ flag: o.a2, label: o.en }))])
    } else if (asked.kind === 'capital') {
      const others = shuffle(countries.filter(x => x.r === c.r && x.id !== c.id && x.cap)).slice(0, n - 1)
      choices = shuffle([{ correct: true, he: c.cap }, ...others.map(o => ({ he: o.cap }))])
    } else if (asked.kind === 'count') {
      const nums = shuffle(COUNT.filter(x => x !== asked.item)).slice(0, n - 1)
      choices = shuffle([{ correct: true, pic: '🐬'.repeat(asked.item.n) }, ...nums.map(x => ({ pic: '🐬'.repeat(x.n) }))])
    } else {
      const others = shuffle(asked.set.filter(x => x !== asked.item)).slice(0, n - 1)
      choices = shuffle([{ correct: true, pic: asked.item.pic, label: asked.item.en }, ...others.map(o => ({ pic: o.pic, label: o.en }))])
    }
    return { lines, question: asked.question, choices, kind: asked.kind }
  }

  window.buildLog = buildLog
})()
