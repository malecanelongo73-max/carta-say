// Ambiente propio hecho con síntesis: lumbre, murmullo de plaza, fuegos a lo lejos y una campana. Empieza siempre en silencio.
let c, salida, ruido, encendido = false, leña
const fuente = (loop, v = 1) => { const s = c.createBufferSource(); s.buffer = ruido; s.loop = loop; s.playbackRate.value = v; return s }, filtro = (t, f, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q; return n }, gan = v => { const g = c.createGain(); g.gain.value = v; return g }
function preparar() {
  c = new (window.AudioContext || window.webkitAudioContext)(); salida = gan(0); salida.connect(c.destination); ruido = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = ruido.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2 }
  const a = fuente(true, .8); a.connect(filtro('lowpass', 420)).connect(gan(.16)).connect(salida); a.start()
  const m = fuente(true, 1.3), fm = filtro('bandpass', 640, 1.1), gm = gan(.14), lfo = c.createOscillator(), gl = gan(.05); lfo.frequency.value = .17; lfo.connect(gl).connect(gm.gain); lfo.start(); m.connect(fm).connect(gm).connect(salida); m.start()
  const chispa = () => { if (encendido) { const s = fuente(false, 2.6), g = gan(0), t = c.currentTime; g.gain.setValueAtTime(.16 + Math.random() * .2, t); g.gain.exponentialRampToValueAtTime(.001, t + .03 + Math.random() * .05); s.connect(filtro('highpass', 1800)).connect(g).connect(salida); s.start(t, Math.random() * 2, .1) } leña = setTimeout(chispa, 90 + Math.random() * 600) }; chispa()
}
export const sonido = {
  get encendido() { return encendido },
  alternar() { if (!c) preparar(); encendido = !encendido; c.resume(); salida.gain.cancelScheduledValues(c.currentTime); salida.gain.linearRampToValueAtTime(encendido ? .8 : 0, c.currentTime + .35); return encendido },
  estallido(f = 1) { if (!encendido) return; const t = c.currentTime + .22, s = fuente(false, .7 + Math.random() * .4), g = gan(0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5 * f, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); s.connect(filtro('lowpass', 210 + Math.random() * 130)).connect(g).connect(salida); s.start(t, Math.random(), 1.3) },
  campana(f = 392, v = .16, dura = 3.4) { if (!encendido) return; const t = c.currentTime; [[1, 1], [2.01, .5], [2.76, .34], [5.4, .12]].forEach(([k, a]) => { const o = c.createOscillator(), g = gan(0); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + dura / (k * .7 + .3)); o.connect(g).connect(salida); o.start(t); o.stop(t + dura) }) }
}
document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : encendido && c.resume() })
