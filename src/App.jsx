import { useEffect, useId, useRef, useState } from 'react'
import { sortear, forca, GOLEIROS, LINHA, PEDRAS, TOTAL } from './sorteio.js'
import { carregar, limpar, CHAVE, NOME_MAXIMO } from './dados.js'
import { criarArena, CORES } from './arena.js'

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches

const POSICOES = [[50, 68], [50, 4], [19, 25], [81, 25], [50, 37]]

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function validar(jogadores, novo) {
  if (!novo.nome) return 'Digite o nome do jogador.'
  const outros = jogadores.filter(j => j.id !== novo.id)
  if (outros.some(j => j.nome.toLowerCase() === novo.nome.toLowerCase())) return 'Esse nome já está na lista.'
  const iguais = outros.filter(j => j.goleiro === novo.goleiro).length
  if (novo.goleiro && iguais >= GOLEIROS) return `Já há ${GOLEIROS} goleiros na lista.`
  if (!novo.goleiro && iguais >= LINHA) return `Já há ${LINHA} jogadores de linha na lista.`
  return ''
}

// decorativa: quando o texto ao lado já diz a pedra, para não ser lida duas vezes
const Pedra = ({ p, decorativa }) => <b className={`pedra p${p}`}
  {...decorativa ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Pedra ${p}` }}>
  <svg viewBox="0 0 40 44" aria-hidden="true"><path className="f1" d="M20 1 38 11 29 15 20 11Z" /><path className="f2" d="M20 1 2 11 11 15 20 11Z" />
    <path className="f3" d="M2 11v22l9-4V15Z" /><path className="f4" d="M38 11v22l-9-4V15Z" /><path className="f5" d="M2 33 20 43V33l-9-4Z" /><path className="f6" d="M38 33 20 43V33l9-4Z" />
    <path className="f0" d="M20 11l9 4v14l-9 4-9-4V15Z" /></svg><span>{p}</span></b>
const Camisa = ({ cor }) => <svg className="mini" viewBox="0 0 48 42" aria-hidden="true"><path style={{ fill: cor }} d="M16 2 3 8l4 12 6-2v22h22V18l6 2 4-12L32 2c-2 4-5 5-8 5s-6-1-8-5Z" /></svg>

function Campos({ valor, mudar, rotulo, erro, idErro }) {
  return <>
    <input className="campo" aria-label={rotulo} placeholder="Nome do jogador" maxLength={NOME_MAXIMO} autoComplete="off"
      aria-invalid={!!erro} aria-describedby={erro ? idErro : undefined}
      value={valor.nome} onChange={e => mudar({ ...valor, nome: e.target.value })} />
    <div className="opcoes">
      <fieldset>
        <legend>Pedra</legend>
        <div className="segmentos">{PEDRAS.map(p => <label key={p}>
          <input type="radio" name={rotulo} checked={valor.pedra === p} onChange={() => mudar({ ...valor, pedra: p })} />
          <Pedra p={p} />
        </label>)}</div>
      </fieldset>
      <label className="chave">
        <span>Goleiro</span>
        <input type="checkbox" role="switch" checked={valor.goleiro} onChange={e => mudar({ ...valor, goleiro: e.target.checked })} />
      </label>
    </div>
  </>
}

function Janela({ fechar, titulo, voltar, children }) {
  const ref = useRef()
  useEffect(() => {
    const antes = document.activeElement
    ref.current.showModal()
    // Ao sair, o foco volta para quem abriu (ou para o título, se esse botão sumiu)
    return () => setTimeout(() => {
      const alvo = antes?.isConnected ? antes : document.querySelector(voltar) ?? document.querySelector('h1')
      alvo?.focus({ preventScroll: true })
    })
  }, [])
  return <dialog ref={ref} onClose={fechar} aria-label={titulo} onClick={e => e.target === ref.current && ref.current.close()}>
    <div className="folha"><h2>{titulo}</h2>{children}</div>
  </dialog>
}

// Área que recebe o dedo: gira a bola, a câmera e as camisas
function Palco({ arena, className, children }) {
  const g = useRef(null)
  return <div className={className}
    onPointerDown={e => { g.current = { x: e.clientX, x0: e.clientX, y0: e.clientY, t: performance.now() } }}
    onPointerMove={e => { const q = g.current; if (!q) return; const t = performance.now(); arena.current?.arrastar(e.clientX - q.x, (t - q.t) / 1000); q.x = e.clientX; q.t = t }}
    onPointerUp={e => { const q = g.current; g.current = null; arena.current?.soltar(); if (q && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 8) arena.current?.tocar(e.clientX, e.clientY) }}
    onPointerCancel={() => { g.current = null; arena.current?.soltar() }}
    onPointerLeave={() => { if (g.current) { g.current = null; arena.current?.soltar() } }}>{children}</div>
}

function Medidor({ nome, tem, total }) {
  return <div className="medidor" style={{ flex: total }}>
    <p><b>{tem}</b>/{total} {nome}</p>
    <div className="tracos" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < tem ? 'cheio' : ''} />)}</div>
  </div>
}

function Quadra() {
  return <svg className="piso" viewBox="0 0 358 290" preserveAspectRatio="none" aria-hidden="true">
    <g className="tabuas">{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${(i + 1) * 30} 0V290`} />)}</g>
    <g className="linhas">
      <path d="M12 0V278H346V0" /><path d="M133 0a46 46 0 0 0 92 0" />
      <path d="M69 278a86 86 0 0 1 86-86h48a86 86 0 0 1 86 86" />
    </g>
  </svg>
}

function Time({ jogadores, i }) {
  return <section className="time" style={{ '--time': CORES[i] }} aria-label={`Time ${i + 1}`}>
    <header><i aria-hidden="true" /><h2>Time {i + 1}</h2><p>Força <b>{forca(jogadores)}</b></p></header>
    <div className="quadra">
      <Quadra />
      <ul>{jogadores.map((j, k) => <li key={j.id} style={{ left: `${POSICOES[k][0]}%`, top: `${POSICOES[k][1]}%`, '--n': k }}>
        <div className="camisa">
          <svg viewBox="0 0 48 42" aria-hidden="true"><path d="M16 2 3 8l4 12 6-2v22h22V18l6 2 4-12L32 2c-2 4-5 5-8 5s-6-1-8-5Z" /></svg>
          <Pedra p={j.pedra} />
        </div>
        <span>{j.nome}</span>{j.goleiro && <small>Goleiro</small>}
      </li>)}</ul>
    </div>
  </section>
}

export default function App() {
  const [dados, setDados] = useState(() => carregar())
  const [tela, setTela] = useState(dados.times ? 'times' : 'lista')
  const [novo, setNovo] = useState({ nome: '', pedra: 'A', goleiro: false })
  const [erro, setErro] = useState('')
  const [edicao, setEdicao] = useState(null)
  const [erroEdicao, setErroEdicao] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [rodada, setRodada] = useState(0)
  const [semSalvar, setSemSalvar] = useState(false)
  const [aba, setAba] = useState(0)
  const [quadros, setQuadros] = useState(false)
  const [sem3d, setSem3d] = useState(false)
  const [perdido, setPerdido] = useState(false)
  const lona = useRef(), arena = useRef(), nomes = useRef([]), topo = useRef(), base = useRef(), titulo = useRef()
  const deFora = useRef(), aoMudarFora = useRef(), toqueEm = useRef(-Infinity)
  const semArena = sem3d || perdido, emQuadros = quadros || semArena

  useEffect(() => {
    try {
      arena.current = criarArena(lona.current, { parado: calmo, aoPerder: () => setPerdido(true), aoVoltar: () => setPerdido(false) })
    } catch (e) { console.warn(e); setSem3d(true); return }
    const guardado = dados.times
    if (guardado) arena.current.mostrar(guardado, 0)
    return () => arena.current.fim()
  }, [])
  // O 3D acompanha a tela
  useEffect(() => {
    const a = arena.current; if (!a) return
    a.oculto = tela === 'times' && emQuadros
    if (tela === 'lista') a.lista()
    a.rotulos(nomes.current)
    if (tela === 'times' && !emQuadros) a.cortes(topo.current.offsetHeight, base.current.offsetHeight)
  }, [tela, emQuadros])

  const idErro = useId(), idErroEdicao = useId()

  useEffect(() => {
    if (dados === deFora.current) return // veio de outra aba: regravar faria as abas se responderem
    try { localStorage.setItem(CHAVE, JSON.stringify(dados)); setSemSalvar(false) } catch { setSemSalvar(true) }
  }, [dados])

  const { jogadores, times } = dados
  const goleiros = jogadores.filter(j => j.goleiro).length
  const linha = jogadores.length - goleiros
  const completo = goleiros === GOLEIROS && linha === LINHA

  // Outra aba mexeu na lista: recarrega, para esta não gravar por cima com dados velhos
  aoMudarFora.current = () => {
    const d = carregar(), aqui = carregar({ getItem: () => JSON.stringify(dados) })
    if (igual(d, aqui)) return
    deFora.current = d; setDados(d); setErro('')
    const editado = ({ jogadores }) => jogadores.find(j => j.id === edicao.id)
    if (edicao && !igual(editado(d), editado(aqui))) setEdicao(null)
    if (igual(d.times, aqui.times)) return
    if (!d.times) { setConfirmar(false); if (tela !== 'lista') { setTela('lista'); scrollTo(0, 0) } return }
    if (tela === 'lista') return
    const i = tela === 'sorteio' ? 0 : aba // a cerimônia mostrava times que já não valem
    arena.current?.mostrar(d.times, i); setAba(i); setTela('times')
  }
  useEffect(() => {
    const ouvir = e => { if (e.key === CHAVE || e.key === null) aoMudarFora.current() }
    addEventListener('storage', ouvir)
    return () => removeEventListener('storage', ouvir)
  }, [])

  function adicionar(e) {
    e.preventDefault()
    const j = { ...novo, nome: limpar(novo.nome), id: Date.now().toString(36) + Math.random().toString(36).slice(2) }
    const problema = validar(jogadores, j)
    setErro(problema)
    if (!problema) {
      setDados({ jogadores: [...jogadores, j], times: null })
      setNovo({ ...novo, nome: '', goleiro: false }); arena.current?.chutar()
    }
    // No último jogador o formulário some: o foco vai para o título, sem rolar a página
    if (!problema && jogadores.length + 1 === TOTAL) titulo.current.focus({ preventScroll: true })
    else e.currentTarget.querySelector('.campo').focus()
  }
  function salvarEdicao(e) {
    e.preventDefault()
    const j = { ...edicao, nome: limpar(edicao.nome) }
    const problema = validar(jogadores, j)
    if (problema) return setErroEdicao(problema)
    const antes = jogadores.find(x => x.id === j.id)
    const soNome = antes.pedra === j.pedra && antes.goleiro === j.goleiro
    const troca = l => l.map(x => x.id === j.id ? j : x)
    setDados({ jogadores: troca(jogadores), times: soNome && times ? times.map(troca) : null })
    toqueEm.current = e.timeStamp
    setEdicao(null)
  }
  // O segundo toque de um toque duplo não pode acionar o botão que aparece no mesmo lugar
  const cedo = e => e.timeStamp - toqueEm.current < 500
  function remover() {
    setDados({ jogadores: jogadores.filter(j => j.id !== edicao.id), times: null })
    setEdicao(null)
  }
  function fazerSorteio(e) {
    toqueEm.current = e.timeStamp
    const sorteados = sortear(jogadores)
    setDados({ jogadores, times: sorteados })
    setRodada(r => r + 1); setConfirmar(false); setAba(0); scrollTo(0, 0)
    if (!arena.current) return setTela('times')
    setQuadros(false)
    if (perdido) { arena.current.mostrar(sorteados, 0); return setTela('times') }
    setTela('sorteio')
    arena.current.sortear(sorteados, () => setTela('times'))
  }
  function ir(t) { setTela(t); scrollTo(0, 0); if (t === 'times') { setAba(0); arena.current?.mostrar(times, 0) } }
  function abrir(i) { setAba(i); arena.current?.time(i) }

  const aviso = semSalvar && <p className="erro" role="alert">Este navegador não está salvando os dados. Se fechar a página, a lista se perde.</p>

  const palco3d = <canvas ref={lona} className={perdido || tela === 'times' && emQuadros ? 'lona some' : 'lona'} aria-hidden="true" key="lona" />

  if (tela === 'sorteio') return <>{palco3d}
    <div className="cerimonia"><h1 role="status">Sorteando os times</h1>
      <button className="botao vidro" onClick={e => cedo(e) || arena.current.pular()}>Pular</button></div></>

  if (tela === 'times' && times) {
    const f = times.map(forca), dif = Math.max(...f) - Math.min(...f), t = times[aba]
    const equilibrio = dif ? `Do mais forte ao mais fraco: ${dif} ${dif > 1 ? 'pontos' : 'ponto'}` : 'Todos os times com a mesma força'
    return <>{palco3d}
      {emQuadros ? <><div className="topo solido"><h1>Times sorteados</h1><p>{equilibrio}</p></div>
        <main key={rodada}>{aviso}{times.map((t, i) => <Time key={i} jogadores={t} i={i} />)}</main></>
        : <Palco arena={arena} className="palco">
          <div className="topo time3d" ref={topo}><h1 key={aba}>Time {aba + 1}</h1><p className="forca">Força <b>{f[aba]}</b></p><p className="eq">{equilibrio}</p>{aviso}</div>
          {t.map((j, n) => <div key={n} className="rotulo" ref={e => { nomes.current[n] = e }}><span>{j.nome}{j.goleiro && <small>Goleiro</small>}</span></div>)}
        </Palco>}
      <div className="barra dupla" ref={base}>
        {!emQuadros && <div className="abas" role="group" aria-label="Escolher o time">{times.map((_, i) =>
          <button key={i} aria-pressed={i === aba} aria-label={`Time ${i + 1}`} onClick={() => abrir(i)}><Camisa cor={CORES[i]} /><span>{i + 1}</span></button>)}</div>}
        <div className="linha"><button className="botao" onClick={() => ir('lista')}>Jogadores</button>
          {!semArena && <button className="botao" onClick={() => { setQuadros(!quadros); scrollTo(0, 0); if (quadros) arena.current.time(aba) }}>{quadros ? 'Ver em 3D' : 'Ver todos'}</button>}
          <button className="botao forte" onClick={e => { toqueEm.current = e.timeStamp; setConfirmar(true) }}>Sortear</button></div></div>
      {confirmar && <Janela titulo="Sortear de novo?" fechar={() => setConfirmar(false)}>
        <p>Os times atuais serão trocados e não dá para voltar.</p>
        <div className="acoes"><button className="botao" onClick={() => setConfirmar(false)}>Manter times</button>
          <button className="botao forte" onClick={e => cedo(e) || fazerSorteio(e)}>Sortear de novo</button></div>
      </Janela>}
    </>
  }

  const faltas = [linha < LINHA && `${LINHA - linha} de linha`, goleiros < GOLEIROS && `${GOLEIROS - goleiros} ${GOLEIROS - goleiros > 1 ? 'goleiros' : 'goleiro'}`].filter(Boolean)
  return <>{palco3d}
    <Palco arena={arena} className="topo capa"><h1 ref={titulo} tabIndex={-1}>Sorteio de times</h1></Palco>
    <div className="chapa"><div className="medidores"><Medidor nome="linha" tem={linha} total={LINHA} /><Medidor nome="goleiros" tem={goleiros} total={GOLEIROS} /></div>
    <main>
      {aviso}
      {times && <p className="nota">Os times já foram sorteados. Se você adicionar, remover ou reclassificar alguém, será preciso sortear de novo.</p>}
      {jogadores.length < TOTAL && <form className="cartao" onSubmit={adicionar}>
        <Campos valor={novo} mudar={v => { setNovo(v); setErro('') }} rotulo="Nome do jogador" erro={erro} idErro={idErro} />
        <p className="erro" id={idErro} role="status">{erro}</p>
        <button className="botao escuro">Adicionar jogador</button>
      </form>}
      {!jogadores.length && <p className="vazio">Sua lista está vazia. Adicione os {LINHA} jogadores de linha e os {GOLEIROS} goleiros para liberar o sorteio.</p>}
      {PEDRAS.map(p => {
        const grupo = jogadores.filter(j => j.pedra === p)
        return !!grupo.length && <section key={p} className="grupo">
          <h2><Pedra p={p} decorativa /> Pedra {p} <span>{grupo.length}</span></h2>
          <ul>{grupo.map(j => <li key={j.id}><button data-jogador={j.id} aria-label={`${j.nome}${j.goleiro ? ', goleiro' : ''}, pedra ${p}. Editar`} onClick={() => { setErroEdicao(''); setEdicao(j) }}>
            <span>{j.nome}</span>{j.goleiro && <em>Goleiro</em>}</button></li>)}</ul>
        </section>
      })}
    </main></div>
    <div className="barra">
      {times ? <button className="botao forte" onClick={e => cedo(e) || ir('times')}>Ver times</button>
        : <button className="botao forte" disabled={!completo} onClick={e => cedo(e) || fazerSorteio(e)}>{completo ? 'Sortear times' : `Faltam ${faltas.join(' e ')}`}</button>}
    </div>
    {edicao && <Janela titulo="Editar jogador" voltar={`[data-jogador="${CSS.escape(edicao.id)}"]`} fechar={() => setEdicao(null)}>
      <form onSubmit={salvarEdicao}>
        <Campos valor={edicao} mudar={v => { setEdicao(v); setErroEdicao('') }} rotulo="Nome" erro={erroEdicao} idErro={idErroEdicao} />
        <p className="erro" id={idErroEdicao} role="status">{erroEdicao}</p>
        <div className="acoes"><button type="button" className="botao perigo" onClick={remover}>Remover</button>
          <button className="botao forte">Salvar</button></div>
      </form>
    </Janela>}
  </>
}
