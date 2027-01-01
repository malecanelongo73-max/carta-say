import * as THREE from 'three'
import { textura } from './motor.js'
import { comun } from './materiales.js'
import { Fuegos } from './fuegos.js'
// Lo que se ve del otro lado del vidrio: cielo, cerros, templo, portales y grupos de gente fuera de foco.
export const VENTANAL = -15, AV = 2.5, ZV = 2.28
let s = 5; const az = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * s / 2147483647 }
const plano = (w, h, m, p, orden) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(...p); o.renderOrder = orden; o.matrixAutoUpdate = false; o.updateMatrix(); return o }
const UV = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }'
const cielo = () => plano(420, 220, new THREE.ShaderMaterial({ depthWrite: false, uniforms: { d: comun.uDestello, t: comun.uT }, vertexShader: UV, fragmentShader: `varying vec2 u; uniform vec3 d; uniform float t; float al( vec2 p ){ return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5 ); }
  void main(){ float y = clamp( ( u.y - .5 ) * 3.2, 0., 1. ); vec3 c = mix( vec3( .062, .034, .066 ), vec3( .007, .011, .045 ), pow( y, .45 ) ); c += d * vec3( .05, .036, .04 ) * ( 1. - y * .7 ); vec2 q = u * vec2( 210., 110. ), i = floor( q ); float a = al( i ); vec2 f = fract( q ) - .5 - ( vec2( al( i + 7. ), al( i + 3. ) ) - .5 ) * .6; c += vec3( .8, .82, 1. ) * step( .93, a ) * smoothstep( .09, .0, length( f ) ) * ( .5 + .3 * sin( t * .7 + a * 90. ) ) * y; gl_FragColor = vec4( c, 1. ); #include <colorspace_fragment>
  }`.replace('#include <colorspace_fragment>', '\n#include <colorspace_fragment>\n') }), [0, 20, -128], -12)
const lamina = (mapa, w, h, y, z, orden, luz, veces) => plano(w, h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: mapa }, d: comun.uDestello, k: { value: luz }, n: { value: veces } }, vertexShader: UV, fragmentShader: 'varying vec2 u; uniform sampler2D m; uniform vec3 d; uniform float k, n; void main(){ vec4 c = texture2D( m, vec2( ( u.x - .5 ) * n + .5, 1. - u.y ) ); c.a *= smoothstep( 0., .06, u.x ) * smoothstep( 1., .94, u.x ); gl_FragColor = vec4( c.rgb * ( k + d * .55 ), c.a );\n#include <colorspace_fragment>\n}' }), [0, y + h / 2, z], orden)
function gente() { // cada quien se dibuja con formas suaves; así el desenfoque no cuesta nada
  const filas = [[-43, 20, 24], [-37, 20, 20], [-31.5, 18, 15], [-26.5, 15, 11.5], [-22.5, 11, 8.6], [-19.6, 7, 6.4]], R = []
  for (const [z, n, an] of filas) for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * an + az(-.5, .5), par = az() < .3; R.push([x, z + az(-.8, .8), par ? 1 : 0, az(0, 6.3), az(.9, 1.1)]); if (par) { R.push([x + .78, R.at(-1)[1] + .02, -1, R.at(-1)[3], az(.88, 1.06)]) } }
  R.sort((a, b) => a[1] - b[1]); const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2.6, 3.1); b.translate(0, 1.55, 0); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.instanceCount = R.length
  const ropa = ['#7c2331', '#d9a45a', '#e8d3b0', '#3f4f76', '#8d5566', '#456152', '#b3553e', '#5a3d57', '#c7b6a8', '#2f3350'], piel = ['#c98f68', '#a86f4c', '#dcae88', '#8f5a3c'], c = new THREE.Color(), L = [], D = [], A = [], B = []
  for (const r of R) { L.push(r[0], -.12, r[1], r[4]); D.push(r[2], r[3], az(), az()); c.set(ropa[az(0, 10) | 0]); A.push(c.r, c.g, c.b); c.set(piel[az(0, 4) | 0]); B.push(c.r, c.g, c.b) }
  const ia = (n, a, d) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), d)); ia('lugar', L, 4); ia('modo', D, 4); ia('ropa', A, 3); ia('piel', B, 3)
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: comun.uT, d: comun.uDestello, fiesta: { value: 0 } },
    vertexShader: `attribute vec4 lugar, modo; attribute vec3 ropa, piel; uniform float t, fiesta; varying vec2 q; varying vec3 cr, cp; varying vec4 mo; varying float alza, abr, borr, hondo;
      void main(){ cr = ropa; cp = piel; mo = modo; float f = modo.y, w = .8 + modo.z * .7; alza = clamp( smoothstep( .1, .9, sin( t * w * .8 + f ) ) * step( .25, modo.w ) + fiesta * ( .75 + .25 * sin( t * 5. + f * 3. ) ), 0., 1. );
        abr = modo.x * smoothstep( -.25, .55, sin( t * .42 + f ) ) * ( 1. - fiesta * .55 ); alza *= 1. - abs( abr ); borr = mix( .05, .105, smoothstep( -19., -42., lugar.z ) ); hondo = smoothstep( -17., -44., lugar.z );
        vec3 p = position * lugar.w; q = position.xy; p.x += abr * .17 + sin( t * .6 * w + f ) * .05; p.y += abs( sin( t * ( 2.2 + fiesta * 3. ) * w + f ) ) * ( .03 + .11 * fiesta ) * ( 1. - abs( abr ) ); gl_Position = projectionMatrix * modelViewMatrix * vec4( p + lugar.xyz, 1. ); }`,
    fragmentShader: `uniform vec3 d; uniform float t; varying vec2 q; varying vec3 cr, cp; varying vec4 mo; varying float alza, abr, borr, hondo;
      float cap( vec2 p, vec2 a, vec2 b, float r ){ vec2 u = p - a, v = b - a; return length( u - v * clamp( dot( u, v ) / dot( v, v ), 0., 1. ) ) - r; }
      void main(){ vec2 p = q; float s = sin( t * .9 + mo.y ) * .03; p.x -= s * p.y * .6; float falda = step( .55, mo.z );
        float torso = cap( p, vec2( 0., .98 ), vec2( 0., 1.32 ), .215 ), pies = mix( min( cap( p, vec2( -.1, .9 ), vec2( -.13, .1 ), .095 ), cap( p, vec2( .1, .9 ), vec2( .13, .1 ), .095 ) ), max( abs( p.x ) - .17 - ( .95 - p.y ) * .16, max( p.y - 1., .42 - p.y ) ), falda );
        float ang = mix( .25, 2.65, alza ), d1 = sin( t * 2.6 + mo.y * 2. ) * .18 * alza; vec2 h1 = vec2( -.2, 1.42 ), h2 = vec2( .2, 1.42 ), a1 = vec2( -sin( ang + d1 ), -cos( ang + d1 ) ), a2 = vec2( sin( ang - d1 ), -cos( ang - d1 ) );
        vec2 ab = vec2( sign( abr + .0001 ), .05 ); a1 = mix( a1, normalize( ab ), abs( abr ) ); a2 = mix( a2, normalize( ab + vec2( 0., -.3 ) ), abs( abr ) ); float brazos = min( cap( p, h1, h1 + a1 * .56, .072 ), cap( p, h2, h2 + a2 * .56, .072 ) ), manos = min( length( p - h1 - a1 * .62 ) - .07, length( p - h2 - a2 * .62 ) - .07 );
        vec2 cz = vec2( abr * .05, 1.76 ); float cara = length( p - cz ) - .165, pelo = min( length( p - cz - vec2( 0., .06 ) ) - .185, mix( 9., cap( p, cz + vec2( 0., -.02 ), cz + vec2( 0., -.3 ), .15 ), step( .5, mo.z ) ) );
        float cuerpo = min( torso, brazos ), todo = min( min( min( cuerpo, pies ), min( cara, pelo ) ), manos ); float a = smoothstep( borr, -borr, todo ); if( a < .01 ) discard;
        vec3 c = mix( cr * .55, vec3( .05, .045, .08 ), 1. - falda ) ; c = mix( c, cr, smoothstep( borr, -borr, cuerpo ) ); c = mix( c, vec3( .05, .03, .03 ), smoothstep( borr, -borr, pelo ) ); c = mix( c, cp, max( smoothstep( borr, -borr, cara + .03 ) * smoothstep( .1, -.12, p.y - 1.8 ), smoothstep( borr, -borr, manos ) ) );
        float luz = .34 + .42 * smoothstep( .1, 1.9, p.y ); vec3 tibia = vec3( 1., .68, .38 ) * luz; c *= tibia + d * ( .5 + .5 * smoothstep( .6, 2., p.y ) ); c += vec3( 1., .6, .28 ) * smoothstep( -.02, -.09, todo - .02 ) * .0 + vec3( 1., .62, .3 ) * .09 * smoothstep( -.1, .02, todo ); c = mix( c, vec3( .2, .11, .09 ), hondo * .28 ); gl_FragColor = vec4( c, a );
        #include <colorspace_fragment>
      }` })
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -4; return o
}
function luces() { // focos colgados, faroles y ventanas lejanas como círculos de luz
  const P = [], T = [], C = [], c = new THREE.Color(), pon = (x, y, z, tam, col, b = 1) => { c.set(col); P.push(x, y, z); T.push(tam, az(0, 6.3)); C.push(c.r * b, c.g * b, c.b * b) }, tonos = ['#ffb35a', '#ffd9a0', '#ff8f6a', '#ffc27a', '#f2a0ac']
  for (const [z, y, k] of [[-40, 6.6, 30], [-33, 5.7, 24], [-27, 5.0, 19], [-22, 4.3, 14]]) for (let i = 0; i <= k; i++) { const u = i / k * 2 - 1, v = Math.abs(Math.sin((u + 1) * 4.7)); pon(u * (-z * .55), y - v * 1.15, z, 9.5, tonos[i % 5], .5) }
  for (const [x, z] of [[-9, -36], [9.6, -37], [-5.6, -27], [6.1, -28], [-3.9, -21.4], [4.2, -21.8]]) for (const q of [-.35, 0, .35]) pon(x + q, 3.3 + (q ? 0 : .3), z, 15, '#ffcf8c', .7)
  for (let i = 0; i < 90; i++) pon(az(-46, 46), az(1, 6.5), -74, az(16, 30), tonos[az(0, 5) | 0], az(.12, .4))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('tono', new THREE.Float32BufferAttribute(C, 3))
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: comun.uT, px: { value: 1 } }, vertexShader: 'attribute vec2 dato; attribute vec3 tono; uniform float t, px; varying vec3 c; void main(){ c = tono * ( .82 + .18 * sin( t * .8 + dato.y * 3. ) ); vec4 m = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = dato.x * 22. * px / -m.z; }', fragmentShader: 'varying vec3 c; void main(){ float d = length( gl_PointCoord - .5 ) * 2.; gl_FragColor = vec4( c * ( smoothstep( 1., .82, d ) * ( .55 + .3 * d * d ) ), 1. ); }' })); o.frustumCulled = false; o.renderOrder = -5; return o
}
function vidrio() {
  const f = new THREE.Shape(); f.moveTo(-AV, 0); f.lineTo(-AV, ZV); f.absarc(0, ZV, AV, Math.PI, 0, true); f.lineTo(AV, 0)
  const o = new THREE.Mesh(new THREE.ShapeGeometry(f, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { d: comun.uDestello }, vertexShader: 'varying vec3 p, w; void main(){ p = position; w = cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: 'varying vec3 p, w; uniform vec3 d; void main(){ float r = p.x * .8 - p.y * .55 + w.x * .5 - w.z * .06; float b = smoothstep( .0, .5, sin( r * 1.9 ) ) * smoothstep( 1., .55, sin( r * 1.9 ) ) + .35 * smoothstep( .9, 1., sin( r * 1.9 + .9 ) ); float borde = smoothstep( .6, 0., 2.5 - abs( p.x ) ); gl_FragColor = vec4( ( vec3( .30, .27, .34 ) * .13 + d * .035 ) * b + vec3( .5, .3, .18 ) * .035 * borde + d * .007, 1. ); }' }))
  o.position.z = VENTANAL - .05; o.renderOrder = 1; return o
}
/** Reflejos verdaderos: las lámparas de la sala repetidas en espejo del otro lado del vidrio. */
function espejos(lista) {
  const P = [], T = [], g = new THREE.BufferGeometry(); for (const [x, y, z, tam, b] of lista) { P.push(x, y, 2 * VENTANAL - z); T.push(tam, b) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dato', new THREE.Float32BufferAttribute(T, 2))
  const o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 } }, vertexShader: 'attribute vec2 dato; uniform float px; varying float b; void main(){ b = dato.y; vec4 m = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = dato.x * 40. * px / -m.z; }', fragmentShader: 'varying float b; void main(){ float k = smoothstep( .5, 0., length( gl_PointCoord - .5 ) ); gl_FragColor = vec4( vec3( 1., .66, .34 ) * k * k * b, 1. ); }' })); o.frustumCulled = false; o.renderOrder = -2; return o
}
export async function crearPlaza(motor, puntos) {
  const grupo = new THREE.Group(), [portales, ciudad, suelo] = await Promise.all(['portales', 'ciudad', 'empedrado'].map(n => textura(`plaza/${n}.webp`)))
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(64, 34), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { m: { value: suelo }, d: comun.uDestello }, vertexShader: UV, fragmentShader: 'varying vec2 u; uniform sampler2D m; uniform vec3 d; void main(){ vec3 c = texture2D( m, u * vec2( 3., 1. ) ).rgb; gl_FragColor = vec4( c * ( .8 + d * 1.1 ) + d * .03, 1. );\n#include <colorspace_fragment>\n}' })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, -.12, -32.2); piso.renderOrder = -8
  const pueblo = gente(), focos = luces(), fuegos = new Fuegos(), reflejos = espejos([...puntos.pino.filter((_, i) => i % 3 === 0).map(p => [...p, 5, .34]), ...puntos.velas.map(p => [...p, 6, .3]), ...puntos.apliques.map(p => [...p, 17, .36])])
  const c = cielo(); fuegos.puntos.renderOrder = -10
  grupo.add(c, lamina(ciudad, 74, 27.5, -4.2, -92, -9, .9, 1), lamina(portales, 72, 6.9, -.15, -47, -7, .8, 2.9), piso, focos, pueblo, fuegos.puntos, reflejos, vidrio())
  let fiesta = 0; const plaza = { grupo, fuegos, meta: 0, actualizar(dt) { const px = motor.r.getPixelRatio() * motor.h / 900; for (const o of [fuegos.puntos, focos, reflejos]) o.material.uniforms.px.value = px; fiesta += (plaza.meta - fiesta) * (1 - Math.exp(-2.4 * dt)); pueblo.material.uniforms.fiesta.value = fiesta; fuegos.actualizar(dt, comun.uDestello.value) } }
  return plaza
}
