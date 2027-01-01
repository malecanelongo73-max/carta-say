import * as THREE from 'three'
import { textura } from './motor.js'
import escalas from './luz.json'

// Rugosidad y metal según el nombre que trae cada pieza.
const TIPOS = { metal: [.3, 1], brillo: [.24, 0], satin: [.5, 0], mate: [.9, 0], nogal: [.42, 0], lambrin: [.46, 0], duela: [.36, 0], tapiz: [.92, 0], alfombra: [1, 0], papel: [.9, 0], ladrillo: [.95, 0], roble: [.5, 0], camino: [.95, 0], lamina: [.75, 0], bordado: [.85, 0] }
const MAPAS = { nogal: 'madera', lambrin: 'madera', duela: 'duela', tapiz: 'tapiz', alfombra: 'alfombra', papel: 'papel', ladrillo: 'ladrillo', roble: 'roble', camino: 'camino', lamina: 'lamina' }
const EMISIVOS = { pantalla: ['#ffd6a1', 2.4], foco: ['#ffc987', 3.1], flama: ['#ffc36b', 3.4], brasa: ['#ff6a1e', 2.3] }
/** Destello que llega de los fuegos y reloj compartido por todos los materiales. */
export const comun = { uDestello: { value: new THREE.Color(0, 0, 0) }, uT: { value: 0 }, uRespira: { value: 1 } }

const sinLuces = THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_(SUN|DIR|POINT|SPOT|RECT_AREA|HEMI)_LIGHTS > 0/g, '0 > 1')
const mapa = /* glsl */`
#if defined( RE_IndirectDiffuse )
  #ifdef USE_LIGHTMAP
    vec3 luzFija = texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;
  #else
    vec3 luzFija = vLuz * vLuz * uLuz;
  #endif
  vec3 haciaV = normalize( vec3( 0., 3.4, -19. ) - vMundo ), normalM = inverseTransformDirection( geometryNormal, viewMatrix );
  float cercaV = exp( -max( 0., vMundo.z + 15. ) * .15 );
  irradiance = luzFija + mix( vec3( dot( uDestello, vec3( .33 ) ) ), uDestello, .7 ) * vec3( 1.1, .92, .74 ) * cercaV * ( .1 + 1.3 * max( 0., dot( normalM, haciaV ) ) );
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp( dot( luzFija, vec3( .3, .5, .2 ) ) * .55, .5 * metalnessFactor, 1.6 );
  vec3 rebote = inverseTransformDirection( reflect( -geometryViewDir, geometryNormal ), viewMatrix );
  radiance += uDestello * smoothstep( .62, 1., dot( rebote, haciaV ) ) * cercaV * ( 1. - material.roughness ) * 5.;
#endif`
/** Material con la luz ya horneada (en mapa o por vértice); las luces vivas solo tocan a la figura y al sobre. */
function horneado(p, luz, intensidad) {
  const m = new THREE.MeshStandardMaterial(luz ? { ...p, lightMap: luz, lightMapIntensity: intensidad } : p)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uDestello: comun.uDestello, uLuz: { value: intensidad } })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo;${luz ? '' : '\nattribute vec3 _luz; varying vec3 vLuz;'}`).replace('#include <project_vertex>', `#include <project_vertex>\nvMundo = ( modelMatrix * vec4( transformed, 1. ) ).xyz;${luz ? '' : ' vLuz = _luz;'}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uDestello; uniform float uLuz; varying vec3 vMundo;${luz ? '' : ' varying vec3 vLuz;'}`).replace('#include <lights_fragment_begin>', sinLuces + '\nirradiance = vec3( 0. );').replace('#include <lights_fragment_maps>', mapa)
  }
  m.customProgramCacheKey = () => 'horneado' + (luz ? 1 : 0)
  return m
}
export async function vestirHorneado(raiz, nombre) {
  let luz0 = null, luz1 = null
  if (nombre !== 'adornos') { luz0 = await textura(`luz/${nombre}.webp`, { repetir: false }); luz0.generateMipmaps = false; luz0.minFilter = THREE.LinearFilter; luz0.anisotropy = 1; luz1 = luz0.clone(); luz1.channel = 1; luz1.needsUpdate = true }
  const cache = new Map(), lista = []; raiz.traverse(o => { if (o.isMesh) lista.push(o) })
  await Promise.all(lista.map(async o => {
    const n = o.material.name; if (EMISIVOS[n]) { o.material = emisivo(n); return }
    if (!cache.has(n)) cache.set(n, (async () => { const [roughness, metalness] = TIPOS[n] || TIPOS.mate
      return horneado({ name: n, roughness, metalness, vertexColors: !!o.geometry.attributes.color, map: MAPAS[n] ? await textura(`texturas/${MAPAS[n]}.webp`) : null, color: n === 'lambrin' ? '#ffe9d2' : '#ffffff' }, luz0 && (o.geometry.attributes.uv1 ? luz1 : luz0), Math.PI * escalas[nombre]) })())
    o.material = await cache.get(n); o.matrixAutoUpdate = false; o.updateMatrix()
  }))
}
const emis = new Map()
/** Focos, velas y brasas: brillan por sí mismos y respiran despacio, cada uno a su tiempo. */
export function emisivo(n) {
  if (emis.has(n)) return emis.get(n)
  const [c, i] = EMISIVOS[n], m = new THREE.MeshBasicMaterial({ name: n, color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide, vertexColors: false }); emis.set(n, m)
  const vida = { foco: '.74 + .26 * sin( uT * .9 + fase * 17. )', flama: '.9 + .1 * sin( uT * 7. + fase * 9. ) * sin( uT * 3.1 + fase * 5. )', brasa: '.62 + .38 * sin( uT * 1.7 + fase * 21. ) * sin( uT * .83 + fase * 13. )', pantalla: '1.' }[n]
  m.onBeforeCompile = s => { s.uniforms.uT = comun.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vVida;').replace('#include <project_vertex>', `${n === 'flama' ? 'transformed.x += sin( uT * 5. + transformed.z * 4. ) * .012;' : ''}\n#include <project_vertex>\nvec3 lugar = floor( ( modelMatrix * vec4( transformed, 1. ) ).xyz * 5. ); float fase = fract( sin( dot( lugar, vec3( 12.99, 78.23, 37.7 ) ) ) * 4375.5 ); vVida = ${vida};`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vVida;').replace('#include <opaque_fragment>', 'outgoingLight *= vVida;\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'emis' + n; return m
}
const vivos = new Map()
/** Piezas con luz en vivo. Las telas mates llevan una trama muy fina que solo se nota de cerca. */
export function vivo(n, color) {
  const k = n + (color ? 'c' : ''); if (vivos.has(k)) return vivos.get(k)
  const [roughness, metalness] = TIPOS[n] || TIPOS.mate, m = new THREE.MeshStandardMaterial({ name: n, roughness, metalness, vertexColors: color }); vivos.set(k, m)
  if (n === 'mate') { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTela;').replace('#include <project_vertex>', '#include <project_vertex>\nvTela = transformed;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTela;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vTela * 190.; float lejos = clamp( 1.3 - length( fwidth( q ) ) * .5, 0., 1. ); float h1 = sin( q.y + sin( ( q.x + q.z ) * .5 ) * 1.2 ), h2 = sin( ( q.x + q.z ) * 1. ); diffuseColor.rgb *= 1. + lejos * ( .085 * h1 * h2 - .03 ); }`) }; m.customProgramCacheKey = () => 'tela' }
  return m
}
export async function vestirVivo(raiz, { sombra = true } = {}) {
  const lista = []; raiz.traverse(o => { if (o.isMesh) lista.push(o) })
  await Promise.all(lista.map(async o => {
    const n = o.material.name; o.castShadow = sombra; if (EMISIVOS[n]) { o.material = emisivo(n); o.castShadow = false; return }
    const m = vivo(n, !!o.geometry.attributes.color)
    if (n === 'bordado' && !m.map) { m.map = await textura('bordado.webp', { repetir: false }); m.alphaTest = .35; m.needsUpdate = true }
    o.material = m
  }))
}
