import * as THREE from 'three'
// Fuegos artificiales resueltos en la tarjeta gráfica: cada chispa conoce su origen, su impulso y su hora.
const DORADO = [1, .6, .2], ROSA = [1, .36, .48], MARFIL = [1, .84, .62], az = (a = 0, b = 1) => a + (b - a) * Math.random()
const TONOS = [DORADO, ROSA, MARFIL, DORADO]
export class Fuegos {
  constructor(n = 14000) {
    this.n = n; this.i = 0; this.t = 0; this.flashes = []; this.espera = .6; this.calma = 1; this.detalle = 1; this.pausa = 0
    const g = this.g = new THREE.BufferGeometry(), at = (k, d) => { const a = new THREE.BufferAttribute(new Float32Array(n * d), d); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array }
    this.o = at('position', 3); this.v = at('impulso', 3); this.h = at('hora', 4); this.c = at('tono', 3); this.h.fill(-99)
    this.puntos = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: `attribute vec3 impulso, tono; attribute vec4 hora; uniform float t, px; varying vec3 c; varying float humo;
        void main(){ float e = t - hora.x, u = e / hora.y; humo = step( 900., hora.z ); if( u <= 0. || u >= 1. ){ gl_Position = vec4( 2., 2., 2., 1. ); gl_PointSize = 0.; return; }
          float k = mix( 1.25, .9, humo ), f = ( 1. - exp( -k * e ) ) / k; vec3 p = position + impulso * f; p.y -= hora.w * ( e - f ) / k;
          float vida = mix( pow( 1. - u, 1.25 ) * ( .8 + .2 * sin( e * 31. + hora.x * 90. ) * step( .55, u ) ), smoothstep( 0., .25, u ) * ( 1. - u ), humo );
          c = tono * vida; vec4 m = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = min( 420., hora.z * px / -m.z * mix( 1., .5 + u, humo ) ); }`,
      fragmentShader: 'varying vec3 c; varying float humo; void main(){ float d = length( gl_PointCoord - .5 ), k = smoothstep( .5, 0., d ); k = mix( k * k * 1.8, k * .9, humo ); gl_FragColor = vec4( c * k, 1. ); }' }))
    this.puntos.frustumCulled = false; this.puntos.renderOrder = -6
  }
  pon(x, y, z, vx, vy, vz, hora, dura, tam, peso, r, g, b) { const i = this.i = (this.i + 1) % this.n, k = i * 3, q = i * 4; this.o[k] = x; this.o[k + 1] = y; this.o[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.h[q] = hora; this.h[q + 1] = dura; this.h[q + 2] = tam; this.h[q + 3] = peso; this.c[k] = r; this.c[k + 1] = g; this.c[k + 2] = b }
  /** Un cohete que sube y estalla en (x, y, z). `subida` en segundos; 0 = estalla de inmediato. */
  cohete(x, y, z, { subida = 1.15, tono, tam = 1, tipo } = {}) {
    const t = this.t, c = tono || TONOS[Math.random() * 4 | 0], d = -z / 62, T = t + subida; tipo ??= ['esfera', 'esfera', 'sauce', 'anillo'][Math.random() * 4 | 0]
    if (subida) for (let j = 0; j < 16; j++) { const q = t + j * .035, alto = y + 1; this.pon(x + az(-.1, .1), 0, z, 0, alto * 1.25 / (1 - Math.exp(-1.25 * subida)), 0, q, subida - .03 + j * .018, (420 - j * 16) * d, 0, c[0] * (.9 - j * .05), c[1] * (.8 - j * .045), c[2] * (.7 - j * .04)) }
    const n = Math.round((tipo === 'anillo' ? 44 : tipo === 'sauce' ? 54 : 74) * this.detalle * (tam < .8 ? .7 : 1)), estela = tipo === 'sauce' ? 12 : 8, v = (tipo === 'sauce' ? 9.5 : 13) * tam * d * az(.9, 1.15), dura = (tipo === 'sauce' ? 3.1 : 2.2) * az(.9, 1.1), c2 = Math.random() < .35 ? MARFIL : c, giro = az(0, 3), incl = az(-.5, .5)
    for (let i = 0; i < n; i++) {
      let a = i * 2.39996, u = Math.acos(1 - 2 * (i + .5) / n), vx, vy, vz; if (tipo === 'anillo') { a = i / n * 6.2832; vx = Math.cos(a); vy = Math.sin(a) * Math.cos(incl); vz = Math.sin(a) * Math.sin(incl); [vx, vy] = [vx * Math.cos(giro) - vy * Math.sin(giro) * .6, vx * Math.sin(giro) * .6 + vy] } else { vx = Math.sin(u) * Math.cos(a); vy = Math.cos(u); vz = Math.sin(u) * Math.sin(a) }
      const s = v * az(.9, 1.06), w = i % 3 ? c : c2; for (let j = 0; j < estela; j++) { const q = j / estela, b = j ? .8 * (1 - q) ** 1.2 : 1.7; this.pon(x, y, z, vx * s, vy * s + 1.2 * d, vz * s, T + j * (tipo === 'sauce' ? .05 : .034), dura * (1 - q * .25), (j ? 620 - q * 300 : 900) * d, tipo === 'sauce' ? 3.4 * d : 2.1 * d, w[0] * b, w[1] * b, w[2] * b) } }
    this.pon(x, y, z, 0, 0, 0, T, .42, 7000 * tam * d, 0, c[0] * .6, c[1] * .6, c[2] * .6)
    for (let j = 0; j < 3; j++) this.pon(x + az(-3, 3) * d, y + az(-2, 2) * d, z, az(-1, 1), .5, 0, T + .2, 4.6, 5200 * d * tam, .15, .022 + c[0] * .03, .02 + c[1] * .026, .028 + c[2] * .026)
    this.flashes.push({ t: T, c, f: tam * Math.min(1, 62 / -z) }); for (const k in this.g.attributes) this.g.attributes[k].needsUpdate = true
  }
  /** Corona de estallidos en las posiciones dadas. */
  corona(lugares, { lento } = {}) { lugares.forEach((p, i) => this.cohete(p.x, p.y, p.z, { subida: 0.02 + (lento ? .16 : .045) * i, tono: TONOS[i % 3], tam: p.tam ?? .8, tipo: i % 4 === 3 ? 'sauce' : 'esfera' })); this.pausa = 1.1 }
  actualizar(dt, destello) {
    this.t += dt; const t = this.t; this.puntos.material.uniforms.t.value = t
    if ((this.pausa -= dt) < 0 && (this.espera -= dt) < 0 && this.zona) { const z = -az(44, 100), p = this.zona(z); this.cohete(p.x, p.y, z, { tam: az(.75, 1.15) }); this.espera = az(.7, 1.7) * this.calma }
    let r = 0, g = 0, b = 0; this.flashes = this.flashes.filter(q => { const e = t - q.t; if (e > 4) return false; if (e > 0) { if (!q.sono) { q.sono = true; this.alEstallar?.(q.f) } const k = (1 - Math.exp(-e * 9)) * Math.exp(-e * 1.55) * q.f; r += q.c[0] * k; g += q.c[1] * k; b += q.c[2] * k } return true })
    const m = Math.max(r, g, b), q = m > 1 ? (1 + Math.log(m) * .35) / m : 1; destello.r += (r * q - destello.r) * (1 - Math.exp(-8 * dt)); destello.g += (g * q - destello.g) * (1 - Math.exp(-8 * dt)); destello.b += (b * q - destello.b) * (1 - Math.exp(-8 * dt))
  }
}
