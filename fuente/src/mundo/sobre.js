import * as THREE from 'three'
import { textura, rampa } from './motor.js'
import { persona } from '../persona.js'
// El único sobre: papel marfil con pliegues de verdad, flor prensada, ramita a tinta y lacre con relieve.
const W = 1.34, H = .94, PX = 1100, lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = 'recursos/' + src })
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const placa = (forma, z, grueso = .006) => { const g = new THREE.ExtrudeGeometry(forma, { depth: grueso, bevelEnabled: true, bevelThickness: .0025, bevelSize: .0025, bevelSegments: 1, curveSegments: 14, UVGenerator: { generateTopUV: (_, v, a, b, c) => [a, b, c].map(i => new THREE.Vector2(v[i * 3] / W + .5, v[i * 3 + 1] / H + .5)), generateSideWallUV: (_, v, a, b, c, d) => [a, b, c, d].map(i => new THREE.Vector2(v[i * 3] / W + .5, v[i * 3 + 1] / H + .5)) } }); g.translate(0, 0, z); return g }
function papel(x, im, w, h, base = '#f5ead3') { x.fillStyle = base; x.fillRect(0, 0, w, h); if (im) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .75; x.fillStyle = x.createPattern(im, 'repeat'); x.fillRect(0, 0, w, h); x.restore() }
  for (let i = 0; i < 900; i++) { x.strokeStyle = `rgba(${i % 2 ? '120,86,52' : '255,250,236'},${.05 + Math.random() * .08})`; x.lineWidth = .7; const a = Math.random() * w, b = Math.random() * h, g = Math.random() * 6.3; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + Math.cos(g) * 6, b + Math.sin(g) * 6, a + Math.cos(g + .6) * 13, b + Math.sin(g + .6) * 13); x.stroke() } }
function forro(im) { const [c, x] = lienzo(512, 360); x.fillStyle = '#5c1724'; x.fillRect(0, 0, 512, 360); x.strokeStyle = x.fillStyle = '#c79a5c'; x.lineWidth = 1.6
  for (let f = 0; f < 8; f++) for (let k = 0; k < 11; k++) { const a = k * 50 + (f % 2) * 25, b = f * 48 + 14; x.save(); x.translate(a, b); x.rotate((k + f) * .9); for (let i = 0; i < 5; i++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, -7, 3.1, 6, 0, 0, 7); x.stroke() } x.beginPath(); x.arc(0, 0, 1.9, 0, 7); x.fill(); x.beginPath(); x.moveTo(3, 12); x.quadraticCurveTo(10, 17, 18, 15); x.stroke(); x.restore() }
  return tex(c) }
function normales(alto, n) { // del dibujo en grises al relieve del lacre
  const d = alto.getContext('2d').getImageData(0, 0, n, n).data, [c, x] = lienzo(n, n), o = x.createImageData(n, n), a = (i, j) => d[((j + n) % n * n + (i + n) % n) * 4] / 255
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (a(i - 1, j) - a(i + 1, j)) * 8, dy = (a(i, j + 1) - a(i, j - 1)) * 8, l = Math.hypot(dx, dy, 1), k = (j * n + i) * 4; o.data[k] = (dx / l * .5 + .5) * 255; o.data[k + 1] = (dy / l * .5 + .5) * 255; o.data[k + 2] = (1 / l * .5 + .5) * 255; o.data[k + 3] = 255 }
  x.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t }
async function lacre() {
  const n = 320, [c, x] = lienzo(n, n), m = n / 2; x.fillStyle = '#4a4a4a'; x.fillRect(0, 0, n, n); x.filter = 'none'
  const trazo = k => { x.strokeStyle = `rgba(255,255,255,${k})`; x.fillStyle = `rgba(255,255,255,${k})` }, capa = (b, k) => { trazo(k); x.lineWidth = 9 + b; x.beginPath(); x.arc(m, m, 104, 0, 7); x.stroke(); x.lineWidth = b; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'
    x.textAlign = 'left'; x.font = `${persona.sello ? 92 : 158}px Rosarivo, Georgia, serif`; const q = x.measureText(persona.inicial), y = m + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2 + (persona.sello ? 36 : 0), a = m - (q.actualBoundingBoxRight - q.actualBoundingBoxLeft) / 2; if (b) x.strokeText(persona.inicial, a, y); x.fillText(persona.inicial, a, y) }
  for (const [b, k] of [[12, .1], [8, .14], [5, .2], [2, .3], [0, .5]]) capa(b, k)
  if (persona.sello) { const im = await imagen('sello.webp'); for (const [e, k] of [[1.12, .2], [1.07, .3], [1.03, .4], [1, .7]]) { x.globalAlpha = k; x.drawImage(im, m - 49 * e, 106 - 29 * e, 98 * e, 58 * e) } x.globalAlpha = 1 }
  const g = new THREE.BufferGeometry(), P = [], U = [], I = [], A = 72, R = 12, r0 = .138
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.28318, u = j / R, bor = 1 + .05 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5 + 2.2) + .025 * Math.sin(a * 9), r = r0 * u * (1 + (bor - 1) * u * u), h = u < .72 ? .026 : .026 + .016 * Math.sin((u - .72) / .28 * Math.PI) - Math.max(0, (u - .88) / .12) ** 2 * .026; P.push(Math.cos(a) * r, Math.sin(a) * r, h); U.push(.5 + Math.cos(a) * u * .56, .5 + Math.sin(a) * u * .56) }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals()
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#6d0f1f', roughness: .3, normalMap: normales(c, n), normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 1.5 })); o.castShadow = true; return o
}
const punta = (f, y0, y1, dentro = .0) => { const r = .06; f.moveTo(-W / 2 + dentro, y0); f.lineTo(-r, y1 + r * .74); f.quadraticCurveTo(0, y1 - r * .12, r, y1 + r * .74); f.lineTo(W / 2 - dentro, y0) }
export async function crearSobre() {
  await Promise.all(['64px "La Belle Aurore"', '64px Rosarivo'].map(f => document.fonts.load(f, persona.dedicatoria + persona.inicial))).catch(() => {})
  const [imPapel, tinta, madera, flor] = await Promise.all([imagen('texturas/papel.webp').catch(() => null), imagen('sobre.webp'), textura('texturas/madera.webp'), textura('prensada.webp', { repetir: false })])
  const atril = new THREE.Group(); atril.position.set(0, 1.34, -12); atril.rotation.x = -48 * Math.PI / 180
  const grupo = new THREE.Group(); grupo.position.set(0, -.01, .006); atril.add(grupo); const h = PX * H / W | 0
  // bolsillo con la dedicatoria
  const [cb, x] = lienzo(PX, h); papel(x, imPapel, PX, h); const X = u => u * PX, Y = v => v * h
  for (const [pts, c0, c1, gx] of [[[[0, 0], [.515, .54], [0, 1]], 'rgba(120,84,48,.05)', 'rgba(120,84,48,.17)', .5], [[[1, 0], [.485, .54], [1, 1]], 'rgba(120,84,48,.03)', 'rgba(120,84,48,.13)', .5]]) { const g = x.createLinearGradient(X(pts[0][0]), 0, X(gx), 0); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.fill() }
  x.save(); x.shadowColor = 'rgba(84,50,26,.5)'; x.shadowBlur = 13; x.shadowOffsetY = -3; x.beginPath(); x.moveTo(X(-.01), Y(1.01)); x.lineTo(X(.455), Y(.53)); x.quadraticCurveTo(X(.5), Y(.485), X(.545), Y(.53)); x.lineTo(X(1.01), Y(1.01)); x.closePath(); x.fillStyle = '#f3e7cf'; x.fill(); x.clip(); x.shadowColor = 'transparent'; papel(x, imPapel, PX, h, '#f6ecd6'); x.restore()
  x.strokeStyle = 'rgba(255,252,240,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, Y(1.0)); x.lineTo(X(.455), Y(.533)); x.quadraticCurveTo(X(.5), Y(.488), X(.545), Y(.533)); x.lineTo(PX, Y(1.0)); x.stroke()
  x.drawImage(tinta, 0, 0, PX, h)
  let t = 128; const partes = persona.dedicatoria.replace('tí', 't|í').split('|'), letra = () => { x.font = `${t}px "La Belle Aurore", cursive` }, anchos = () => partes.map(q => x.measureText(q).width), aire = .075 // un respiro para que el acento no toque la t
  letra(); t = Math.min(t, t * PX * .76 / anchos().reduce((u, v) => u + v)); letra(); const an = anchos(), total = an.reduce((u, v) => u + v) + aire * t * (partes.length - 1), escribe = (f, dx, dy) => { let u = -total / 2; partes.forEach((q, i) => { x[f](q, u + dx, dy); u += an[i] + aire * t }) }
  x.textAlign = 'left'; x.save(); x.translate(X(.5), Y(.9)); x.rotate(-.022); x.fillStyle = 'rgba(60,24,30,.28)'; escribe('fillText', 1.6, 1.8); x.fillStyle = '#35171f'; escribe('fillText', 0, 0); x.lineWidth = 1.5; x.strokeStyle = '#35171f'; escribe('strokeText', 0, 0); x.restore()
  const mate = (map, extra) => new THREE.MeshStandardMaterial({ map, roughness: .88, envMapIntensity: .8, color: '#fff6e6', ...extra }), fo = forro(), mF = mate(fo)
  const marco = new THREE.Shape(); const r = .018; marco.moveTo(-W / 2 + r, -H / 2); marco.lineTo(W / 2 - r, -H / 2); marco.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r); marco.lineTo(W / 2, H / 2); marco.lineTo(-W / 2, H / 2); marco.lineTo(-W / 2, -H / 2 + r); marco.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2)
  const dorso = new THREE.Mesh(placa(marco, 0), mF)
  const bol = new THREE.Shape(); bol.moveTo(-W / 2, H / 2 - .012); bol.lineTo(-.05, -.0); bol.quadraticCurveTo(0, -.036, .05, -.0); bol.lineTo(W / 2, H / 2 - .012); bol.lineTo(W / 2, -H / 2 + r); bol.quadraticCurveTo(W / 2, -H / 2, W / 2 - r, -H / 2); bol.lineTo(-W / 2 + r, -H / 2); bol.quadraticCurveTo(-W / 2, -H / 2, -W / 2, -H / 2 + r)
  const bolsillo = new THREE.Mesh(placa(bol, .013), mate(tex(cb)))
  // solapa con su bisagra arriba
  const [cs, xs] = lienzo(PX, h); papel(xs, imPapel, PX, h, '#f7edd8'); const gs = xs.createLinearGradient(0, 0, 0, h * .56); gs.addColorStop(0, 'rgba(150,110,64,.22)'); gs.addColorStop(.12, 'rgba(255,255,255,0)'); gs.addColorStop(1, 'rgba(140,100,58,.1)'); xs.fillStyle = gs; xs.fillRect(0, 0, PX, h)
  const sf = new THREE.Shape(); punta(sf, H / 2, -.075); const solapa = new THREE.Group(); solapa.position.set(0, H / 2, .0215); const g1 = placa(sf, 0, .004), g2 = new THREE.ShapeGeometry(sf, 14), uv = g2.attributes.uv, po = g2.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / W + .5, po.getY(i) / H + .5)
  g1.translate(0, -H / 2, .0025); g2.translate(0, -H / 2, -.0015); const cara = new THREE.Mesh(g1, mate(tex(cs))), rev = new THREE.Mesh(g2, mate(fo, { side: THREE.BackSide })); solapa.add(cara, rev)
  const sello = new THREE.Group(), cera = await lacre(); sello.add(cera)
  const prensada = new THREE.Mesh(new THREE.PlaneGeometry(.36, .36, 8, 8), new THREE.MeshStandardMaterial({ map: flor, alphaTest: .4, roughness: .95, color: persona.florTono || '#f4e9d4', side: THREE.DoubleSide, envMapIntensity: .7 })); { const p = prensada.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .02 * Math.hypot(p.getX(i), p.getY(i)) / .18); prensada.geometry.scale(1, -1, 1); prensada.geometry.computeVertexNormals(); prensada.material.side = THREE.DoubleSide } prensada.position.set(.55, .09, .034); prensada.rotation.z = -.35
  for (const o of [dorso, bolsillo, cara, rev, prensada, cera]) { o.castShadow = true; o.receiveShadow = true }
  grupo.add(dorso, bolsillo, solapa, sello, prensada)
  // madera de la portada: se disuelve cuando la cámara retrocede
  const veta = madera.clone(); veta.repeat.set(1, 1); veta.needsUpdate = true
  const gm = new THREE.PlaneGeometry(9, 11); { const u = gm.attributes.uv, p = gm.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getY(i) / 1.5, p.getX(i) / 1.5) }
  const tablero = new THREE.Mesh(gm, new THREE.MeshStandardMaterial({ map: veta, roughness: .5, color: '#b98f78', transparent: true, envMapIntensity: .5 })), uR = { value: 9 }; tablero.receiveShadow = true; tablero.renderOrder = 5; tablero.position.z = .1195; atril.add(tablero)
  tablero.material.onBeforeCompile = s => { s.uniforms.uR = uR; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <project_vertex>', '#include <project_vertex>\nvP = position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uR; varying vec2 vP;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ vec2 t = abs( fract( vP * vec2( .0, 1.25 ) + .18 ) - .5 ); gl_FragColor.rgb *= .62 + .38 * smoothstep( .0, .012, .5 - t.y ); gl_FragColor.a *= 1. - smoothstep( uR - 1., uR, length( vP * vec2( 1., .8 ) ) ); }') }
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.1), new THREE.ShadowMaterial({ color: '#1c0a06', opacity: .5 })); sombra.position.set(0, .08, .0068); sombra.receiveShadow = true; atril.add(sombra)
  const S = { atril, grupo, centro: new THREE.Vector3(0, 1.34, -12), normal: new THREE.Vector3(0, .743, .669), arriba: new THREE.Vector3(0, .669, -.743), W, H, sello: 0, solapa: 0,
    /** 0 = portada sobre la mesa de nogal; 1 = sobre el atril de la casa */
    despejar(k) { uR.value = k < .03 ? 9 - 6.7 * k / .03 : 2.3 * (1 - rampa(k, .03, .24)); tablero.visible = k < .24; const z = .12 * (1 - rampa(k, .16, .5)); grupo.position.z = .006 + z },
    ponSello(k) { S.sello = k; const a = rampa(k, 0, .45), b = rampa(k, .38, 1), y = -.03; sello.position.set(-.66 * b - .02 * a, y - .36 * b + .05 * Math.sin(b * Math.PI), .028 + .2 * Math.sin(Math.min(1, k * 1.08) * Math.PI) * (1 - .25 * b) - .018 * b); sello.rotation.set(-.5 * Math.sin(k * Math.PI), .35 * Math.sin(k * Math.PI), .16 * a + 1.3 * b) },
    ponSolapa(k) { S.solapa = k; const a = .035 * (1 - k) + 2.86 * k; solapa.rotation.x = -a; solapa.position.z = .0215 - .018 * rampa(k, .5, 1) } }
  S.ponSello(0); S.ponSolapa(0); S.despejar(0); return S
}
