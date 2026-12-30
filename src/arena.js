// Palco 3D: bola na tela inicial, cerimônia do sorteio e times na quadra.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { criarBola, criarGol, criarQuadra, criarTorcida, geometriaCamisa, materialCamisa } from './modelos.js'

export const CORES = ['#d92d20', '#1f4fd8', '#ffd21f', '#12805c', '#23272e', '#ffffff']
const DETALHE = ['#ffffff', '#ffffff', '#15181c', '#ffffff', '#ffffff', '#15181c']
const FORMACAO = [[0, -2.7], [-1.36, -.75], [1.36, -.75], [-.8, 2.1], [.8, 2.1]]
const TAM = .88, FIM = 6.6, FUNDO = '#0f1215'
const pre = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const suave = t => t * t * (3 - 2 * t), sai = t => 1 - (1 - t) ** 3
const mola = t => t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t)
const mix = THREE.MathUtils.lerp

export function criarArena(canvas, { parado = false, aoPerder, aoVoltar } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor(FUNDO); r.autoClear = false
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = .95
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 80)
  cena.fog = new THREE.Fog(FUNDO, 15, 30)
  let ambiente
  function iluminar() {
    const pm = new THREE.PMREMGenerator(r), sala = new RoomEnvironment()
    ambiente = pm.fromScene(sala, .04); cena.environment = ambiente.texture
    sala.dispose(); pm.dispose()
  }
  iluminar(); cena.environmentIntensity = .38
  const foco = new THREE.SpotLight('#fff3e0', 420, 40, .5, .7, 2); foco.position.set(3.5, 11, 6.5); foco.target.position.set(0, 0, -.6)
  foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.radius = 5; foco.shadow.bias = -.0004; foco.shadow.normalBias = .02; foco.shadow.camera.near = 4; foco.shadow.camera.far = 24
  const contra = new THREE.DirectionalLight('#9dbbff', 2.4); contra.position.set(-5, 5, -7)
  const flash = new THREE.PointLight('#fff1d6', 0, 14, 1.6); flash.position.set(0, 2.6, 0)
  cena.add(foco, foco.target, contra, flash)

  const quadra = criarQuadra(), torcida = criarTorcida(), mundo = new THREE.Group(), bola = criarBola()
  cena.add(quadra.grupo, torcida, mundo); mundo.add(criarGol(), bola)

  const geoLinha = geometriaCamisa(false), geoGol = geometriaCamisa(true), mats = new Map()
  const mat = (time, p) => {
    const k = time + p
    if (!mats.has(k)) mats.set(k, materialCamisa(time < 0 ? '#e9e4da' : CORES[time], p, time < 0 ? '#15181c' : DETALHE[time]))
    return mats.get(k)
  }
  const camisas = Array.from({ length: 30 }, (_, k) => {
    const m = new THREE.Mesh(geoLinha, mat(-1, 'A')); m.castShadow = true; m.visible = false; mundo.add(m)
    return Object.assign(m, { t: k / 5 | 0, n: k % 5, giro: -9, de: new THREE.Vector3(), deE: 0 })
  })

  const N = 170, papel = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .15), new THREE.MeshStandardMaterial({ side: 2, roughness: .6 }), N)
  papel.visible = false; papel.frustumCulled = false; mundo.add(papel)
  const conf = Array.from({ length: N }, (_, i) => { papel.setColorAt(i, new THREE.Color(CORES[i % 6])); return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: Math.random() * 6, w: 3 + Math.random() * 6 } })
  const aux = new THREE.Object3D()

  let modo = 'lista', T = 0, relogio = 0, aoFim = null, atual = 0, chute = -9, W = 1, H = 1, corteTopo = 0, corteBase = 0
  let gira = 0, velGira = .35, orb = 0, orbAlvo = 0, arrasta = false, rotulos = [], vivo = true, perdido = false, antes = 0, pedido = 0, espera = 0, explodiu = false
  const camP = new THREE.Vector3(0, 3, 14), camA = new THREE.Vector3(0, 1, 0), pP = new THREE.Vector3(), pA = new THREE.Vector3(), corArea = new THREE.Color(CORES[1])
  let desvio = 0

  const dist = larg => Math.max(larg / (2 * Math.tan(.3054) * cam.aspect), 9.5)
  function alvoCamera() {
    let d, el, az = 0, px = 0
    if (modo === 'lista') { d = 2 / (2 * Math.tan(.3054) * (H < 720 ? 128 : 176) / H); el = .16; pA.set(0, 1.05, 0); px = H / 2 - (H < 720 ? 154 : 212) }
    else if (modo === 'sorteio') {
      const a = suave(pre(3.2, 4.5, T)); d = mix(dist(5.2), dist(5.3), a); el = mix(.2, .98, a); az = mix(T * .22, 0, a); pA.set(0, mix(1.9, .3, a), 0)
    } else { d = dist(4.95); el = .56; az = orb; pA.set(0, .4, -.45); px = (corteBase - corteTopo) / 2 }
    pP.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(pA)
    return px
  }

  function estourar() {
    papel.visible = true
    for (const c of conf) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3.6; Object.assign(c, { x: 0, y: 2.4, z: 0, vx: Math.cos(a) * v, vy: 3 + Math.random() * 5, vz: Math.sin(a) * v }) }
  }

  function passo(dt) {
    relogio += dt; T += dt
    if (!arrasta) { velGira = mix(velGira, .35, 1 - Math.exp(-dt * 1.4)); gira += velGira * dt; orbAlvo *= Math.exp(-dt * .5) }
    orb = mix(orb, orbAlvo, 1 - Math.exp(-dt * 9))

    // bola
    const q = relogio - chute, pulo = q < 1.5 ? Math.abs(Math.sin(q * Math.PI / .62)) * Math.exp(-q * 2.1) : 0
    let by, bz = 0, be, bg = gira
    if (modo === 'lista') { be = 1; by = 1 + pulo * 1.1 }
    else if (modo === 'sorteio') {
      const s = suave(pre(.1, 1.6, T)), f = suave(pre(3.15, 3.75, T))
      be = mix(1, .72, s) * (1 + .18 * Math.sin(pre(2.75, 3.15, T) * Math.PI)) * (1 - f); by = mix(1, 2.25, s) + f * 1.5; bg = gira + T * T * 1.9
    } else { be = .2 * mola(pre(.5, 1.5, T)); by = Math.max(be, .001) + pulo * .9; bz = .75 }
    bola.scale.setScalar(Math.max(be, .001)); bola.position.set(0, by, bz); bola.rotation.set(.35, bg, .2 + pulo * .4)
    flash.intensity = modo === 'sorteio' ? 110 * Math.exp(-(((T - 3.2) / .2) ** 2)) + 26 * pre(.8, 3, T) * (1 - pre(3.2, 3.8, T)) : 0

    // camisas
    for (const c of camisas) {
      const k = c.t * 5 + c.n
      if (modo === 'lista') { c.visible = false; continue }
      if (modo === 'sorteio') {
        const f = pre(3.2 + c.n * .13 + c.t * .05, 4.25 + c.n * .13 + c.t * .05, T)
        const ordem = (k * 7) % 30, a = ordem / 30 * Math.PI * 6 + T * 1.1 + T * T * .62, imp = suave(pre(2.7, 3.15, T))
        const raio = mix(mix(4.6, 1.75, sai(pre(0, 2.2, T))), .1, imp), y = mix(.15 + ordem / 30 * 3.5, 2.1, imp)
        let e = .5 * sai(pre(ordem * .03, ordem * .03 + .6, T)) * (1 - imp * .85)
        const time = T > 3.17 ? c.t : -1; c.material = mat(time, c.p)
        c.position.set(Math.sin(a) * raio, y, Math.cos(a) * raio); c.rotation.set(0, a, Math.sin(a) * .12)
        if (f > 0) {
          const g = sai(f), cx = c.t % 2 ? 1.28 : -1.28, cz = ((c.t / 2 | 0) - 1) * 2.35
          const o = [[0, -.55], [-.62, -.1], [.62, -.1], [-.36, .5], [.36, .5]][c.n]
          c.position.lerp(aux.position.set(cx + o[0], .04, cz + o[1]), g); c.position.y += Math.sin(f * Math.PI) * 1.5
          c.rotation.set(-.35 * g, mix(a % 6.283, 6.283, g), 0); e = mix(e, .5, g)
        }
        c.scale.setScalar(Math.max(e, .001)); c.visible = e > .004; continue
      }
      if (c.t === atual) {
        const at = .12 + c.n * .09, f = pre(at, at + 1.05, T), [x, z] = FORMACAO[c.n], pul = relogio - c.giro
        const sal = pul < .9 ? Math.sin(pul / .9 * Math.PI) : 0
        c.visible = f > 0; c.material = mat(c.t, c.p)
        c.position.set(x, mix(3.6, .2, mola(f)) + (parado ? 0 : Math.sin(relogio * 1.5 + c.n * 1.3) * .035) + sal * .8, z)
        c.rotation.set(0, (1 - sai(f)) * 4 + (parado ? 0 : Math.sin(relogio * .8 + c.n) * .1) + -x * .1 + (sal ? suave(pul / .9) * 6.283 : 0), 0)
        c.scale.setScalar(TAM * Math.min(1, f * 4))
      } else if (c.saindo) {
        const f = pre(0, .28, T); c.scale.setScalar(Math.max(.001, c.deE * (1 - f))); c.position.y = c.de.y + f * 1.6
        if (f >= 1) { c.visible = c.saindo = false }
      } else c.visible = false
    }

    // confete
    if (papel.visible) {
      let algum = false
      conf.forEach((c, i) => {
        const ar = Math.exp(-dt * 1.3); c.vx *= ar; c.vz *= ar; c.vy = Math.max(-1.3, c.vy - 7 * dt)
        if (c.y > .02) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; algum = true }
        const some = modo === 'times' ? 1 - pre(1.5, 3, T) : 1
        aux.position.set(c.x, Math.max(c.y, .02), c.z); aux.rotation.set(c.y > .02 ? c.a : 1.57, c.a * .7, 0); aux.scale.setScalar(Math.max(some, .001)); aux.updateMatrix(); papel.setMatrixAt(i, aux.matrix)
      })
      papel.instanceMatrix.needsUpdate = true
      if (modo === 'lista' || (modo === 'times' && T > 3)) papel.visible = false
    }
    aux.rotation.set(0, 0, 0); aux.scale.setScalar(1)

    quadra.pintura.material.color.lerp(corArea, 1 - Math.exp(-dt * 6))
    const px = alvoCamera(), v = 1 - Math.exp(-dt * (modo === 'sorteio' ? 7 : 5))
    camP.lerp(pP, v); camA.lerp(pA, v); desvio = mix(desvio, px, v)
    if (modo === 'sorteio') {
      if (T > 3.2 && !explodiu) { explodiu = true; estourar(); navigator.vibrate?.(60) }
      if (T > FIM) terminar()
    }
  }
  function terminar() { const f = aoFim; aoFim = null; api.time(0); f?.() }

  const v3 = new THREE.Vector3()
  function desenhar() {
    cam.position.copy(camP); cam.lookAt(camA); cam.setViewOffset(W, H, 0, desvio, W, H); cam.updateMatrixWorld()
    // Reflexo no piso encerado: desenha tudo de cabeça para baixo sob o piso translúcido
    r.clear(); r.shadowMap.needsUpdate = false
    mundo.scale.y = -1; quadra.grupo.visible = torcida.visible = false; r.render(cena, cam)
    r.clearDepth(); mundo.scale.y = 1; quadra.grupo.visible = torcida.visible = true; r.shadowMap.needsUpdate = true; r.render(cena, cam)
    rotulos.forEach((el, n) => {
      if (!el) return
      const mostra = modo === 'times'
      const op = mostra ? pre(.55 + n * .09, .85 + n * .09, T) : 0
      el.style.opacity = op; if (!op) return
      const [x, z] = FORMACAO[n]; v3.set(x, .08, z + .12).project(cam)
      el.style.transform = `translate(-50%,0) translate(${((v3.x + 1) / 2 * W).toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px)`
    })
  }

  function medir() { W = canvas.clientWidth; H = canvas.clientHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  function assentar() { const px = alvoCamera(); camP.copy(pP); camA.copy(pA); desvio = px }
  medir(); assentar()
  r.shadowMap.needsUpdate = true; r.render(cena, cam) // cria o mapa de sombra antes do reflexo
  const obs = new ResizeObserver(() => { medir(); if (modo === 'lista') assentar(); desenhar() }); obs.observe(canvas)

  // Prepara as camisas aos poucos, para o estouro do sorteio não engasgar
  const fila = []
  for (let i = -1; i < 6; i++) for (const p of 'ABCD') fila.push([i, p])
  function preparar() {
    const f = fila.shift(); if (!f || !vivo || perdido) return
    r.initTexture(mat(...f).map); espera = setTimeout(preparar, 40)
  }
  espera = setTimeout(preparar, 300)
  papel.visible = true; camisas.forEach(c => { c.visible = true }); r.compile(cena, cam); papel.visible = false; camisas.forEach(c => { c.visible = false })

  function quadro(ms) {
    if (!vivo) return
    pedido = requestAnimationFrame(quadro)
    const dt = Math.min(.05, (ms - antes) / 1000 || 0); antes = ms
    // Economia de bateria: não desenha quando a bola está fora da tela
    if (perdido || document.hidden || api.oculto || (modo === 'lista' && scrollY > 420)) return
    passo(parado && modo === 'lista' ? 0 : dt); desenhar()
  }

  // O celular pode tomar a memória de vídeo (ao trocar de app, por exemplo). O sorteio
  // em andamento termina, a tela mostra a lista 2D e o 3D é refeito se o contexto voltar.
  const perdeu = () => { perdido = true; if (modo === 'sorteio') terminar(); aoPerder?.() }
  const voltou = () => {
    perdido = false; r.setClearColor(FUNDO); iluminar()
    r.shadowMap.needsUpdate = true; r.render(cena, cam); desenhar(); aoVoltar?.()
  }
  canvas.addEventListener('webglcontextlost', perdeu); canvas.addEventListener('webglcontextrestored', voltou)
  const descartar = m => { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose() }

  const raio = new THREE.Raycaster(), pt = new THREE.Vector2()
  const vestir = times => times.forEach((t, i) => t.forEach((j, n) => { const c = camisas[i * 5 + n]; c.p = j.pedra; c.geometry = n ? geoLinha : geoGol }))
  const api = {
    oculto: false,
    lista() { modo = 'lista'; T = 0; corArea.set(CORES[1]); if (parado) { assentar() } },
    chutar() { chute = relogio; velGira = 7 },
    sortear(times, fim) { vestir(times); modo = 'sorteio'; T = 0; explodiu = false; aoFim = fim; camisas.forEach(c => { c.saindo = false }); if (parado) { T = FIM } },
    pular() { if (modo === 'sorteio') T = Math.max(T, FIM) },
    mostrar(times, i) { vestir(times); api.time(i) },
    time(i) {
      if (modo === 'times' && i !== atual) camisas.forEach(c => { if (c.t === atual && c.visible) { c.saindo = true; c.de.copy(c.position); c.deE = c.scale.x } })
      modo = 'times'; atual = i; T = parado ? 9 : 0; orbAlvo = 0; corArea.set(CORES[i])
      if (parado) assentar()
    },
    rotulos(l) { rotulos = l }, cortes(a, b) { corteTopo = a; corteBase = b },
    arrastar(dx, dt) { arrasta = true; if (modo === 'lista') { gira += dx * .012; velGira = dx * .012 / Math.max(dt, .008) } else orbAlvo = Math.max(-.75, Math.min(.75, orbAlvo - dx * .006)) },
    soltar() { arrasta = false; velGira = Math.max(-14, Math.min(14, velGira)) },
    tocar(x, y) {
      pt.set(x / W * 2 - 1, 1 - y / H * 2); raio.setFromCamera(pt, cam)
      const a = raio.intersectObjects([bola, ...camisas.filter(c => c.visible)])[0]?.object
      if (a === bola) api.chutar(); else if (a) a.giro = relogio
    },
    fim() {
      vivo = false; cancelAnimationFrame(pedido); clearTimeout(espera); obs.disconnect()
      canvas.removeEventListener('webglcontextlost', perdeu); canvas.removeEventListener('webglcontextrestored', voltou)
      cena.traverse(o => { o.geometry?.dispose(); if (o.material) descartar(o.material) })
      mats.forEach(descartar); geoLinha.dispose(); geoGol.dispose(); papel.dispose(); foco.dispose(); ambiente.dispose(); r.dispose()
    },
  }
  pedido = requestAnimationFrame(quadro)
  return api
}
