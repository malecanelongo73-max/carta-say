import { persona } from './persona.js'
import { $, quieto, decir, atrapar } from './util.js'
import { ramo, precargarFlores } from './ui/flores.js'
import { sonido } from './ui/sonido.js'
import { mandos } from './ui/mandos.js'

// El recuerdo de haberla leído se guarda solo para esta carta.
const CLAVE = 'carta-2027/' + persona.id, guardado = { leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {} } catch { return {} } }, poner(d) { try { localStorage.setItem(CLAVE, JSON.stringify({ ...this.leer(), ...d })) } catch {} } }
const ui = Object.fromEntries(['mundo', 'escena', 'portada', 'entrar', 'pasillo', 'ir', 'cerca', 'abrir', 'releer', 'repetir', 'pista', 'numero', 'saludo2027', 'saltar', 'carta', 'volver', 'otra', 'celebrar', 'sonido'].map(i => [i, document.getElementById(i)])), hoja = $('#carta .hoja')
let estado = 'portada', motor = null, M = null, ligera = null, casa = null, soltar = null, salto = null, leida = !!guardado.leer().leida
const ver = (el, si) => { if (el.hidden === si) { el.hidden = !si; if (si && !quieto.matches) el.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-out' }) } }
const espera = ms => new Promise(r => setTimeout(r, ms)), SALTO = Symbol('salto')
/** Mientras corre una animación se puede saltar: cada paso compite con el botón. */
function saltable() { let no; const p = new Promise((_, r) => { no = r }); p.catch(() => {}); salto = () => { no(SALTO); salto = null; M?.apurar() }; ver(ui.saltar, true); return { paso: q => Promise.race([q, p]), fin() { salto = null; ver(ui.saltar, false) } } }
const anima = (f, ms) => new Promise(r => { if (quieto.matches) ms = Math.min(ms, 1); const t0 = performance.now(), c = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); f(k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2); k < 1 ? requestAnimationFrame(c) : r() }; requestAnimationFrame(c) })
const fundido = async f => { if (!quieto.matches) return f(); await ui.mundo.animate({ opacity: [1, 0] }, { duration: 260, fill: 'forwards' }).finished; f(); ui.mundo.animate({ opacity: [0, 1] }, { duration: 340, fill: 'forwards' }) }

// ---------- portada
async function entrar() {
  if (estado !== 'portada') return; estado = 'vuelo'; ui.entrar.disabled = true
  if (ligera) { ver(ui.portada, false); await ligera.pasillo(); return llegar() }
  const lento = setTimeout(() => { ui.entrar.textContent = 'Abriendo la casa' }, 350)
  try { await casa } catch (e) { clearTimeout(lento); await aligerar(); ver(ui.portada, false); await ligera.pasillo(); return llegar() }
  clearTimeout(lento); const s = saltable(), F = M.figura; ui.portada.classList.add('ida'); setTimeout(() => ver(ui.portada, false), 500)
  M.saludando = true; F.sonrisa = 1; F.meta = 0
  try { M.disolver = 0; let p; await fundido(() => { p = M.encuadre('pasillo', 5.4, .5) }); await s.paso(p); await s.paso(espera(1150)); F.meta = Math.PI; F.sonrisa = .3; await s.paso(espera(750)) } catch (e) { if (e !== SALTO) throw e; F.meta = Math.PI; F.sonrisa = .3 }
  s.fin(); llegar()
}
function llegar() { estado = 'pasillo'; if (M) { M.saludando = false; M.libre = true; M.pausa = 0 } ver(ui.pasillo, true); acciones(); ver(ui.pista, !M?.movida && !ligera); decir(ligera ? 'El sobre está sobre el pedestal, frente al ventanal.' : 'Estás en el pasillo. El sobre te espera al fondo, frente al ventanal.') }
function acciones() { const c = ligera || M?.cercano; ver(ui.cerca, !!c && estado === 'pasillo'); ver(ui.ir, !c && estado === 'pasillo'); ui.abrir.hidden = leida; ui.releer.hidden = ui.repetir.hidden = !leida; if (M?.movida) ver(ui.pista, false) }
const principal = () => { if (estado === 'pasillo' && (ligera || M?.cercano)) leida ? releer() : abrir() }
const ir = () => { if (estado !== 'pasillo') return; M?.irAlSobre(); ver(ui.pista, false) }

// ---------- las doce
async function colocar(s) { // la figura se acomoda a un lado del atril y extiende las manos
  const F = M.figura; F.sonrisa = .6; await s.paso(new Promise(r => { M.irAlSobre(r); setTimeout(r, 2200) })); M.detener(); M.libre = false; F.meta = .95; F.manos = 1 }
async function abrir() {
  if (estado !== 'pasillo') return; estado = 'abriendo'; ver(ui.pasillo, false); ui.cerca.hidden = true; soltar?.()
  const s = saltable()
  try {
    if (ligera) { await s.paso(ligera.abrir()) } else {
      await colocar(s); await s.paso(M.encuadre('sobre', 1.35)); await s.paso(anima(k => M.sobre.ponSello(k), 950)); await s.paso(anima(k => M.sobre.ponSolapa(k), 1050)); await s.paso(espera(quieto.matches ? 700 : 250)); mirarArriba(); await s.paso(M.encuadre('cielo', 1.5)) }
    await celebracion(s)
  } catch (e) { if (e !== SALTO) throw e }
  s.fin(); await flores()
}
function mirarArriba() { const F = M.figura; F.manos = 0; F.meta = 2.1; F.lado = .22; F.mirada = .8 }
async function celebracion(s) {
  if (M) { const q = M.proyectar(M.cielo); document.body.style.setProperty('--cielo', Math.round(Math.max(170, Math.min(innerHeight * .46, q.y))) + 'px') }
  ver(ui.numero, true)
  for (const n of [3, 2, 1]) { ui.numero.textContent = n; decir(String(n)); sonido.campana(523, .1, 1.1); ui.numero.animate(quieto.matches ? { opacity: [0, 1, 1, 0], offset: [0, .1, .9, 1] } : [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'scale(1.03)', offset: .2 }, { opacity: 1, transform: 'scale(1)', offset: .72 }, { opacity: 0, transform: 'scale(1.07)' }], { duration: 1000, easing: 'ease-in-out', fill: 'both' }); await s.paso(espera(1000)) }
  ui.numero.hidden = true; ui.numero.textContent = ''; sonido.campana(330, .22, 5); if (M) { const F = M.figura; F.mirada = 1; F.sonrisa = 1; F.brinco = 1; M.plaza.meta = 1; M.corona() } else ligera.corona()
  ver(ui.saludo2027, true); decir('¡Feliz año nuevo! 2027'); await s.paso(espera(2300))
}
function alTerminarCuenta() { ui.numero.hidden = ui.saludo2027.hidden = true; ligera?.abierto(); if (M) { M.sobre.ponSello(1); M.sobre.ponSolapa(1); M.libre = false; M.detener(); mirarArriba(); M.figura.brinco = .5; M.plaza.meta = .6; if (M.modo !== 'cielo') M.encuadre('cielo', 0) } }
async function flores() {
  if (quieto.matches) { await ui.saludo2027.animate({ opacity: [1, 0] }, { duration: 300 }).finished; alTerminarCuenta(); return mostrar() }
  const r = ramo({ alCubrir: () => { alTerminarCuenta(); mostrar(true) } }); await r.fin
}
function mostrar(bajoFlores) {
  estado = 'carta'; leida = true; guardado.poner({ leida: true }); motor?.leer(true); document.body.classList.add('leyendo'); ui.pasillo.hidden = true; ui.carta.hidden = false; hoja.scrollTop = 0; if (!bajoFlores) ui.carta.animate({ opacity: [0, 1] }, { duration: quieto.matches ? 300 : 420 })
  soltar = atrapar(ui.carta, volver); hoja.focus({ preventScroll: true })
}
async function cerrar() { soltar?.(); soltar = null; if (!quieto.matches) await ui.carta.animate({ opacity: [1, 0], transform: ['none', 'translateY(14px)'] }, { duration: 260, easing: 'ease-in' }).finished; ui.carta.hidden = true; document.body.classList.remove('leyendo'); motor?.leer(false) }
async function volver() {
  if (estado !== 'carta') return; estado = 'cerrando'; await cerrar(); estado = 'pasillo'
  if (M) { const F = M.figura; F.mirada = F.brinco = F.manos = F.lado = 0; F.sonrisa = .3; F.meta = .95; M.plaza.meta = 0; M.cercano = true; M.pausa = 1; fundido(() => M.encuadre('pasillo', 1.5)); M.libre = true }
  ver(ui.pasillo, true); acciones(); decir('De vuelta en el pasillo. El sobre quedó abierto.'); ui.releer.focus({ preventScroll: true })
}
async function releer() { // directa, sin cuenta
  if (estado === 'carta') { hoja.scrollTop = 0; if (!quieto.matches) hoja.animate([{ opacity: .2, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); hoja.focus({ preventScroll: true }); return }
  if (estado !== 'pasillo') return; estado = 'abriendo'; ver(ui.pasillo, false); ui.cerca.hidden = true
  if (M) { M.libre = false; M.detener(); const a = M.sobre.sello, b = M.sobre.solapa; if (b < 1) await anima(k => { M.sobre.ponSello(a + (1 - a) * Math.min(1, k * 1.6)); M.sobre.ponSolapa(b + (1 - b) * k) }, 700); mirarArriba(); await M.encuadre('cielo', .9) }
  mostrar()
}
async function repetir() {
  if (estado !== 'carta' && estado !== 'pasillo') return; const deCarta = estado === 'carta'; estado = 'abriendo'; if (deCarta) await cerrar(); ver(ui.pasillo, false); ui.cerca.hidden = true
  const s = saltable(); try { if (M) { M.libre = false; M.detener(); M.plaza.meta = 0; M.figura.brinco = 0; M.sobre.ponSello(1); M.sobre.ponSolapa(1); mirarArriba(); await s.paso(M.encuadre('cielo', M.modo === 'cielo' ? 0 : 1.2)); await s.paso(espera(350)) } await celebracion(s) } catch (e) { if (e !== SALTO) throw e } s.fin(); await flores()
}

// si falta texto por leer, el borde se desvanece para avisar que sigue; con la firma a la vista ya no
const sigue = () => { const f = hoja.querySelector('.firma'); hoja.classList.toggle('sigue', !!f && f.getBoundingClientRect().bottom - hoja.getBoundingClientRect().bottom > 8) }
hoja.addEventListener('scroll', sigue, { passive: true }); new ResizeObserver(sigue).observe(hoja)

// ---------- botones y teclas
ui.entrar.onclick = entrar; ui.ir.onclick = ir; ui.abrir.onclick = abrir; ui.releer.onclick = releer; ui.otra.onclick = releer; ui.repetir.onclick = ui.celebrar.onclick = repetir; ui.volver.onclick = volver; ui.saltar.onclick = () => salto?.()
ui.sonido.onclick = () => { const si = sonido.alternar(); ui.sonido.setAttribute('aria-pressed', si); ui.sonido.setAttribute('aria-label', si ? 'Silenciar el ambiente' : 'Activar el sonido de ambiente') }
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const b = document.activeElement?.closest?.('button'); if (e.key === 'Escape' && salto) return salto(); if (/^e$/i.test(e.key) || (e.key === 'Enter' && !b)) { if (estado === 'pasillo') { e.preventDefault(); principal() } } })

// ---------- arranque
async function aligerar() { if (ligera) return; const { crearLigera } = await import('./ui/ligera.js'); motor?.parar(); motor = M = null; document.body.classList.add('ligera'); ligera = await crearLigera(ui.mundo, sonido); if (estado === 'pasillo') { await ligera.pasillo(); acciones() } }
async function arrancar() {
  try {
    if (new URLSearchParams(location.search).has('ligera') || !document.createElement('canvas').getContext('webgl2')) throw Error('ligera')
    const [{ Motor }, { crearSobre }, { crearMundo }] = await Promise.all([import('./mundo/motor.js'), import('./mundo/sobre.js'), import('./mundo/mundo.js')])
    motor = new Motor(ui.escena); M = crearMundo(motor, await crearSobre()); motor.alPerder = () => aligerar(); M.alAcercarse = acciones; motor.mostrar(M)
    casa = M.cargar(); casa.catch(() => {}); casa.then(() => { M.plaza.fuegos.alEstallar = f => sonido.estallido(f); document.body.dataset.casa = 'lista' }, () => {})
    mandos({ M, motor, ui, activo: () => estado === 'pasillo', alTocarSobre: () => { M.cercano ? principal() : ir() }, alMover: () => ver(ui.pista, false) })
  } catch (e) { await aligerar() }
  document.body.classList.add('lista'); precargarFlores().catch(() => {})
}
arrancar()
Object.defineProperty(window, '__carta', { value: { get estado() { return estado }, get M() { return M }, get motor() { return motor }, get ligera() { return !!ligera } } })
