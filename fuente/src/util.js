export const $ = (s, r = document) => r.querySelector(s)
export const quieto = matchMedia('(prefers-reduced-motion: reduce)')
export const decir = t => { const v = $('#voz'); v.textContent = ''; setTimeout(() => { v.textContent = t }, 40) }
/** Mantiene el foco dentro de una capa y lo devuelve al salir. */
export function atrapar(el, alEscapar) {
  const antes = document.activeElement, f = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); alEscapar?.() } else if (e.key === 'Tab') { const q = [...el.querySelectorAll('button,[tabindex="0"]')].filter(x => x.offsetParent !== null); if (!q.length) return; const a = q[0], b = q.at(-1); if (e.shiftKey && (document.activeElement === a || !el.contains(document.activeElement))) { e.preventDefault(); b.focus() } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus() } } }
  el.addEventListener('keydown', f); return () => { el.removeEventListener('keydown', f); if (antes?.isConnected && antes !== document.body) antes.focus({ preventScroll: true }) }
}
