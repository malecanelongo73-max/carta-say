// La misma escena para equipos sin WebGL: cuadros fijos de la casa y fuegos dibujados en 2D detrás del arco del ventanal.
const ARCO = { // contorno del ventanal dentro de cada cuadro, en fracciones del ancho y del alto
  pasillo: [[1.239, .403], [1.187, .284], [1.026, .189], [.791, .138], [.535, .141], [.31, .196], [.159, .29], [.109, .404]],
  'pasillo-ancho': [[.948, .318], [.922, .099], [.834, -.065], [.711, -.136], [.588, -.107], [.488, -.001], [.426, .152], [.407, .324]],
  cielo: [[1.23, .477], [1.162, .349], [.981, .248], [.728, .195], [.452, .197], [.205, .254], [.034, .355], [-.03, .48]],
  'cielo-ancho': [[.787, .561], [.752, .37], [.671, .227], [.562, .155], [.445, .162], [.342, .245], [.268, .389], [.237, .571]] }
export async function crearLigera(mundo, sonido) {
  const caja = document.createElement('div'); caja.className = 'cuadros'; caja.innerHTML = ['portada', 'pasillo', 'abierto', 'cielo'].map(n => `<picture class="c-${n}"><source media="(min-aspect-ratio: 1/1)" srcset="recursos/respaldo/${n}-ancho.webp"><img src="recursos/respaldo/${n}.webp" alt=""></picture>`).join('') + '<canvas aria-hidden="true"></canvas>'; mundo.append(caja)
  const c = caja.lastElementChild, x = c.getContext('2d'), tonos = ['255,190,104', '247,150,166', '255,232,198'], quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; let P = [], corre = false, sig = 0, antes = 0, arco = null
  const medir = () => { c.width = innerWidth; c.height = innerHeight; const ancho = innerWidth >= innerHeight, q = ARCO[caja.dataset.cuadro + (ancho ? '-ancho' : '')], [iw, ih] = ancho ? [1280, 800] : [720, 1536], e = Math.max(innerWidth / iw, innerHeight / ih); arco = q?.map(([u, v]) => [innerWidth / 2 + (u - .5) * iw * e, innerHeight / 2 + (v - .5) * ih * e]) }
  const poner = n => { caja.dataset.cuadro = n; P = []; medir() }; addEventListener('resize', medir); poner('portada')
  const centro = () => { const X = arco.map(p => Math.min(innerWidth, Math.max(0, p[0]))), a = Math.min(...X), b = Math.max(...X), t = Math.max(0, Math.min(...arco.map(p => p[1]))), h = arco[0][1] - t; return { a, b, t, h } }
  const estalla = (u, v, k = 1) => { const t = tonos[Math.random() * 3 | 0], n = 64, m = Math.min(innerWidth, innerHeight) * .36 * k; for (let i = 0; i < n; i++) { const a = i / n * 6.283, s = (i % 2 ? 1 : .62) * (.85 + Math.random() * .25) * m; P.push({ x: u, y: v, vx: Math.cos(a) * s, vy: Math.sin(a) * s, e: 0, d: 1.5 + Math.random() * .7, t }) } sonido.estallido(k) }
  const cuadro = ahora => {
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; x.clearRect(0, 0, c.width, c.height)
    if (arco) {
      x.save(); x.beginPath(); arco.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip(); x.globalCompositeOperation = 'lighter'
      P = P.filter(p => { p.e += dt; if (p.e > p.d) return false; const f = Math.exp(-1.5 * dt); p.vx *= f; p.vy = p.vy * f + 34 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.strokeStyle = `rgba(${p.t},${(1 - p.e / p.d) ** 1.4})`; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x - p.vx * .16, p.y - p.vy * .16); x.lineTo(p.x, p.y); x.stroke(); return true }); x.restore()
      if (!quieto && ahora > sig) { const { a, b, t, h } = centro(); estalla(a + (b - a) * (.3 + Math.random() * .5), t + h * (.3 + Math.random() * .35), .8); sig = ahora + 1100 + Math.random() * 1300 } }
    requestAnimationFrame(cuadro) }
  const andar = () => { if (!corre) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro) } }, espera = ms => new Promise(r => setTimeout(r, ms))
  await Promise.all([...caja.querySelectorAll('img')].map(i => i.decode().catch(() => {})))
  return { async pasillo() { poner('pasillo'); andar(); await espera(700) }, async abrir() { poner('abierto'); await espera(1900); poner('cielo'); await espera(700) },
    abierto() { if (caja.dataset.cuadro !== 'cielo') poner('cielo') },
    corona() { if (caja.dataset.cuadro !== 'cielo') poner('cielo'); andar(); const { a, b, t, h } = centro(), n = 12; for (let i = 0; i < n; i++) { const g = Math.PI * (1 + i / (n - 1)); setTimeout(() => estalla((a + b) / 2 + Math.cos(g) * (b - a) * .4, t + h * .72 + Math.sin(g) * h * .55, .62), quieto ? 0 : i * 70) } } }
}
