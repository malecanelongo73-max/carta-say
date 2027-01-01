// Mapa del piso: qué se puede pisar y por dónde se llega. Coordenadas del mundo (z negativo = hacia el ventanal).
const R = .32 // radio de la figura
const X = 2.62, Z0 = -14.28, Z1 = 3.5 // paredes y ventanal: un límite continuo, sin puerta ni salida
const circulos = [[-1.93, -3.35, 1.3], [2.36, -4.98, 1.28], [2.5, -10.3, .34], [2.52, .1, .34], [-2.5, -12.9, .34]]
const cajas = [[-2.95, -1.46, -10.75, -6.35], [-.82, .82, -12.52, -11.5]]
export const libre = (x, z) => x > -X && x < X && z > Z0 && z < Z1 && !circulos.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + R) && !cajas.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R)
const P = .2, NX = Math.floor(2 * X / P), NZ = Math.floor((Z1 - Z0) / P), cx = i => -X + (i + .5) * P, cz = j => Z0 + (j + .5) * P, celda = (x, z) => [Math.min(NX - 1, Math.max(0, Math.floor((x + X) / P))), Math.min(NZ - 1, Math.max(0, Math.floor((z - Z0) / P)))]
const mapa = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) mapa[j * NX + i] = libre(cx(i), cz(j)) ? 1 : 0
const cercana = (x, z) => { const [a, b] = celda(x, z); let m = null, d0 = 1e9; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (mapa[j * NX + i]) { const d = (i - a) ** 2 + (j - b) ** 2; if (d < d0) { d0 = d; m = [i, j] } } return m }
const recta = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let i = 1; i <= n; i++) if (!libre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true }
/** Ruta libre de un punto a otro, ya enderezada. Si el destino está ocupado, llega a lo más cercano. */
export function ruta(x0, z0, x1, z1) {
  const A = cercana(x0, z0), B = cercana(x1, z1), fin = libre(x1, z1) ? [x1, z1] : [cx(B[0]), cz(B[1])]; if (recta([x0, z0], fin)) return [fin]
  const ini = A[1] * NX + A[0], meta = B[1] * NX + B[0], g = new Float32Array(NX * NZ).fill(1e9), de = new Int32Array(NX * NZ).fill(-1), abierta = [[0, ini]]; g[ini] = 0
  while (abierta.length) { let m = 0; for (let i = 1; i < abierta.length; i++) if (abierta[i][0] < abierta[m][0]) m = i; const [, n] = abierta.splice(m, 1)[0]; if (n === meta) break; const i = n % NX, j = n / NX | 0
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = j + b, k = v * NX + u; if ((!a && !b) || u < 0 || v < 0 || u >= NX || v >= NZ || !mapa[k] || (a && b && (!mapa[j * NX + u] || !mapa[v * NX + i]))) continue; const q = g[n] + (a && b ? 1.414 : 1); if (q < g[k] - 1e-4) { g[k] = q; de[k] = n; abierta.push([q + Math.hypot(u - B[0], v - B[1]), k]) } } }
  if (de[meta] < 0) return []; const c = []; for (let n = meta; n !== ini && n >= 0; n = de[n]) c.unshift([cx(n % NX), cz(n / NX | 0)]); c[c.length - 1] = fin
  const r = []; let a = [x0, z0], i = 0; while (i < c.length) { let j = c.length - 1; while (j > i && !recta(a, c[j])) j--; r.push(c[j]); a = c[j]; i = j + 1 } return r
}
/** Evita que la cámara se meta en un mueble. */
export function despejarCamara(p) { p.x = Math.max(-2.55, Math.min(2.55, p.x)); p.z = Math.max(-14, Math.min(6.05, p.z)); p.y = Math.max(.7, Math.min(4.55, p.y)); const lado = (a, b, r) => { const dz = p.z - b; if (Math.abs(dz) < r) { const w = Math.sqrt(r * r - dz * dz); if (Math.abs(p.x - a) < w) p.x = a + Math.sign(-a || 1) * w } }; lado(-1.93, -3.35, 1.62); if (p.y < 4) lado(2.45, -5, 2.05); return p }
