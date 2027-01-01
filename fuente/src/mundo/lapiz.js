import * as THREE from 'three'
import { textura } from './motor.js'
// Acabado de lápiz de color para la figura: trazos, grano de papel, contorno irregular y cara dibujada.
/** Lo que la cara sabe hacer: mirar, parpadear y sonreír. */
export const gesto = { uMirada: { value: new THREE.Vector2() }, uParpado: { value: 0 }, uRisa: { value: 0 } }
/** Luz pareja que aclara los tonos, como papel iluminado. */
export const papel = { uPapel: { value: new THREE.Color(1, .84, .68) }, uPlano: { value: .5 }, uTono: { value: new THREE.Vector2(1.14, 1.04) } }
const TRAZO = { piel: [.055, .05, .0], pelo: [.34, .12, .34], tela: [.15, .13, .2], bordado: [.1, .1, .1], cara: [.03, .03, 0] } // fuerza del trazo, del grano y de los raspones
const comunes = /* glsl */`
uniform sampler2D uLapiz; uniform vec3 uPapel; uniform float uPlano; uniform vec2 uTono; varying vec2 vLap;`
const vertice = s => s.replace('#include <common>', '#include <common>\nvarying vec2 vLap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLap = uv * 10.;')
function material(n, lapiz, mapa) {
  const [a, b, c] = TRAZO[n] || TRAZO.tela, m = new THREE.MeshStandardMaterial({ name: n, roughness: 1, metalness: 0, vertexColors: !mapa, side: n === 'bordado' ? THREE.DoubleSide : THREE.FrontSide })
  if (n === 'bordado') { m.map = mapa; m.alphaTest = .35 } if (n === 'cara') { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2 }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLapiz: { value: lapiz }, ...papel, ...(n === 'cara' && { uCara: { value: mapa }, ...gesto }) }); s.vertexShader = vertice(s.vertexShader)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + comunes + (n === 'cara' ? /* glsl */`
uniform sampler2D uCara; uniform vec2 uMirada; uniform float uParpado, uRisa;
vec4 dibujo( vec2 p, vec2 celda ) { return texture2D( uCara, ( clamp( p, .004, .996 ) + celda ) * .5 ); }
vec4 sobre( vec4 a, vec4 b ) { return a + b * ( 1. - a.a ); }` : '')).replace('#include <color_fragment>', `#include <color_fragment>${n === 'cara' ? /* glsl */`
{ vec2 p = vLap * .1; float ojos = step( p.y, .79 ); vec4 abierto = dibujo( p, vec2( 0. ) ), cerrado = dibujo( p, vec2( 1. ) ), iris = dibujo( p - uMirada, vec2( 1., 0. ) ), linea = dibujo( p, vec2( 0., 1. ) );
  vec4 q = mix( abierto, cerrado, mix( uRisa, uParpado, ojos ) ); float ver = ( 1. - uParpado ) * ojos; q = sobre( iris * smoothstep( .965, .995, abierto.a ) * ver, q ); q = sobre( linea * ver, q );
  diffuseColor = vec4( pow( q.rgb / max( q.a, .004 ), vec3( 2.2 ) ), q.a ); }` : ''}
{ vec3 t = texture2D( uLapiz, vLap * ${n === 'pelo' ? 'vec2( 1.5, .8 )' : 'vec2( 1. )'} ).rgb; float tr = ( t.r - .5 ) * 2., gr = ( t.g - .5 ) * 2.;
  diffuseColor.rgb *= 1. + tr * ${a.toFixed(3)} + gr * ${b.toFixed(3)}; ${n === 'pelo' ? 'float heb = texture2D( uLapiz, vLap * vec2( 2.6, .26 ) + .37 ).r; diffuseColor.rgb *= 1. - .42 * smoothstep( .58, .74, heb );' : ''} float osc = 1. - smoothstep( .0, .35, dot( diffuseColor.rgb, vec3( .33 ) ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .78, .68, .58 ), t.b * ${c.toFixed(3)} * ( .35 + .65 * osc ) ); }`)
      .replace('#include <opaque_fragment>', /* glsl */`
{ float bo = 1. - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ); vec3 borde = mix( vec3( 1. ), ${n === 'piel' || n === 'cara' ? 'vec3( .93, .7, .63 )' : 'vec3( .74, .7, .7 )'}, bo * bo * ${n === 'cara' ? '.0' : '.9'} );
  outgoingLight = mix( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, diffuseColor.rgb * uPapel, uPlano ) * borde; float gri = dot( outgoingLight, vec3( .3, .6, .1 ) ); outgoingLight = pow( max( vec3( 0. ), gri + uTono.y * ( outgoingLight - gri ) ), vec3( uTono.x ) ); }
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'lapiz-' + n; return m
}
/** Contorno: la misma pieza un poco más grande, en tinta y con el trazo interrumpido. */
function contorno(n, lapiz) {
  const m = new THREE.MeshBasicMaterial({ name: 'contorno', vertexColors: n !== 'bordado', side: THREE.BackSide })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLapiz: { value: lapiz }, ...papel }); s.vertexShader = vertice(s.vertexShader).replace('#include <common>', '#include <common>\nuniform sampler2D uLapiz;').replace('#include <project_vertex>', /* glsl */`
vec4 mvPosition = modelViewMatrix * vec4( transformed, 1. ); float pulso = .55 + .9 * texture2D( uLapiz, vLap * .23 ).g;
mvPosition.xyz += normalize( normalMatrix * normal ) * clamp( - mvPosition.z * .0008, .0022, .0066 ) * pulso; gl_Position = projectionMatrix * mvPosition;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + comunes).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
if ( texture2D( uLapiz, vLap * vec2( .9, .62 ) ).r < ${n === 'piel' ? '.3' : '.39'} ) discard;
diffuseColor.rgb = mix( diffuseColor.rgb * .22, vec3( .034, .02, .019 ), .6 ) * uPapel;`)
  }
  m.customProgramCacheKey = () => 'contorno-' + (n === 'piel' ? 'p' : n === 'bordado' ? 'b' : 't'); return m
}
export async function vestirLapiz(raiz, ruta = { cara: 'cara.webp', bordado: 'bordado.webp' }) {
  const lapiz = await textura('lapiz.webp'), lista = []; if (lapiz.colorSpace !== THREE.NoColorSpace) { lapiz.colorSpace = THREE.NoColorSpace; lapiz.needsUpdate = true } raiz.traverse(o => { if (o.isMesh) lista.push(o) }); const hechos = new Map()
  const dar = (k, f) => { if (!hechos.has(k)) hechos.set(k, f()); return hechos.get(k) }
  for (const o of lista) {
    const n = o.material.name; if (n === 'tinta') { o.material = dar('tinta', () => { const m = new THREE.MeshBasicMaterial({ name: n, vertexColors: true }); m.onBeforeCompile = s => { Object.assign(s.uniforms, papel); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPapel;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uPapel;') }; return m }); continue }
    let mapa = null; if (n === 'cara') { mapa = await textura(ruta.cara, { repetir: false }); if (!mapa.premultiplyAlpha) { mapa.premultiplyAlpha = true; mapa.colorSpace = THREE.NoColorSpace; mapa.needsUpdate = true } } if (n === 'bordado') mapa = await textura(ruta.bordado, { repetir: false })
    o.material = dar(n, () => material(n, lapiz, mapa)); if (n === 'cara') { o.renderOrder = 1; continue } o.castShadow = true
    if (n === 'bordado' && !o.userData.borde) continue
    const c = new THREE.Mesh(o.geometry, dar('c-' + n, () => contorno(n, lapiz))); c.name = 'contorno'; c.matrixAutoUpdate = false; o.add(c)
  }
}
