import * as THREE from 'three'
import { glb, suave, suaveAng } from './motor.js'
import { vestirLapiz, gesto } from './lapiz.js'
import { persona } from '../persona.js'
import { quieto } from '../util.js'
/** Vaivén de una pierna en [-1, 1]: el pie apoyado retrocede parejo, sin patinar, y luego pasa al frente. */
const onda = f => { const k = ((f / Math.PI + .5) % 2 + 2) % 2, u = k - 1; return k < 1 ? 2 * k - 1 : 1 + 2 * u - 12 * u * u + 8 * u * u * u }
/** La figura que recibe la carta: marcha con apoyo de pies, respiración, parpadeo, sonrisa, mirada y manos. */
export async function crearFigura() {
  const g = await glb('figura'), m = g.scene; await vestirLapiz(m); const q = {}; m.traverse(o => { if (!o.isMesh) q[o.name] = o })
  const [pi, pd, bi, bd, torso, cabeza] = ['Pierna_L', 'Pierna_R', 'Brazo_L', 'Brazo_R', 'Torso', 'Cabeza'].map(n => q[n]), grupo = new THREE.Group(); grupo.add(m)
  const y0 = torso.position.y, yi = pi.position.y, yd = pd.position.y, zi = bi.rotation.z, zd = bd.rotation.z, carga = z => Math.abs(z) > .15 ? .4 : 1, ci = carga(zi), cd = carga(zd), ladeo = cabeza.rotation.z
  const amp = persona.falda ? .17 : .27, largo = 2 * yi * q.Muneco.scale.y * Math.sin(amp), apoyo0 = yi * (1 - Math.cos(amp)), seno = Math.sin(amp) // la pierna mide lo mismo que la altura de la cadera
  let fase = 0, fuerza = 0, t = 0, parp = 1.2, manos = 0, risa = 0, alto = 0, giroC = 0, ojea = 1.5, mx = -.02, my = 0
  const F = { grupo, p: grupo.position, rumbo: Math.PI, meta: null, distancia: 0, manos: 0, sonrisa: 0, mirada: 0, lado: 0, brinco: 0, get parpadea() { return gesto.uParpado.value > .03 },
    mirarA(x, z, mas = 0) { F.meta = Math.atan2(x - F.p.x, z - F.p.z) + mas },
    actualizar(dt) {
      if (F.meta !== null) F.rumbo = suaveAng(F.rumbo, F.meta, F.distancia ? 10 : 4.5, dt); grupo.rotation.y = F.rumbo; if (!dt) return; const mr = quieto.matches, d = F.distancia; F.distancia = 0; t += dt
      fase = (fase + d * Math.PI / largo) % (2 * Math.PI); fuerza = suave(fuerza, Math.min(1, d / dt / .85), 18, dt); manos = suave(manos, F.manos, 4.2, dt); risa = suave(risa, F.sonrisa, 6, dt); alto = suave(alto, F.mirada, 3.4, dt); giroC = suave(giroC, F.lado, 4, dt)
      const s = Math.sin(fase) * fuerza, c = Math.cos(fase) * fuerza, pasoI = onda(fase) * fuerza, pasoD = onda(fase + Math.PI) * fuerza, apoyo = c > 0 ? pasoI : pasoD, ap = apoyo0 * apoyo * apoyo, resp = mr ? 0 : Math.sin(t * 2.2), ale = F.brinco && !mr ? Math.sin(t * 5.2) : 0
      pi.rotation.x = Math.asin(seno * pasoI); pd.rotation.x = Math.asin(seno * pasoD); pi.position.y = yi - ap + .054 * Math.max(0, -c); pd.position.y = yd - ap + .054 * Math.max(0, c)
      torso.position.y = y0 - ap * .7 + .007 * resp * (1 - fuerza) + .012 * ale * F.brinco; torso.scale.set(1 + .006 * resp, 1, 1 + .01 * resp); torso.rotation.y = .052 * s; torso.rotation.x = .05 * fuerza + .07 * manos
      bi.rotation.x = (-.3 * s * ci) * (1 - manos) - 1.02 * manos + .02 * resp; bd.rotation.x = .3 * s * cd * (1 - manos) - 1.02 * manos + .02 * resp; bi.rotation.z = zi * (1 - manos) - .16 * manos; bd.rotation.z = zd * (1 - manos) + .16 * manos
      cabeza.rotation.y = -.043 * s + giroC; cabeza.rotation.x = -alto * .2 - .04 * manos; cabeza.rotation.z = ladeo + (mr ? 0 : .018 * Math.sin(t * 1.3) + .018 * s + .04 * risa * Math.sin(t * .9))
      parp -= dt; if (parp < -.19) parp = 1.8 + Math.random() * 3.2; gesto.uParpado.value = parp < 0 ? Math.min(1, 1.5 * Math.sin(Math.min(1, -parp / .19) * Math.PI)) : 0; const u = Math.min(1, Math.max(0, (risa - .36) / .2)); gesto.uRisa.value = u * u * (3 - 2 * u)
      ojea -= dt; if (ojea < 0) { ojea = 1.6 + Math.random() * 2.6; const a = Math.random(); mx = a < .3 ? 0 : a < .65 ? -.022 : .022; my = (Math.random() - .6) * .014 } // mirada tímida, de un lado a otro
      const v = gesto.uMirada.value, af = Math.min(1, Math.max(alto, manos)); v.x = suave(v.x, mx * (1 - af), 11, dt); v.y = suave(v.y, my * (1 - af) - .03 * alto + .016 * manos, 9, dt)
    } }
  return F
}
