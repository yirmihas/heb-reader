// Field Journal — short first-person nature notes in Hebrew.
// Every few questions the child reads a journal page about the animal he just met
// and answers a question about it. Context words carry a small photo above them;
// the word the question asks about never does, so it has to be read.
//
// buildJournal(animal, stage, nChoices) → { lines, question, choices, kind }
//   stage 1: one sentence · stage 2: two · stage 3: three

(function () {
  const { ANIMALS, HABITATS, FOODS, ACTS } = window
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  const pick = a => a[Math.floor(Math.random() * a.length)]
  const imgA = id => `img/animals/${id}.jpg`
  const imgH = id => `img/habitats/${id}.jpg`

  const VERB = {
    live: { m: 'גָּר', f: 'גָּרָה' },
    eat: { m: 'אוֹכֵל', f: 'אוֹכֶלֶת' },
    does: { m: 'עוֹשֶׂה', f: 'עוֹשָׂה' },
    pron: { m: 'הוּא', f: 'הִיא' },
  }
  const enPron = a => (a.g === 'f' ? 'She' : 'He')
  const words = s => s.split(' ').map(t => ({ t }))
  const withDot = toks => { toks[toks.length - 1] = { ...toks[toks.length - 1], t: toks[toks.length - 1].t + '.' }; return toks }

  // Each builder returns { toks, en, question, kind, answer }
  // `first` = this line opens the page, so it names the animal instead of saying "he/she"
  const BUILD = {
    who(a) {
      return {
        toks: withDot([...words('הַיּוֹם רָאִיתִי'), { t: a.he, key: true }]),
        en: `Today I saw ${/^[aeiou]/i.test(a.en) ? 'an' : 'a'} ${a.en.toLowerCase()}.`,
        question: { he: 'אֶת מִי רָאִיתִי?', en: 'Who did I see?' },
        kind: 'animal',
      }
    },
    hab(a, first) {
      const h = HABITATS[a.hab]
      const subj = first ? { t: a.def, pic: imgA(a.id) } : { t: VERB.pron[a.g] }
      return {
        toks: withDot([subj, { t: VERB.live[a.g] }, { t: h.in, key: true }]),
        en: `${first ? 'The ' + a.en.toLowerCase() : enPron(a)} lives in the ${h.en.toLowerCase()}.`,
        question: { he: `אֵיפֹה ${VERB.live[a.g]} ${a.def}?`, en: `Where does the ${a.en.toLowerCase()} live?` },
        kind: 'habitat',
      }
    },
    food(a, first) {
      const f = FOODS[a.food]
      const subj = first ? { t: a.def, pic: imgA(a.id) } : { t: VERB.pron[a.g] }
      return {
        toks: withDot([subj, { t: VERB.eat[a.g] }, { t: f.he, key: true }]),
        en: `${first ? 'The ' + a.en.toLowerCase() : enPron(a)} eats ${f.en}.`,
        question: { he: `מָה ${VERB.eat[a.g]} ${a.def}?`, en: `What does the ${a.en.toLowerCase()} eat?` },
        kind: 'food',
      }
    },
    act(a, first) {
      const ac = ACTS[a.act]
      const subj = first ? { t: a.def, pic: imgA(a.id) } : { t: VERB.pron[a.g] }
      return {
        toks: withDot([subj, { t: ac[a.g], key: true }]),
        en: `${first ? 'The ' + a.en.toLowerCase() : enPron(a)} ${ac.en}.`,
        question: { he: `מָה ${a.def} ${VERB.does[a.g]}?`, en: `What does the ${a.en.toLowerCase()} do?` },
        kind: 'act',
      }
    },
  }

  // Context pictures: a habitat word that is NOT the answer gets its photo
  function decorate(line, asked) {
    line.toks = line.toks.map(t => {
      if (line === asked) return t
      if (t.key) {
        const hab = Object.entries(HABITATS).find(([, h]) => t.t.startsWith(h.in))
        return { t: t.t, pic: hab ? imgH(hab[0]) : '' }
      }
      return t
    })
    // the answer word never carries a picture
    if (line === asked) line.toks = line.toks.map(t => (t.key ? { ...t, pic: '' } : t))
  }

  function buildJournal(a, stage, n) {
    let lines
    if (stage <= 1) {
      lines = [BUILD[pick(['who', 'hab', 'hab', 'food', 'act'])](a, true)]
    } else {
      const facts = shuffle(['hab', 'food', 'act']).slice(0, stage - 1)
      lines = [BUILD.who(a), ...facts.map(k => BUILD[k](a, false))]
    }
    const asked = pick(lines)
    lines.forEach(l => decorate(l, asked))

    let choices
    const others = (list, n) => shuffle(list).slice(0, n - 1)
    if (asked.kind === 'animal') {
      const pool = ANIMALS.filter(x => x.id !== a.id)
      choices = [{ correct: true, img: imgA(a.id), label: a.en }, ...others(pool, n).map(x => ({ img: imgA(x.id), label: x.en }))]
    } else if (asked.kind === 'habitat') {
      const keys = Object.keys(HABITATS).filter(k => k !== a.hab)
      choices = [{ correct: true, img: imgH(a.hab), he: HABITATS[a.hab].he }, ...others(keys, n).map(k => ({ img: imgH(k), he: HABITATS[k].he }))]
    } else if (asked.kind === 'food') {
      const keys = Object.keys(FOODS).filter(k => k !== a.food)
      choices = [{ correct: true, he: FOODS[a.food].he }, ...others(keys, n).map(k => ({ he: FOODS[k].he }))]
    } else {
      const keys = Object.keys(ACTS).filter(k => k !== a.act)
      choices = [{ correct: true, he: ACTS[a.act][a.g] }, ...others(keys, n).map(k => ({ he: ACTS[k][a.g] }))]
    }
    return { lines, question: asked.question, choices: shuffle(choices), kind: asked.kind }
  }

  window.buildJournal = buildJournal
})()
