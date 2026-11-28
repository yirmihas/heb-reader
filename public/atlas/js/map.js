// AtlasMap — an old-parchment world map drawn as SVG.
// Geometry is projected once and shared; every map instance is its own <svg>
// that zooms by animating its viewBox.

(function () {
  const W = 1000
  let GEO = null // shared projected geometry

  function buildGeo() {
    if (GEO) return GEO
    const topo = window.WORLD
    const geoms = topo.objects.countries.geometries

    // Group geometries by id so split territories (e.g. N. Cyprus) merge into one shape
    const groups = new Map()
    for (const g of geoms) {
      if (!groups.has(g.id)) groups.set(g.id, [])
      groups.get(g.id).push(g)
    }
    const features = []
    for (const [id, list] of groups) {
      const geometry = list.length > 1 ? topojson.merge(topo, list) : topojson.feature(topo, list[0]).geometry
      features.push({ type: 'Feature', id, properties: { name: list[0].properties.name }, geometry })
    }

    const projection = d3.geoNaturalEarth1().fitWidth(W, { type: 'FeatureCollection', features })
    const path = d3.geoPath(projection)
    const [[, y0], [, y1]] = path.bounds({ type: 'FeatureCollection', features })
    const H = Math.ceil(y1 + 4)

    const byIso = new Map()
    for (const f of features) {
      const polys = f.geometry.type === 'MultiPolygon'
        ? f.geometry.coordinates.map(c => ({ type: 'Polygon', coordinates: c }))
        : [f.geometry]
      const parts = polys.map(p => ({ area: path.area(p), b: path.bounds(p), c: path.centroid(p) }))
        .sort((a, b) => b.area - a.area)
      const main = parts[0]
      const diag = Math.hypot(main.b[1][0] - main.b[0][0], main.b[1][1] - main.b[0][1])
      let [[bx0, by0], [bx1, by1]] = main.b
      for (const p of parts.slice(1)) {
        if (Math.hypot(p.c[0] - main.c[0], p.c[1] - main.c[1]) < diag * 1.5 + 12) {
          bx0 = Math.min(bx0, p.b[0][0]); by0 = Math.min(by0, p.b[0][1])
          bx1 = Math.max(bx1, p.b[1][0]); by1 = Math.max(by1, p.b[1][1])
        }
      }
      byIso.set(f.id, {
        id: f.id,
        d: path(f),
        bounds: [[bx0, by0], [bx1, by1]],
        centroid: main.c,
        area: parts.reduce((s, p) => s + p.area, 0),
      })
    }

    GEO = {
      H, y0, projection, byIso,
      graticule: path(d3.geoGraticule().step([20, 20])()),
      outline: path({ type: 'Sphere' }),
    }
    return GEO
  }

  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  const svgNS = 'http://www.w3.org/2000/svg'
  const el = (tag, attrs = {}) => {
    const n = document.createElementNS(svgNS, tag)
    for (const k in attrs) n.setAttribute(k, attrs[k])
    return n
  }

  class AtlasMap {
    constructor(container, { onTap, interactive = false, playable } = {}) {
      const geo = buildGeo()
      this.geo = geo
      this.container = container
      this.onTap = onTap
      this.full = { x: 0, y: 0, w: W, h: geo.H }
      this.vb = { ...this.full }

      const svg = el('svg', { class: 'atlas-map', viewBox: `0 0 ${W} ${geo.H}`, preserveAspectRatio: 'xMidYMid meet' })
      const countries = [...geo.byIso.values()]
        .map(c => `<path class="c${playable && playable.has(c.id) ? ' play' : ''}" data-iso="${c.id}" d="${c.d}"/>`)
        .join('')
      svg.innerHTML = `
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" class="hatch-line"/>
          </pattern>
        </defs>
        <rect class="sea" x="-4000" y="-4000" width="9000" height="9000"/>
        <path class="graticule" d="${geo.graticule}"/>
        <g class="countries">${countries}</g>
        <g class="marks"></g>`
      container.appendChild(svg)
      this.svg = svg
      this.marks = svg.querySelector('.marks')
      this.paths = new Map()
      svg.querySelectorAll('path.c').forEach(p => this.paths.set(p.dataset.iso, p))

      this._bindPointer(interactive)
    }

    // ── Styling ─────────────────────────────────────────────
    setClasses(classMap) {
      // classMap: { className: Iterable<iso> } — replaces those classes everywhere
      for (const cls of Object.keys(classMap)) {
        this.svg.querySelectorAll('.' + cls).forEach(n => n.classList.remove(cls))
        for (const iso of classMap[cls]) this.paths.get(iso)?.classList.add(cls)
      }
    }

    // Pixels → viewBox units at a given viewBox width
    px(n, vbW = this.vb.w) {
      const cw = this.container.clientWidth || 600
      return (n * vbW) / cw
    }

    clearMarks() { this.marks.innerHTML = '' }

    // A pulsing ring — keeps tiny countries findable
    addRing(iso, { cls = '', vbW } = {}) {
      const c = this.geo.byIso.get(iso)
      if (!c) return
      const r = this.px(22, vbW)
      const g = el('g', { class: `ring ${cls}`, 'data-iso': iso, transform: `translate(${c.centroid[0]},${c.centroid[1]})` })
      g.appendChild(el('circle', { class: 'ring-hit', r: r * 1.15 }))
      g.appendChild(el('circle', { class: 'ring-pulse', r }))
      g.appendChild(el('circle', { class: 'ring-dot', r: r * 0.28 }))
      this.marks.appendChild(g)
    }

    isSmall(iso, vbW = this.vb.w) {
      const c = this.geo.byIso.get(iso)
      if (!c) return false
      const [[x0, y0], [x1, y1]] = c.bounds
      return Math.max(x1 - x0, y1 - y0) < this.px(34, vbW)
    }

    addCapital(lonlat, name, { vbW } = {}) {
      const [x, y] = this.geo.projection(lonlat)
      const s = this.px(13, vbW)
      const g = el('g', { class: 'capital', transform: `translate(${x},${y})` })
      const star = []
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2
        const rr = i % 2 ? s * 0.45 : s
        star.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`)
      }
      g.appendChild(el('polygon', { points: star.join(' ') }))
      if (name) {
        const t = el('text', { class: 'map-label', y: -s * 1.5, 'font-size': this.px(24, vbW) })
        t.textContent = name
        g.appendChild(t)
      }
      this.marks.appendChild(g)
    }

    addLabel(iso, text, { vbW, dy = 0 } = {}) {
      const c = this.geo.byIso.get(iso)
      if (!c) return
      const t = el('text', {
        class: 'map-label country-label',
        x: c.centroid[0], y: c.centroid[1] + this.px(dy, vbW),
        'font-size': this.px(30, vbW),
      })
      t.textContent = text
      this.marks.appendChild(t)
    }

    // ── Camera ──────────────────────────────────────────────
    boundsOf(isos) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const iso of isos) {
        const c = this.geo.byIso.get(iso)
        if (!c) continue
        x0 = Math.min(x0, c.bounds[0][0]); y0 = Math.min(y0, c.bounds[0][1])
        x1 = Math.max(x1, c.bounds[1][0]); y1 = Math.max(y1, c.bounds[1][1])
      }
      return [[x0, y0], [x1, y1]]
    }

    viewFor([[x0, y0], [x1, y1]], { pad = 0.35, minW = 120 } = {}) {
      const aspect = (this.container.clientWidth || 16) / (this.container.clientHeight || 10)
      let w = (x1 - x0) * (1 + pad * 2)
      let h = (y1 - y0) * (1 + pad * 2)
      w = Math.max(w, minW, h * aspect)
      h = w / aspect
      if (w > this.full.w * 1.05) { w = this.full.w * 1.05; h = w / aspect }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
      return { x: cx - w / 2, y: cy - h / 2, w, h }
    }

    fitAll(animate = true) {
      const aspect = (this.container.clientWidth || 16) / (this.container.clientHeight || 10)
      let w = this.full.w, h = w / aspect
      if (h < this.full.h) { h = this.full.h; w = h * aspect }
      return this.zoomTo({ x: (this.full.w - w) / 2, y: (this.full.h - h) / 2, w, h }, animate)
    }

    zoomTo(target, animate = true, duration = 1100) {
      cancelAnimationFrame(this._raf)
      const from = { ...this.vb }
      const apply = v => {
        this.vb = v
        this.svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`)
      }
      if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(target); return Promise.resolve() }
      return new Promise(resolve => {
        const t0 = performance.now()
        const fc = [from.x + from.w / 2, from.y + from.h / 2]
        const tc = [target.x + target.w / 2, target.y + target.h / 2]
        const step = now => {
          const t = Math.min(1, (now - t0) / duration)
          const k = ease(t)
          // geometric zoom feels natural; centre moves linearly
          const w = from.w * Math.pow(target.w / from.w, k)
          const h = from.h * Math.pow(target.h / from.h, k)
          const cx = fc[0] + (tc[0] - fc[0]) * k
          const cy = fc[1] + (tc[1] - fc[1]) * k
          apply({ x: cx - w / 2, y: cy - h / 2, w, h })
          if (t < 1) this._raf = requestAnimationFrame(step)
          else resolve()
        }
        this._raf = requestAnimationFrame(step)
      })
    }

    zoomBy(factor) {
      const v = this.vb
      const w = Math.min(Math.max(v.w * factor, 40), this.full.w * 1.4)
      const h = (w / v.w) * v.h
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2
      this.zoomTo({ x: cx - w / 2, y: cy - h / 2, w, h }, true, 350)
    }

    // ── Input: tap always; drag-to-pan and pinch/wheel zoom when interactive ──
    _bindPointer(interactive) {
      const svg = this.svg
      const pts = new Map()
      let start = null, moved = false, pinch0 = null

      const toVB = (cx, cy) => {
        const r = svg.getBoundingClientRect()
        const s = Math.max(this.vb.w / r.width, this.vb.h / r.height)
        const ox = (r.width * s - this.vb.w) / 2, oy = (r.height * s - this.vb.h) / 2
        return [this.vb.x - ox + (cx - r.left) * s, this.vb.y - oy + (cy - r.top) * s, s]
      }

      svg.addEventListener('pointerdown', e => {
        pts.set(e.pointerId, [e.clientX, e.clientY])
        if (pts.size === 1) { start = { x: e.clientX, y: e.clientY, vb: { ...this.vb } }; moved = false }
        if (pts.size === 2 && interactive) {
          const [a, b] = [...pts.values()]
          pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), vb: { ...this.vb }, mid: toVB((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }
        }
      })
      svg.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return
        pts.set(e.pointerId, [e.clientX, e.clientY])
        if (!start) return
        const dx = e.clientX - start.x, dy = e.clientY - start.y
        if (Math.hypot(dx, dy) > 8) moved = true
        if (!interactive || !moved) return
        cancelAnimationFrame(this._raf)
        if (pts.size === 2 && pinch0) {
          const [a, b] = [...pts.values()]
          const d = Math.hypot(a[0] - b[0], a[1] - b[1])
          const k = Math.min(Math.max(pinch0.d / d, 0.05), 3)
          const w = Math.min(Math.max(pinch0.vb.w * k, 40), this.full.w * 1.4)
          const h = (w / pinch0.vb.w) * pinch0.vb.h
          const [mx, my] = pinch0.mid
          const fx = (mx - pinch0.vb.x) / pinch0.vb.w, fy = (my - pinch0.vb.y) / pinch0.vb.h
          this._set({ x: mx - fx * w, y: my - fy * h, w, h })
        } else if (pts.size === 1) {
          const [, , s] = toVB(0, 0)
          this._set({ ...start.vb, x: start.vb.x - dx * s, y: start.vb.y - dy * s })
        }
      })
      const end = e => {
        const wasTap = start && !moved && pts.size === 1
        pts.delete(e.pointerId)
        if (pts.size < 2) pinch0 = null
        if (pts.size === 0) {
          if (wasTap && e.type === 'pointerup') {
            const hit = document.elementFromPoint(e.clientX, e.clientY)
            const node = hit && hit.closest('[data-iso]')
            if (node && this.onTap) this.onTap(node.dataset.iso)
          }
          start = null
        } else if (pts.size === 1) {
          const [p] = [...pts.values()]
          start = { x: p[0], y: p[1], vb: { ...this.vb } }
        }
      }
      svg.addEventListener('pointerup', end)
      svg.addEventListener('pointercancel', end)
      svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') end(e) })

      if (interactive) {
        svg.style.touchAction = 'none'
        svg.addEventListener('wheel', e => {
          e.preventDefault()
          const [mx, my] = toVB(e.clientX, e.clientY)
          const k = Math.exp(e.deltaY * 0.0022)
          const v = this.vb
          const w = Math.min(Math.max(v.w * k, 40), this.full.w * 1.4)
          const h = (w / v.w) * v.h
          const fx = (mx - v.x) / v.w, fy = (my - v.y) / v.h
          cancelAnimationFrame(this._raf)
          this._set({ x: mx - fx * w, y: my - fy * h, w, h })
        }, { passive: false })
      }
    }

    _set(v) {
      this.vb = v
      this.svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`)
      if (this.onViewChange) this.onViewChange(v)
    }
  }

  window.AtlasMap = AtlasMap
  window.atlasGeo = buildGeo
})()
