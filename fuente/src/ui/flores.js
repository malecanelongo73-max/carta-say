// Un ramo que crece desde el centro, cubre las cuatro esquinas y se abre para descubrir la hoja.
const NOMBRES = ['peonia_vino', 'peonia_rosa', 'peonia_crema', 'rosa_empolvada', 'rosa_vino', 'blanca', 'hojas'], img = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src })
let carga; export const precargarFlores = () => carga ??= Promise.all(NOMBRES.map(n => img(`recursos/flores/${n}.webp`))).then(l => Object.fromEntries(l.map((im, i) => [NOMBRES[i], im])))
const vuelta = t => { const c = 1.35, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u }, lim = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), sale = t => 1 - Math.pow(1 - t, 3)
export function ramo({ cubrir = 1.15, quedar = .2, abrir = 1.15, alCubrir } = {}) {
  let fin, saltado = false; const promesa = new Promise(r => { fin = r }), c = document.createElement('canvas'); c.id = 'ramo'; c.setAttribute('aria-hidden', 'true'); document.body.append(c)
  const W = innerWidth, H = innerHeight, d = Math.min(1.5, devicePixelRatio || 1), x = c.getContext('2d'); c.width = W * d; c.height = H * d
  let semilla = 11; const az = () => (semilla = semilla * 16807 % 2147483647) / 2147483647
  const s = Math.max(104, Math.min(178, Math.sqrt(W * H) / 5.1)), cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy), F = [], frente = ['peonia_rosa', 'blanca', 'rosa_vino', 'peonia_rosa', 'blanca', 'peonia_crema', 'rosa_vino', 'blanca']
  const cols = Math.ceil(W / s) + 1, fils = Math.ceil(H / (s * .88)) + 1
  for (let f = -1; f <= fils; f++) for (let k = -1; k <= cols; k++) { const px = k * s + (f % 2 ? s / 2 : 0) + (az() - .5) * s * .24, py = f * s * .88 + (az() - .5) * s * .24, n = (k * 3 + f * 5 + 60) % 7; F.push({ n: n < 1 ? 'rosa_vino' : n < 3 ? 'peonia_vino' : n < 5 ? 'peonia_rosa' : 'rosa_empolvada', x: px, y: py, t: s * (1.9 + az() * .35), c: 0 }) }
  for (let i = 0; i < F.length * .6; i++) { const a = i * 2.39996, r = R * Math.sqrt((i + .3) / (F.length * .6)), px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (px < -s * .4 || px > W + s * .4 || py < -s * .4 || py > H + s * .4) continue; const n = frente[i % frente.length]; F.push({ n, x: px, y: py, t: s * (n === 'rosa_vino' ? .8 + az() * .35 : 1.12 + az() * .62), c: 1 }); if (i % 3 === 0) F.push({ n: 'hojas', x: px + s * .5, y: py + s * .3, t: s * 1.25, c: .5 }) }
  F.sort((a, b) => a.c - b.c || Math.hypot(b.x - cx, b.y - cy) - Math.hypot(a.x - cx, a.y - cy)); for (const f of F) { f.g = az() * 6.28; f.d = Math.hypot(f.x - cx, f.y - cy) / R; f.r = az() }
  const total = cubrir + quedar + abrir; let t0 = 0, cubierto = false, im
  const cuadro = ahora => {
    t0 ||= ahora; let t = (ahora - t0) / 1000; if (saltado && !cubierto) { t = cubrir; t0 = ahora - cubrir * 1000; saltado = false }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const k = lim(t / cubrir), fuera = lim((t - cubrir - quedar) / abrir), base = lim((k - .72) / .2) * (1 - lim(fuera * 2.6)); if (base) { x.globalAlpha = base; x.fillStyle = '#7a2437'; x.fillRect(0, 0, W, H) }
    for (const f of F) { const ini = f.d * .5 + f.c * .07 + f.r * .05, a = lim((k - ini) / (.98 - ini) * 1.18); if (a <= 0) continue; const e = Math.max(0, vuelta(a)), m = sale(a), o = lim((fuera - f.d * .26 - f.r * .22 - (1 - f.c) * .02) / .5); if (o >= 1) continue
      const T = f.t * e * (1 + o * .12), px = cx + (f.x - cx) * (.18 + .82 * m) * (1 + o * .1), py = cy + (f.y - cy) * (.18 + .82 * m) * (1 + o * .1) + o * 16; x.globalAlpha = 1 - o * o; x.setTransform(d, 0, 0, d, px * d, py * d); x.rotate(f.g + (1 - m) * .9 + o * .14); x.drawImage(im[f.n], -T / 2, -T / 2, T, T) }
    if (k >= 1 && !cubierto) { cubierto = true; alCubrir?.() }
    if (t < total) requestAnimationFrame(cuadro); else { c.remove(); fin() } }
  precargarFlores().then(q => { im = q; requestAnimationFrame(cuadro) }, () => { alCubrir?.(); c.remove(); fin() })
  const saltar = () => { if (!cubierto) saltado = true; else t0 -= 500 }; c.addEventListener('pointerdown', e => { e.preventDefault(); saltar() }); return { fin: promesa, saltar }
}
