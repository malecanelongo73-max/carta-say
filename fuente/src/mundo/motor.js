import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

// Revelado: un poco más de contraste y color, como película de 35 mm.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = AgXOutsetMatrix * color;', 'color = pow( max( vec3( 0. ), color ), vec3( 1.2 ) ); { float g = dot( color, vec3( .2126, .7152, .0722 ) ); color = g + 1.24 * ( color - g ); } color *= 1.045;\n\tcolor = AgXOutsetMatrix * color;')

const cargadorGLB = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cargadorTex = new THREE.TextureLoader(), guardados = new Map()
const una = (k, f) => { if (!guardados.has(k)) guardados.set(k, f().catch(e => { guardados.delete(k); throw e })); return guardados.get(k) }
export const glb = n => una('m/' + n, () => cargadorGLB.loadAsync(`recursos/${n}.glb`))
export const textura = (n, { repetir = true } = {}) => una('t/' + n, async () => {
  const t = await cargadorTex.loadAsync('recursos/' + n); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4; return t
})
export const suave = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const suaveAng = (a, b, k, dt) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * (1 - Math.exp(-k * dt)) }
export const facil = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const rampa = (x, a, b) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t) }

export class Motor {
  constructor(lienzo) {
    this.lienzo = lienzo
    const r = this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' })
    r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.26
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
    const tactil = matchMedia('(pointer: coarse)').matches
    this.tope = Math.min(devicePixelRatio || 1, tactil ? 1.75 : 2); this.escala = this.tope; this.lectura = false
    this.t = 0; this.vista = null; this.ritmo = []; this.fps = 60; this.ambiente = this.crearAmbiente()
    this.obs = new ResizeObserver(() => this.medir()); this.obs.observe(lienzo.parentElement)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.parar(); else this.andar() })
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.parar(); this.alPerder?.() })
    this.andar()
  }
  crearAmbiente() { // un cuarto cálido muy simple, solo para los reflejos del latón, el vidrio y el cabello
    const e = new THREE.Scene(), caja = new THREE.BoxGeometry(), pon = (c, i, p, s) => { const m = new THREE.Mesh(caja, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...s); e.add(m) }
    pon('#6b4634', .5, [0, 0, 0], [16, 8, 24]); pon('#f0dcc0', .8, [0, 3.95, 0], [15, .1, 23]); pon('#5a1c26', .5, [0, -3.95, 0], [5, .1, 23])
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) pon('#ffc98a', 15, [s * 7.6, 1.2, i * 4.6], [.3, 1.1, .8])
    pon('#ffe7c8', 9, [0, 3.7, 3], [3, .1, 3]); pon('#a9b6e0', 2.2, [0, 1, -11.8], [5, 5, .2])
    const g = new THREE.PMREMGenerator(this.r), t = g.fromScene(e, .035).texture; g.dispose(); return t
  }
  medir() {
    const p = this.lienzo.parentElement, w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight)
    this.w = w; this.h = h; this.r.setPixelRatio(this.lectura ? Math.min(.6, this.escala) : this.escala); this.r.setSize(w, h, false); this.vista?.medir?.(w, h, w / h); this.pintar()
  }
  leer(si) { if (this.lectura !== si) { this.lectura = si; this.ritmo = []; this.medir() } }
  mostrar(v) { this.vista = v; v.medir?.(this.w, this.h, this.w / this.h); this.ritmo = [] }
  andar() { if (!this.corre && !document.hidden) { this.corre = true; this.reloj = performance.now(); this.r.setAnimationLoop(() => this.cuadro()) } }
  parar() { this.corre = false; this.r.setAnimationLoop(null) }
  cuadro() {
    const a = performance.now(), real = (a - this.reloj) / 1000, dt = Math.min(.1, real)
    if (this.lectura && real < .031) return // mientras se lee bastan 30 cuadros
    this.reloj = a; this.t += dt; this.vista?.actualizar?.(dt, this.t); this.pintar(); if (!this.lectura) { this.ritmo.push(dt); if (this.ritmo.length >= 50) this.adaptar() }
  }
  adaptar() { // si el teléfono va justo, primero baja la resolución y luego las chispas
    const o = this.ritmo.sort((x, y) => x - y), m = o[o.length >> 1]; this.ritmo = []; this.fps = 1 / m; if (this.fijo) return
    if (this.previo && m > this.previo.m * .9) { this.escala = this.previo.e; this.fijo = true; this.medir(); return this.alAligerar?.() }
    if (m > 1 / 42 && this.escala > .85) { this.previo = { m, e: this.escala }; this.escala = Math.max(.8, this.escala * .8); this.medir(); this.alAligerar?.() } else this.previo = null
  }
  pintar() { if (this.vista?.escena) this.r.render(this.vista.escena, this.vista.camara) }
}
