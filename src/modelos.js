// Peças 3D feitas em código: bola, camisa, quadra e gol. Nenhum arquivo externo.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
function textura(c, cor = true) {
  const t = new THREE.CanvasTexture(c)
  if (cor) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// Bola de 32 gomos: cada ponto pertence à face (12 pentágonos + 20 hexágonos) mais próxima
export function criarBola() {
  const f = (1 + Math.sqrt(5)) / 2, faces = []
  const por = (v, d, penta) => faces.push({ n: new THREE.Vector3(...v).normalize(), d, penta })
  for (const a of [-1, 1]) for (const b of [-f, f]) { por([0, a, b], 2.327, 1); por([a, b, 0], 2.327, 1); por([b, 0, a], 2.327, 1) }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const c of [-1, 1]) por([a, b, c], 2.267, 0)
    por([a / f, 0, b * f], 2.267, 0); por([0, a * f, b / f], 2.267, 0); por([a * f, b / f, 0], 2.267, 0)
  }
  const W = 1024, H = 512, [cc, c] = tela(W, H), [cb, b] = tela(W, H)
  const ic = c.createImageData(W, H), ib = b.createImageData(W, H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / H * Math.PI, p = x / W * Math.PI * 2
    const vx = -Math.cos(p) * Math.sin(t), vy = Math.cos(t), vz = Math.sin(p) * Math.sin(t)
    let m1 = -9, m2 = -9, dono
    for (const q of faces) {
      const v = (vx * q.n.x + vy * q.n.y + vz * q.n.z) / q.d
      if (v > m1) { m2 = m1; m1 = v; dono = q } else if (v > m2) m2 = v
    }
    const borda = m1 - m2, i = (y * W + x) * 4
    let cor = dono.penta ? [24, 28, 34] : [244, 243, 238]
    if (dono.penta && borda > .03 && borda < .05) cor = [31, 79, 216]
    if (borda < .0045) cor = [60, 62, 66]
    ic.data.set([...cor, 255], i)
    const r = 255 * Math.min(1, Math.sqrt(borda / .03)); ib.data.set([r, r, r, 255], i)
  }
  c.putImageData(ic, 0, 0); b.putImageData(ib, 0, 0)
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({
    map: textura(cc), bumpMap: textura(cb, false), bumpScale: 3, roughness: .42, clearcoat: .5, clearcoatRoughness: .3,
  }))
  m.castShadow = true
  return m
}

function tubo(aneis, lados, v0, v1) {
  const pos = [], uv = [], idx = []
  aneis.forEach((a, i) => { for (let k = 0; k <= lados; k++) {
    const u = k / lados, p = a(u); pos.push(...p); uv.push(u, v0 + (v1 - v0) * i / (aneis.length - 1))
  } })
  for (let i = 0; i < aneis.length - 1; i++) for (let k = 0; k < lados; k++) {
    const a = i * (lados + 1) + k, b = a + lados + 1; idx.push(a, a + 1, b, a + 1, b + 1, b)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx); g.computeVertexNormals()
  // Costura: a primeira e a última coluna ocupam o mesmo lugar e precisam da mesma luz
  const n = g.attributes.normal, s = new THREE.Vector3(), t = new THREE.Vector3()
  for (let i = 0; i < aneis.length; i++) {
    const a = i * (lados + 1), b = a + lados
    s.fromBufferAttribute(n, a).add(t.fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z)
  }
  return g
}

export function geometriaCamisa(mangaLonga) {
  // altura, meia largura, meia profundidade
  const perfil = [[0, .47, .25], [.05, .485, .265], [.3, .455, .25], [.6, .475, .265], [.85, .51, .28], [1.02, .5, .265], [1.12, .42, .22], [1.19, .3, .17], [1.23, .2, .145], [1.29, .185, .14]]
  const curva = new THREE.CatmullRomCurve3(perfil.map(p => new THREE.Vector3(...p)))
  const N = 34, sg = (x, e) => Math.sign(x) * Math.abs(x) ** e
  const aneis = Array.from({ length: N + 1 }, (_, i) => {
    const p = curva.getPoint(i / N)
    return u => {
      const a = (u - .5) * Math.PI * 2
      const dobra = 1 + .016 * Math.sin(a * 7 + p.x * 5) * Math.max(0, 1 - p.x * 1.1)
      return [p.y * sg(Math.sin(a), .85) * dobra, p.x - 1.0 * (p.x > 1.2 ? .07 * Math.max(0, Math.cos(a)) : 0), p.z * sg(Math.cos(a), .8) * dobra]
    }
  })
  const partes = [tubo(aneis, 48, .27, 1)]
  const L = mangaLonga ? .92 : .46
  for (const s of [-1, 1]) {
    const dir = new THREE.Vector3(s * .62, -.78, .05).normalize(), ini = new THREE.Vector3(s * .36, 1.02, 0)
    const lado = new THREE.Vector3(0, 0, 1), cima = new THREE.Vector3().crossVectors(dir, lado).normalize()
    if (s < 0) cima.negate()
    const an = Array.from({ length: 9 }, (_, i) => u => {
      const t = i / 8, r = .2 - (mangaLonga ? .075 : .02) * t, a = u * Math.PI * 2 * -s
      return ini.clone().addScaledVector(dir, L * t).addScaledVector(cima, Math.cos(a) * r).addScaledVector(lado, Math.sin(a) * r * .88).toArray()
    })
    partes.push(tubo(an, 20, .22, .07))
  }
  return mergeGeometries(partes)
}

export function materialCamisa(cor, letra, detalhe) {
  const W = 1024, H = 1024, [c, x] = tela(W, H), corpo = H * .73
  x.fillStyle = cor; x.fillRect(0, 0, W, H)
  // Laterais mais escuras, barra, gola e punho no tom de detalhe
  x.fillStyle = 'rgba(0,0,0,.2)'
  for (const u of [.25, .75]) { x.beginPath(); x.moveTo(u * W - 26, corpo); x.lineTo(u * W + 26, corpo); x.lineTo(u * W + 10, corpo * .3); x.lineTo(u * W - 10, corpo * .3); x.fill() }
  x.fillStyle = detalhe
  x.fillRect(0, 0, W, 62); x.fillRect(0, corpo - 16, W, 8)
  x.fillRect(0, H * .9, W, H * .035)
  x.textAlign = 'center'; x.textBaseline = 'middle'
  for (const [u, t] of [[.5, 1], [0, 1.25], [1, 1.25]]) {
    x.save(); x.translate(u * W, corpo * .5); x.scale(.72, 1)
    x.font = `800 ${250 * t}px "Archivo Variable", sans-serif`; x.fillText(letra, 0, 0); x.restore()
  }
  return new THREE.MeshStandardMaterial({ map: textura(c), roughness: .78, side: THREE.DoubleSide })
}

export function criarQuadra() {
  const g = new THREE.Group(), W = 2048, [c, x] = tela(W, W), m = W / 26 // 26 unidades de lado
  let s = 7; const ale = () => (s = (s * 16807) % 2147483647) / 2147483647
  const larg = 26
  for (let i = 0; i * larg < W; i++) {
    let y = -ale() * 500
    while (y < W) {
      const h = 260 + ale() * 420, l = 56 + ale() * 9
      x.fillStyle = `hsl(${29 + ale() * 4} ${50 + ale() * 8}% ${l}%)`; x.fillRect(i * larg, y, larg, h)
      x.strokeStyle = 'rgba(96,54,18,.13)'; x.lineWidth = 1
      for (let k = 0; k < 4; k++) { const px = i * larg + 3 + ale() * (larg - 6); x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + 3, y + h / 3, px - 3, y + h / 1.5, px + 1, y + h); x.stroke() }
      x.fillStyle = 'rgba(70,38,12,.5)'; x.fillRect(i * larg, y, larg, 1.5); y += h
    }
    x.fillStyle = 'rgba(70,38,12,.42)'; x.fillRect(i * larg, 0, 1.5, W)
  }
  // Linhas: fundo no gol, laterais e círculo central
  const X = v => W / 2 + v * m
  x.strokeStyle = '#fff'; x.lineWidth = .09 * m
  x.strokeRect(X(-6), X(-3.6), 12 * m, 24 * m)
  x.beginPath(); x.moveTo(X(-6), X(6)); x.lineTo(X(6), X(6)); x.stroke()
  x.beginPath(); x.arc(X(0), X(6), 2.4 * m, 0, 7); x.stroke()
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ map: textura(c), roughness: .5, transparent: true, opacity: .91, envMapIntensity: .5 }))
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true

  const area = new THREE.Shape(), r = 1.9, p = 1.7
  area.moveTo(-p - r, 0); area.absarc(-p, 0, r, Math.PI, Math.PI / 2, true); area.lineTo(p, r); area.absarc(p, 0, r, Math.PI / 2, 0, true); area.closePath()
  const pintura = new THREE.Mesh(new THREE.ShapeGeometry(area, 40), new THREE.MeshStandardMaterial({ color: '#1f4fd8', roughness: .5, transparent: true, opacity: .8 }))
  pintura.rotation.x = Math.PI / 2; pintura.scale.z = -1; pintura.position.set(0, .006, -3.6)
  pintura.material.side = THREE.DoubleSide; pintura.receiveShadow = true
  const pts = area.getPoints(40).map(q => new THREE.Vector3(q.x, .02, q.y - 3.6))
  const contorno = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, -1)), 160, .035, 4), new THREE.MeshBasicMaterial({ color: '#f4f4f4' }))
  contorno.scale.y = .1
  g.add(piso, pintura, contorno)
  return { grupo: g, pintura }
}

export function criarGol() {
  const g = new THREE.Group(), L = 1.7, A = 2.1
  const [c, x] = tela(8, 256)
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f6f6f4' : '#c8281c'; x.fillRect(0, i * 32, 8, 32) }
  const mat = new THREE.MeshStandardMaterial({ map: textura(c), roughness: .35 })
  const barra = (a, b) => {
    const v = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, v.length() + .06, 14), mat)
    m.position.copy(a).addScaledVector(v, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.castShadow = true; g.add(m)
  }
  const V = (a, b, d) => new THREE.Vector3(a, b, d)
  barra(V(-L, 0, 0), V(-L, A, 0)); barra(V(L, 0, 0), V(L, A, 0)); barra(V(-L, A, 0), V(L, A, 0))
  const l = [], linha = (a, b) => l.push(...a, ...b), n = 22, nv = 13, F = .95, T = .45
  const fundo = v => -(F + (T - F) * v)
  for (let i = 0; i <= n; i++) { const q = -L + 2 * L * i / n; linha([q, 0, -F], [q, A, -T]); linha([q, A, -T], [q, A, 0]) }
  for (let i = 0; i <= nv; i++) { const v = i / nv, y = A * v; linha([-L, y, fundo(v)], [L, y, fundo(v)]); for (const s of [-L, L]) linha([s, y, 0], [s, y, fundo(v)]) }
  for (let i = 1; i < 6; i++) for (const s of [-L, L]) linha([s, 0, -F * i / 6], [s, A, -T * i / 6])
  const rede = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l, 3)), new THREE.LineBasicMaterial({ color: '#dfe5ec', transparent: true, opacity: .38 }))
  g.add(rede); g.position.z = -3.6
  return g
}

// Arquibancada: luzinhas desfocadas ao fundo
export function criarTorcida() {
  const [c, x] = tela(64, 64), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32)
  gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64)
  const pos = [], cor = [], k = new THREE.Color(), cores = ['#e3b27c', '#8fa6d8', '#f1e4d0', '#5b6f9c']
  for (let f = 0; f < 11; f++) for (let i = 0; i < 90; i++) {
    if (Math.random() < .45) continue
    pos.push((i - 45) * .42 + Math.random() * .3, 1.6 + f * .62 + Math.random() * .2, -13 - f * .9)
    k.set(cores[Math.random() * 4 | 0]).multiplyScalar(.12 + Math.random() ** 3 * .75); cor.push(k.r, k.g, k.b)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3))
  return new THREE.Points(g, new THREE.PointsMaterial({ map: textura(c), size: .42, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
}
