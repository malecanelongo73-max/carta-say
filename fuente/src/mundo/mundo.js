import * as THREE from 'three'
import { glb, suave, facil, rampa, lim } from './motor.js'
import { vestirHorneado, vestirVivo, comun } from './materiales.js'
import { crearPlaza } from './plaza.js'
import { crearFigura } from './figura.js'
import { libre, ruta, despejarCamara } from './camino.js'
import { quieto } from '../util.js'
import puntos from './puntos.json'
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const INICIO = { x: 0, z: 1.5 }, PARADA = { x: -1.19, z: -11.76 }, SOBRE = v3(0, 1.34, -12)
function manchaLuz() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.35, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }
function resplandores(mapa) { // halos del pino, las velas, las lámparas y las brasas
  const P = [], T = [], C = [], pon = (p, tam, fase, c) => { P.push(...p); T.push(tam, fase); C.push(...c) }
  puntos.pino.forEach((p, i) => pon(p, .3, i * 1.7, [.5, .3, .13])); puntos.velas.forEach((p, i) => pon(p, .52, 100 + i, [.6, .34, .13])); puntos.apliques.forEach((p, i) => pon(p, 1.25, 200 + i, [.3, .18, .085])); pon(puntos.brasas, 1.7, 300, [.5, .16, .04])
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('tono', new THREE.Float32BufferAttribute(C, 3))
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: comun.uT, px: { value: 1 }, m: { value: mapa } },
    vertexShader: 'attribute vec2 dato; attribute vec3 tono; uniform float t, px; varying vec3 c; void main(){ float f = dato.y; float v = f < 99. ? .62 + .38 * sin( t * .9 + f ) : f < 199. ? .85 + .15 * sin( t * 7. + f * 5. ) * sin( t * 2.7 + f ) : f < 299. ? 1. : .72 + .28 * sin( t * 2.3 ) * sin( t * 1.1 + 1. ); c = tono * v; vec4 q = modelViewMatrix * vec4( position, 1. ); q.z += .09; gl_Position = projectionMatrix * q; gl_PointSize = dato.x * px / -q.z; }',
    fragmentShader: 'varying vec3 c; uniform sampler2D m; void main(){ gl_FragColor = vec4( c * texture2D( m, gl_PointCoord ).a, 1. ); }' })); o.frustumCulled = false; o.renderOrder = 6; return o }
function lumbre() { // resplandor irregular del horno sobre el piso
  const o = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: comun.uT }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a = atan( u.y, u.x + 1.05 ), r = length( vec2( u.x + 1.05, u.y ) ); float v = .66 + .2 * sin( t * 2.1 + a * 5. ) * sin( t * 1.3 - r * 3. ) + .16 * sin( t * 5.3 + a * 3. ); float k = smoothstep( 2., .2, r ) * smoothstep( 1., .4, abs( u.y ) ) * smoothstep( 1., .5, u.x ); gl_FragColor = vec4( vec3( 1., .36, .1 ) * .3 * k * v, 1. ); }' }))
  o.rotation.set(-Math.PI / 2, 0, 0); const g = new THREE.Group(); g.add(o); o.position.x = 1.7; g.position.set(2.0, .047, -4.75); g.rotation.y = Math.PI + 38 * Math.PI / 180; o.renderOrder = 3; return g }
function vapor() {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.34, .7); b.translate(0, .33, 0); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.setAttribute('lugar', new THREE.InstancedBufferAttribute(new Float32Array(puntos.vapor.flatMap((p, i) => [...p, i ? .55 : 1.3])), 4)); g.instanceCount = puntos.vapor.length
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: comun.uT }, vertexShader: 'attribute vec4 lugar; varying vec2 u; varying float f; void main(){ u = uv; f = lugar.x * 9.; vec4 m = modelViewMatrix * vec4( lugar.xyz, 1. ); m.xy += position.xy * lugar.w; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec2 u; varying float f; uniform float t; void main(){ float x = u.x - .5 + sin( u.y * 7. - t * 1.5 + f ) * .1 * u.y + sin( u.y * 13. - t * 2.3 + f ) * .045 * u.y; float k = smoothstep( .1 + .26 * u.y, 0., abs( x ) ) * smoothstep( 0., .16, u.y ) * pow( 1. - u.y, 1.3 ); k *= .6 + .4 * sin( u.y * 9. - t * 2. + f ); gl_FragColor = vec4( 1., .9, .78, k * .26 ); }' })); o.frustumCulled = false; o.renderOrder = 6; return o }
function polvo() { // solo se nota al cruzar la luz de una lámpara
  const n = 130, p = new Float32Array(n * 3), f = new Float32Array(n); for (let i = 0; i < n; i++) { const a = puntos.apliques[i % puntos.apliques.length]; p[i * 3] = a[0] * (.25 + Math.random() * .7); p[i * 3 + 1] = a[1] - 1.9 + Math.random() * 2.5; p[i * 3 + 2] = a[2] + (Math.random() - .5) * 2.4; f[i] = Math.random() * 6.28 }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('fase', new THREE.BufferAttribute(f, 1))
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: comun.uT, px: { value: 1 } }, vertexShader: 'attribute float fase; uniform float t, px; varying float a; void main(){ vec3 p = position; p.x += sin( t * .21 + fase ) * .35; p.y += sin( t * .17 + fase * 2. ) * .3; p.z += cos( t * .13 + fase ) * .4; vec4 m = modelViewMatrix * vec4( p, 1. ); a = ( .5 + .5 * sin( t * .6 + fase * 3. ) ) * smoothstep( .6, 2.5, -m.z ); gl_Position = projectionMatrix * m; gl_PointSize = .022 * px / -m.z; }', fragmentShader: 'varying float a; void main(){ float d = smoothstep( .5, .1, length( gl_PointCoord - .5 ) ); gl_FragColor = vec4( vec3( 1., .82, .58 ) * d * a * .34, 1. ); }' })); o.frustumCulled = false; o.renderOrder = 6; return o }

/** La escena completa. Primero existe el sobre (portada); la casa llega después por `cargar()`. */
export function crearMundo(motor, sobre) {
  const escena = new THREE.Scene(); escena.background = new THREE.Color('#0b0a18'); escena.environment = motor.ambiente; escena.environmentIntensity = .36
  const camara = new THREE.PerspectiveCamera(50, 1, .08, 320); escena.add(sobre.atril)
  const cieloLuz = new THREE.HemisphereLight('#ffe6c6', '#5a2a26', 1.3), sol = new THREE.DirectionalLight('#ffdcae', 2.5), contra = new THREE.DirectionalLight('#9db4ff', 1), caja = sol.shadow.camera; sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0005; escena.add(cieloLuz, sol, sol.target, contra, contra.target)
  const mapa = manchaLuz(), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, color: '#ffc27d', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 1.5, -12.25); halo.scale.set(3.1, 2.5, 1); escena.add(halo)
  const M = { escena, camara, sobre, listo: false, modo: 'portada', entrada: { x: 0, y: 0 }, camino: [], cercano: false, pausa: 0, libre: false, alLlegar: null, figura: null, plaza: null }
  const cam = { p: v3(), m: v3(), f: 50 }, de = { p: v3(), m: v3(), f: 50 }, meta = { p: v3(), m: v3(), f: 50 }, sg = { p: v3(0, 2.8, 6), m: v3(0, 1.3, -2), f: 50 }, a1 = v3(), a2 = v3(); let asp = 1, tq = 0, dura = 0, arco = 0, lado = 1, reloj = 0, dentro = false, resp = []
  const vert = () => asp < .85
  // ---- encuadres
  const encuadres = {
    portada() { const v = vert(), f = v ? 56 : 38, th = Math.tan(f * Math.PI / 360), d = Math.max(sobre.H / (v ? .4 : .6) / 2 / th, sobre.W / (v ? .88 : .56) / 2 / (th * asp)), baja = v ? .3 : .09; a1.copy(SOBRE).addScaledVector(sobre.normal, .1).addScaledVector(sobre.arriba, -baja); meta.m.copy(a1); const r = quieto.matches ? 0 : Math.sin(reloj * .35) * .012; meta.p.copy(a1).addScaledVector(sobre.normal, d * (1 + r)); meta.p.x += r * 3; meta.f = f },
    pasillo(dt, salto) { // detrás y un poco arriba; al detenerse gira a tres cuartos
      const p = M.figura.p, v = vert(), f = M.figura; let k = 3.3; const quieta = M.pausa > (M.cercano ? .35 : 1.5) && !M.saludando && !quieto.matches
      if (M.cercano && M.pausa > .35) { if (v) { meta.p.set(.5, 2.25, -4.8); meta.m.set(-.38, 1.62, -12); meta.f = 50 } else { meta.p.set(1.85, 2.15, -7.5); meta.m.set(-.12, 1.56, -12); meta.f = 42 } k = 2
        if (!M.fijaMirada) { f.meta = Math.abs(p.z + 12) < 1.3 && p.x < 0 ? .95 : Math.atan2(meta.p.x - p.x, meta.p.z - p.z) * .7 + (p.x < 0 ? .5 : -.5) } }
      else if (quieta) { const ver = s => { a2.set(p.x + s * 1.7, 2.15, p.z + (v ? 3.9 : 3.5)); despejarCamara(a2); return Math.abs(a2.x - p.x) * (Math.sign(a2.x - p.x) === s ? 1 : .2) }; if (ver(lado) < .9 && ver(-lado) > ver(lado)) lado = -lado; ver(lado); meta.p.copy(a2); meta.m.set(p.x - lado * (v ? .5 : .45), 1.42, p.z - 1.4); meta.f = v ? 52 : 44; k = 1.7; f.meta = Math.atan2(meta.p.x - p.x, meta.p.z - p.z) - lado * .42 }
      else { if (!quieta) lado = p.x > .25 ? -1 : p.x < -.25 ? 1 : lado; meta.p.set(p.x * .6, v ? 3.45 : 3.05, p.z + (v ? 4.9 : 4.6)); meta.m.set(p.x * .75, v ? 1.3 : 1.36, p.z - 3.2); meta.f = v ? 57 : 46 }
      despejarCamara(meta.p); if (quieto.matches) k = 30
      if (salto) { sg.p.copy(meta.p); sg.m.copy(meta.m); sg.f = meta.f } else for (const q of ['p', 'm']) for (const e of ['x', 'y', 'z']) sg[q][e] = suave(sg[q][e], meta[q][e], k, dt); if (!salto) sg.f = suave(sg.f, meta.f, 3, dt); meta.p.copy(sg.p); meta.m.copy(sg.m); meta.f = sg.f },
    sobre() { const v = vert(), f = v ? 50 : 38, th = Math.tan(f * Math.PI / 360), d = Math.max(1.5 / th / 1.4, sobre.W / .78 / 2 / (th * asp)); meta.m.copy(SOBRE).addScaledVector(sobre.arriba, .2); meta.p.copy(meta.m).addScaledVector(sobre.normal, d); meta.p.x += .34; meta.p.y = Math.min(4.4, meta.p.y - .35); meta.f = f },
    cielo() { const v = vert(), r = quieto.matches ? 0 : reloj; if (v) { meta.p.set(.2 + .05 * Math.sin(r * .2), 1.5, -5.05); meta.m.set(-.36, 2.1, -15); meta.f = 46 } else { meta.p.set(.7 + .06 * Math.sin(r * .2), 1.4, -7.3); meta.m.set(-.03, 2.66, -15); meta.f = 40 } } }
  M.encuadre = (n, seg = 0, alza = 0) => { M.modo = n; de.p.copy(cam.p); de.m.copy(cam.m); de.f = cam.f; tq = 0; dura = quieto.matches ? 0 : seg; arco = alza; if (n === 'pasillo') { encuadres.pasillo(0, true) } return new Promise(r => resp.push([dura, r])) }
  M.apurar = () => { tq = Math.max(tq, dura) }
  M.medir = (w, h, a) => { asp = a; camara.aspect = a; camara.updateProjectionMatrix() }
  // ---- la casa llega por partes
  M.cargar = async () => {
    const [casa, adornos, plaza, figura] = await Promise.all([glb('casa'), glb('adornos'), crearPlaza(motor, puntos), crearFigura()]), c = casa.scene, d = adornos.scene
    await Promise.all([vestirHorneado(c.getObjectByName('casco'), 'casco'), vestirHorneado(c.getObjectByName('muebles'), 'muebles'), vestirHorneado(d, 'adornos'), vestirVivo(c.getObjectByName('pantallas'), { sombra: false })])
    c.getObjectByName('cristales').traverse(o => { if (o.isMesh) { o.material = new THREE.MeshStandardMaterial({ color: '#f4e6d4', roughness: .06, transparent: true, opacity: .26, envMapIntensity: 2.6, depthWrite: false }); o.renderOrder = 4 } })
    const pisoS = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.ShadowMaterial({ color: '#1c0508', opacity: .42 })); pisoS.rotation.x = -Math.PI / 2; pisoS.receiveShadow = true; pisoS.renderOrder = 2
    const contacto = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.15), new THREE.MeshBasicMaterial({ map: mapa, color: '#120306', transparent: true, opacity: .8, depthWrite: false })); contacto.rotation.x = -Math.PI / 2; contacto.renderOrder = 3
    const brillos = resplandores(mapa), motas = polvo(); escena.add(c, d, plaza.grupo, figura.grupo, pisoS, contacto, brillos, lumbre(), vapor(), motas); figura.p.set(INICIO.x, 0, INICIO.z); figura.rumbo = 0
    Object.assign(M, { figura, plaza, pisoS, contacto, brillos, motas, listo: true }); plaza.fuegos.zona = zona; motor.alAligerar = () => { plaza.fuegos.detalle = Math.max(.5, plaza.fuegos.detalle - .25); plaza.fuegos.calma = 1.25 }
    await motor.r.compileAsync(escena, camara).catch(() => {})
  }
  // los fuegos siempre estallan en el pedazo de cielo que se alcanza a ver por el ventanal
  const zona = z => { const u = Math.random() * 2 - 1, w = Math.random(); a1.set(u * 2.0, 2.75 + w * 1.55 * Math.sqrt(1 - u * u * .8), -15).sub(camara.position); const q = (z - camara.position.z) / a1.z; return { x: camara.position.x + a1.x * q, y: lim(camara.position.y + a1.y * q, 9, 62) } }
  M.corona = () => { const v = vert(), l = [], n = v ? 15 : 18; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .2, z = -58 - (i % 3) * 7, u = Math.cos(a) * 2.15, w = 3.25 + Math.sin(a) * 1.25; a1.set(u, w, -15).sub(camara.position); const q = (z - camara.position.z) / a1.z; l.push({ x: camara.position.x + a1.x * q, y: Math.max(3, camara.position.y + a1.y * q), z, tam: v ? .55 : .6 }) } M.plaza.fuegos.corona(l, { lento: quieto.matches }); M.plaza.fuegos.pausa = 1.5 }
  // ---- caminar
  M.irA = (x, z, f) => { const p = M.figura.p; M.camino = ruta(p.x, p.z, x, z); M.alLlegar = f || null; M.fijaMirada = false; if (!M.camino.length) { M.alLlegar = null; f?.() } }
  M.irAlSobre = f => M.irA(PARADA.x, PARADA.z, () => { M.figura.meta = .95; f?.() }); M.cielo = v3(0, 3.42, -15)
  M.detener = () => { M.camino = []; M.alLlegar = null; M.entrada.x = M.entrada.y = 0 }
  const paso = dt => {
    const f = M.figura, p = f.p, e = Math.hypot(M.entrada.x, M.entrada.y); let dx = 0, dz = 0, fuerza = 0
    if (e > .12) { M.camino = []; M.alLlegar = null; fuerza = Math.min(1, e); dx = M.entrada.x / e; dz = -M.entrada.y / e }
    else while (M.camino.length) { const [x, z] = M.camino[0], d = Math.hypot(x - p.x, z - p.z); if (d < .05 || (M.camino.length > 1 && d < .16)) { M.camino.shift(); if (!M.camino.length) { const g = M.alLlegar; M.alLlegar = null; M.pausa = .3; g?.() } continue } dx = (x - p.x) / d; dz = (z - p.z) / d; fuerza = Math.min(1, .3 + d * 1.8); break }
    if (!fuerza) { M.pausa += dt; return } M.pausa = 0; M.movida = true
    const v = 2.6 * fuerza * dt, ox = p.x, oz = p.z, prueba = (x, z) => libre(x, z) && (p.x = x, p.z = z, true)
    prueba(p.x + dx * v, p.z + dz * v) || (Math.abs(dx) > .12 && prueba(p.x + dx * v, p.z)) || (Math.abs(dz) > .12 && prueba(p.x, p.z + dz * v)) || [.6, -.6, 1.1, -1.1].some(g => prueba(p.x + (dx * Math.cos(g) - dz * Math.sin(g)) * v, p.z + (dx * Math.sin(g) + dz * Math.cos(g)) * v))
    const m = Math.hypot(p.x - ox, p.z - oz); f.distancia = m; f.meta = Math.atan2(dx, dz)
    if (M.camino.length) { M.atorada = m < v * .2 ? (M.atorada || 0) + dt : 0; if (M.atorada > .7) { const [x, z] = M.camino.at(-1); M.atorada = 0; const g = M.alLlegar; M.camino.length > 1 ? M.irA(x, z, g) : M.detener() } }
  }
  // ---- tocar el piso o el sobre
  const rayo = new THREE.Raycaster(), nd = new THREE.Vector2(), suelo = new THREE.Plane(v3(0, 1, 0), 0), zonaSobre = new THREE.Box3(v3(-.95, .7, -12.75), v3(.95, 2.15, -11.25))
  M.tocar = (x, y) => { nd.set(x / motor.w * 2 - 1, 1 - y / motor.h * 2); rayo.setFromCamera(nd, camara); if (rayo.ray.intersectBox(zonaSobre, a1)) return 'sobre'; const q = rayo.ray.intersectPlane(suelo, a1); if (!q || q.distanceTo(camara.position) > 60) return null; return { x: lim(q.x, -2.55, 2.55), z: lim(q.z, -14.2, 3.4) } }
  // ---- cada cuadro
  M.actualizar = (dt, t) => {
    reloj = t; comun.uT.value = t; const F = M.figura
    if (M.listo) { if (M.libre) paso(dt); const c = M.libre && Math.hypot(F.p.x, F.p.z + 11.6) < 1.75; if (c !== M.cercano) { M.cercano = c; M.alAcercarse?.(c) } F.actualizar(dt); M.plaza.actualizar(dt) }
    encuadres[M.modo](dt); tq += dt; const k = dura ? facil(lim(tq / dura)) : 1; cam.p.lerpVectors(de.p, meta.p, k); cam.m.lerpVectors(de.m, meta.m, k); cam.f = de.f + (meta.f - de.f) * k; if (k < 1) cam.p.y = Math.min(4.6, cam.p.y + Math.sin(k * Math.PI) * arco); resp = resp.filter(([d, r]) => tq < d || (r(), false))
    if (M.disolver !== undefined) { M.disolver = k; sobre.despejar(k); if (k >= 1) M.disolver = undefined }
    camara.position.copy(cam.p); camara.fov = cam.f; camara.lookAt(cam.m); camara.updateProjectionMatrix()
    // luz viva: en el sobre durante la portada y la apertura, en la figura mientras camina
    const d = comun.uDestello.value, cerca = M.modo === 'portada' || (M.modo === 'sobre' && M.libre === false) || (M.disolver ?? 1) < .5
    if (cerca !== dentro) { dentro = cerca; Object.assign(caja, cerca ? { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .3, far: 8 } : { left: -2.5, right: 2.5, top: 3.3, bottom: -2.5, near: .5, far: 14 }); caja.updateProjectionMatrix(); sol.shadow.normalBias = cerca ? .004 : .02 }
    if (cerca) { sol.target.position.copy(SOBRE); sol.position.copy(SOBRE).addScaledVector(sobre.normal, 2.5).addScaledVector(sobre.arriba, 1.7); sol.position.x -= 2.3; sol.intensity = 3.9; cieloLuz.intensity = 1.35 }
    else if (F) { const p = F.p, q = M.cercano || !M.libre && M.modo !== 'pasillo' ? .45 : 0; sol.target.position.set(p.x * (1 - q), .7, p.z); sol.position.set(p.x + 1.7, 6.2, p.z + 3.5); sol.intensity = 2.7; cieloLuz.intensity = 1.3 }
    sol.target.updateMatrixWorld()
    if (M.listo) { const p = F.p, px = motor.r.getPixelRatio() * motor.h * .5 / Math.tan(camara.fov * Math.PI / 360); contra.position.set(p.x * .5, 4.2, p.z - 6); contra.target.position.set(p.x, 1.2, p.z); contra.target.updateMatrixWorld(); contra.color.setRGB(.5 + d.r, .56 + d.g, .8 + d.b * .6); contra.intensity = .9 + 1.6 * Math.max(d.r, d.g, d.b) * rampa(-p.z, -2, 11)
      M.pisoS.position.set(p.x, Math.abs(p.x) < 1.3 && p.z < 4.2 && p.z > -13.4 ? .042 : .014, p.z); M.contacto.position.set(p.x, M.pisoS.position.y + .004, p.z + .03); M.brillos.material.uniforms.px.value = M.motas.material.uniforms.px.value = px; M.motas.visible = !quieto.matches; halo.material.opacity = rampa(cam.p.z, -10.6, -7) * (.34 + .05 * Math.sin(t * 1.1)) * (M.modo === 'portada' ? 0 : 1) }
  }
  M.proyectar = v => { const q = v.clone().project(camara); return { x: (q.x * .5 + .5) * motor.w, y: (-q.y * .5 + .5) * motor.h } }
  encuadres.portada(); cam.p.copy(meta.p); cam.m.copy(meta.m); cam.f = meta.f; return M
}
