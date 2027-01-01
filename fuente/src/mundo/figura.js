import * as THREE from 'three'
import { glb, suave, suaveAng } from './motor.js'
import { vestirVivo } from './materiales.js'
import { persona } from '../persona.js'
import { quieto } from '../util.js'
/** La figura que recibe la carta: marcha con apoyo de pies, respiración, parpadeo, sonrisa, mirada y manos. */
export async function crearFigura() {
  const g = await glb('figura'), m = g.scene; await vestirVivo(m); const q = {}; m.traverse(o => { if (!o.isMesh) q[o.name] = o })
  const [pi, pd, bi, bd, torso, cabeza, boca, oi, od] = ['Pierna_L', 'Pierna_R', 'Brazo_L', 'Brazo_R', 'Torso', 'Cabeza', 'Boca', 'Parpado_L', 'Parpado_R'].map(n => q[n]), grupo = new THREE.Group(); grupo.add(m)
  const y0 = torso.position.y, yi = pi.position.y, yd = pd.position.y, zi = bi.rotation.z, zd = bd.rotation.z, carga = Math.abs(zi) > .25 ? .35 : 1, amp = persona.falda ? .2 : .35, largo = .43 * amp / .35, apoyo0 = .037 * (amp / .35) ** 2
  const b0 = boca?.scale.clone(); let fase = 0, fuerza = 0, t = 0, parp = 1.2, manos = 0, risa = 0, alto = 0, giroC = 0
  for (const o of [oi, od]) o.scale.y = .03
  const F = { grupo, p: grupo.position, rumbo: Math.PI, meta: null, distancia: 0, manos: 0, sonrisa: 0, mirada: 0, lado: 0, brinco: 0,
    mirarA(x, z, mas = 0) { F.meta = Math.atan2(x - F.p.x, z - F.p.z) + mas },
    actualizar(dt) {
      if (F.meta !== null) F.rumbo = suaveAng(F.rumbo, F.meta, F.distancia ? 10 : 4.5, dt); grupo.rotation.y = F.rumbo; if (!dt) return; const mr = quieto.matches, d = F.distancia; F.distancia = 0; t += dt
      fase = (fase + d * Math.PI / largo) % (2 * Math.PI); fuerza = suave(fuerza, Math.min(1, d / dt / .85), 18, dt); manos = suave(manos, F.manos, 4.2, dt); risa = suave(risa, F.sonrisa, 6, dt); alto = suave(alto, F.mirada, 3.4, dt); giroC = suave(giroC, F.lado, 4, dt)
      const s = Math.sin(fase) * fuerza, c = Math.cos(fase) * fuerza, ap = apoyo0 * s * s, resp = mr ? 0 : Math.sin(t * 2.2), ale = F.brinco && !mr ? Math.sin(t * 5.2) : 0
      pi.rotation.x = amp * s; pd.rotation.x = -amp * s; pi.position.y = yi - ap + .054 * Math.max(0, -c); pd.position.y = yd - ap + .054 * Math.max(0, c)
      torso.position.y = y0 - ap * .7 + .007 * resp * (1 - fuerza) + .012 * ale * F.brinco; torso.scale.set(1 + .006 * resp, 1, 1 + .01 * resp); torso.rotation.y = .052 * s; torso.rotation.x = .05 * fuerza + .07 * manos
      bi.rotation.x = (-.28 * s * carga) * (1 - manos) - 1.16 * manos + .02 * resp; bd.rotation.x = .28 * s * (1 - manos) - 1.16 * manos + .02 * resp; bi.rotation.z = zi * (1 - manos) - .16 * manos; bd.rotation.z = zd * (1 - manos) + .16 * manos
      cabeza.rotation.y = -.043 * s + giroC; cabeza.rotation.x = -alto * .37 - .04 * manos; cabeza.rotation.z = mr ? 0 : .018 * Math.sin(t * 1.3) + .018 * s + .05 * risa * Math.sin(t * .9)
      if (boca) boca.scale.set(b0.x * (1 + .26 * risa), b0.y * (1 + .34 * risa), b0.z)
      parp -= dt; if (parp < -.17) parp = 1.8 + Math.random() * 3.2; const k = parp < 0 ? Math.sin(Math.min(1, -parp / .17) * Math.PI) : 0; for (const o of [oi, od]) { o.scale.y = .03 + .97 * k; o.visible = k > .02 }
    } }
  return F
}
