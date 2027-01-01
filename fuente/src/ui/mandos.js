// Tocar el piso, arrastrar (joystick discreto), WASD y flechas.
export function mandos({ M, motor, ui, activo, alTocarSobre, alMover }) {
  const teclas = new Set(), mapa = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] }, palanca = document.getElementById('palanca'), bola = palanca.firstElementChild
  const aplicar = () => { let x = 0, y = 0; for (const t of teclas) { x += mapa[t][0]; y += mapa[t][1] } M.entrada.x = x; M.entrada.y = y; if (x || y) alMover() }
  addEventListener('keydown', e => { const t = e.key.toLowerCase(); if (!mapa[t] || !activo() || e.ctrlKey || e.metaKey) return; e.preventDefault(); teclas.add(t); aplicar() })
  addEventListener('keyup', e => { const t = e.key.toLowerCase(); if (teclas.delete(t)) aplicar() }); addEventListener('blur', () => { teclas.clear(); aplicar() })
  let d = null; const R = 44, mover = (e, cx, cy) => { let x = e.clientX - cx, y = e.clientY - cy; const l = Math.hypot(x, y); if (l > R) { x *= R / l; y *= R / l } bola.style.transform = `translate(${x}px,${y}px)`; M.entrada.x = x / R; M.entrada.y = -y / R; alMover() }, suelta = () => { d = null; bola.style.transform = ''; palanca.style.translate = ''; M.entrada.x = M.entrada.y = 0 }
  palanca.addEventListener('pointerdown', e => { if (!activo()) return; e.preventDefault(); const r = palanca.getBoundingClientRect(); d = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, fijo: true }; palanca.setPointerCapture(e.pointerId); mover(e, d.cx, d.cy) })
  ui.escena.addEventListener('pointerdown', e => { if (!activo() || d || e.button) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, tactil: e.pointerType !== 'mouse' }; ui.escena.setPointerCapture(e.pointerId) })
  for (const el of [palanca, ui.escena]) {
    el.addEventListener('pointermove', e => { if (d?.id !== e.pointerId) return; if (!activo()) return suelta(); if (d.fijo || d.va) mover(e, d.cx, d.cy); else if (d.tactil && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) { d.va = true; d.cx = d.x; d.cy = d.y; const r = palanca.getBoundingClientRect(); palanca.style.translate = `${d.x - r.left - r.width / 2}px ${d.y - r.top - r.height / 2}px` } })
    el.addEventListener('pointerup', e => { if (d?.id !== e.pointerId) return; const q = d; suelta(); if (q.fijo || q.va || !activo()) return; const r = ui.escena.getBoundingClientRect(), t = M.tocar(e.clientX - r.left, e.clientY - r.top); if (t === 'sobre') alTocarSobre(); else if (t) { M.irA(t.x, t.z); alMover() } })
    el.addEventListener('pointercancel', e => { if (d?.id === e.pointerId) suelta() }) }
}
