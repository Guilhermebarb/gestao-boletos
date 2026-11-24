import { useEffect, useState } from 'react'
import { Plus, Trash2, Settings, GripVertical, Edit2, Check, ArrowRight, Layers, Search, X } from 'lucide-react'
import api from '../api'

const GRUPOS = [
  {
    nome: 'Controle Mensal',
    descricao: 'Opções dos campos do modal de edição em "Controle Mensal"',
    tipos: [
      { key: 'SITUACAO',               label: 'Situação',                usado: 'Campo "Situação"' },
      { key: 'STATUS_CONTABIL',         label: 'Status Contábil',          usado: 'Campo "Status Contábil"' },
      { key: 'STATUS_CONSUMOS',        label: 'Status Consumos',         usado: 'Campo "Status Consumos"' },
      { key: 'CHECK_STATUS',           label: 'Check Status',            usado: 'Campo "Check Status"' },
      { key: 'RESPONSAVEL',            label: 'Responsáveis Check',      usado: 'Campo "Responsável Check"' },
      { key: 'RESPONSAVEL_IMPORTACAO', label: 'Responsáveis Importação', usado: 'Campo "Responsável Importação"' },
      { key: 'PENDENCIA',              label: 'Motivos de Pendência',    usado: 'Campos "Pendências"' },
    ],
  },
  {
    nome: 'Cadastro de Clientes',
    descricao: 'Opções dos campos de "Informações Principais" do condomínio (Controle Mensal)',
    tipos: [
      { key: 'BANCO',   label: 'Bancos',   usado: 'Campo "Banco"' },
      { key: 'CONSUMO', label: 'Consumos', usado: 'Campo "Consumo"' },
    ],
  },
]

const TIPOS = GRUPOS.flatMap(g => g.tipos)

const SECAO_CARTEIRAS = '__CARTEIRAS__'

// ─── Linha de item de domínio ───────────────────────────────────────────────
function ItemRow({ item, onDelete, onEdit, onDragStart, onDragOver, onDrop, isDragging, isDragOver }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(item.valor)
  const [saving, setSaving] = useState(false)

  async function salvar() {
    if (!valor.trim() || valor === item.valor) { setEditando(false); return }
    setSaving(true)
    try {
      await onEdit(item.id, valor.trim())
      setEditando(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      draggable={!editando}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${item.ativo ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-200 opacity-50'} ${isDragging ? 'opacity-40' : ''} ${isDragOver ? 'border-[#1a3558] border-dashed' : ''}`}
    >
      <GripVertical size={14} className="text-gray-300 shrink-0 cursor-grab active:cursor-grabbing" />
      {editando ? (
        <input
          autoFocus
          value={valor}
          onChange={e => setValor(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') salvar(); if (e.key === 'Escape') setEditando(false) }}
          className="flex-1 bg-gray-50 border border-gray-200 text-gray-800 text-sm px-2 py-0.5 rounded focus:outline-none focus:border-[#1a3558]"
        />
      ) : (
        <span className="flex-1 text-gray-800 text-sm">{item.valor}</span>
      )}
      <div className="flex items-center gap-1 shrink-0">
        {editando ? (
          <button onClick={salvar} disabled={saving} className="text-green-600 hover:text-green-700 p-1 transition-colors">
            <Check size={14} />
          </button>
        ) : (
          <button onClick={() => setEditando(true)} className="text-gray-400 hover:text-blue-600 p-1 transition-colors">
            <Edit2 size={13} />
          </button>
        )}
        <button onClick={() => onDelete(item.id)} className="text-gray-400 hover:text-red-500 p-1 transition-colors">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  )
}

// ─── Painel de Carteiras ─────────────────────────────────────────────────────
function PainelCarteiras() {
  const [carteiras, setCarteiras] = useState([])
  const [clientes, setClientes] = useState([])
  const [selecionada, setSelecionada] = useState(null)
  const [loadingCart, setLoadingCart] = useState(true)
  const [loadingCli, setLoadingCli] = useState(false)
  const [novaCarteira, setNovaCarteira] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [erroAdd, setErroAdd] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [editandoNome, setEditandoNome] = useState('')
  const [busca, setBusca] = useState('')

  async function carregarCarteiras() {
    setLoadingCart(true)
    try {
      const { data } = await api.get('/carteiras/')
      setCarteiras(data)
      if (data.length > 0) setSelecionada(s => s ?? data[0])
    } finally {
      setLoadingCart(false)
    }
  }

  async function carregarClientes(carteiraId) {
    setLoadingCli(true)
    try {
      const { data } = await api.get('/clientes/', { params: { carteira_id: carteiraId } })
      setClientes(data)
    } finally {
      setLoadingCli(false)
    }
  }

  useEffect(() => { carregarCarteiras() }, [])

  useEffect(() => {
    if (selecionada) carregarClientes(selecionada.id)
    else setClientes([])
    setBusca('')
  }, [selecionada])

  async function adicionar() {
    if (!novaCarteira.trim()) return
    setAdicionando(true)
    setErroAdd('')
    try {
      const { data } = await api.post('/carteiras/', { nome: novaCarteira.trim() })
      setCarteiras(prev => [...prev, data].sort((a, b) => a.nome.localeCompare(b.nome)))
      setNovaCarteira('')
      setSelecionada(data)
    } catch (err) {
      setErroAdd(err?.response?.data?.detail || 'Erro ao adicionar')
    } finally {
      setAdicionando(false)
    }
  }

  async function renomear(id) {
    if (!editandoNome.trim()) { setEditandoId(null); return }
    try {
      const { data } = await api.put(`/carteiras/${id}`, { nome: editandoNome.trim() })
      setCarteiras(prev => prev.map(c => c.id === id ? data : c).sort((a, b) => a.nome.localeCompare(b.nome)))
      if (selecionada?.id === id) setSelecionada(data)
    } catch (err) {
      alert(err?.response?.data?.detail || 'Erro ao renomear')
    } finally {
      setEditandoId(null)
    }
  }

  async function deletar(id) {
    try {
      await api.delete(`/carteiras/${id}`)
      const prox = carteiras.filter(c => c.id !== id)
      setCarteiras(prox)
      if (selecionada?.id === id) setSelecionada(prox[0] || null)
    } catch (err) {
      alert(err?.response?.data?.detail || 'Erro ao excluir')
    }
  }

  async function moverCliente(clienteId, novaCarteiraId) {
    await api.patch(`/clientes/${clienteId}`, { carteira_id: Number(novaCarteiraId) })
    setClientes(prev => prev.filter(c => c.id !== clienteId))
  }

  const outrasCarteiras = carteiras.filter(c => c.id !== selecionada?.id)

  return (
    <div className="flex gap-6 h-full min-h-0">
      {/* Lista de carteiras */}
      <div className="w-56 shrink-0 space-y-2 overflow-y-auto">
        <div className="flex gap-2">
          <input
            value={novaCarteira}
            onChange={e => { setNovaCarteira(e.target.value); setErroAdd('') }}
            onKeyDown={e => e.key === 'Enter' && adicionar()}
            placeholder="Nova carteira..."
            className="flex-1 bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
          />
          <button
            onClick={adicionar}
            disabled={adicionando || !novaCarteira.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-semibold px-3 py-2 rounded-lg flex items-center"
          >
            <Plus size={15} />
          </button>
        </div>
        {erroAdd && <p className="text-red-500 text-xs">{erroAdd}</p>}

        {loadingCart ? (
          <div className="text-gray-400 text-sm py-2">Carregando...</div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {carteiras.map(c => (
              <div
                key={c.id}
                onClick={() => { setSelecionada(c); setEditandoId(null) }}
                className={`flex items-center gap-2 px-3 py-3 border-b border-gray-100 last:border-0 cursor-pointer transition-colors ${
                  selecionada?.id === c.id ? 'text-white font-semibold' : 'text-gray-700 hover:bg-gray-50'
                }`}
                style={selecionada?.id === c.id ? { background: 'var(--focus-navy)' } : {}}
              >
                {editandoId === c.id ? (
                  <input
                    autoFocus
                    value={editandoNome}
                    onChange={e => setEditandoNome(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') renomear(c.id); if (e.key === 'Escape') setEditandoId(null) }}
                    onClick={e => e.stopPropagation()}
                    className="flex-1 bg-gray-50 border border-gray-300 text-gray-800 text-sm px-2 py-0.5 rounded focus:outline-none"
                  />
                ) : (
                  <span className="flex-1 text-sm">{c.nome}</span>
                )}
                <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                  {editandoId === c.id ? (
                    <button onClick={() => renomear(c.id)}
                      className={`p-1 ${selecionada?.id === c.id ? 'text-green-300 hover:text-white' : 'text-green-500 hover:text-green-700'}`}>
                      <Check size={13} />
                    </button>
                  ) : (
                    <button onClick={() => { setEditandoId(c.id); setEditandoNome(c.nome) }}
                      className={`p-1 transition-colors ${selecionada?.id === c.id ? 'text-blue-300 hover:text-white' : 'text-gray-400 hover:text-blue-600'}`}>
                      <Edit2 size={13} />
                    </button>
                  )}
                  <button onClick={() => deletar(c.id)}
                    className={`p-1 transition-colors ${selecionada?.id === c.id ? 'text-red-300 hover:text-white' : 'text-gray-400 hover:text-red-500'}`}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Condomínios da carteira selecionada */}
      <div className="flex-1 overflow-y-auto">
        {!selecionada ? (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
            Selecione ou crie uma carteira
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-gray-800 font-semibold">{selecionada.nome}</h2>
              <span className="text-gray-400 text-sm">{clientes.length} condomínio{clientes.length !== 1 ? 's' : ''}</span>
            </div>

            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
              <Search size={14} className="text-gray-400 shrink-0" />
              <input
                type="text"
                value={busca}
                onChange={e => setBusca(e.target.value)}
                placeholder="Buscar condomínio..."
                className="flex-1 bg-transparent text-gray-800 text-sm focus:outline-none"
              />
              {busca && (
                <button onClick={() => setBusca('')} className="text-gray-400 hover:text-gray-700">
                  <X size={13} />
                </button>
              )}
            </div>

            {loadingCli ? (
              <div className="text-gray-500 text-sm py-4">Carregando...</div>
            ) : clientes.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
                Nenhum condomínio nesta carteira.
              </div>
            ) : (
              <div className="space-y-1.5">
                {[...clientes]
                  .filter(c => !busca || c.nome.toLowerCase().includes(busca.toLowerCase()))
                  .sort((a, b) => a.nome.localeCompare(b.nome)).map(cli => (
                  <div key={cli.id} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg px-4 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-800 text-sm font-medium truncate">{cli.nome}</p>
                      <p className="text-gray-400 text-xs">{cli.grupo} · Rota {cli.rota}</p>
                    </div>
                    {outrasCarteiras.length > 0 && (
                      <div className="flex items-center gap-2 shrink-0">
                        <ArrowRight size={13} className="text-gray-300" />
                        <select
                          defaultValue=""
                          onChange={e => { if (e.target.value) moverCliente(cli.id, e.target.value) }}
                          className="border border-gray-200 text-gray-600 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-[#1a3558] bg-white"
                        >
                          <option value="" disabled>Mover para...</option>
                          {outrasCarteiras.map(oc => (
                            <option key={oc.id} value={oc.id}>{oc.nome}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Página principal ────────────────────────────────────────────────────────
export default function Configuracoes() {
  const [secaoAtiva, setSecaoAtiva] = useState('SITUACAO')
  const [dominios, setDominios] = useState([])
  const [loading, setLoading] = useState(true)
  const [novoValor, setNovoValor] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [erro, setErro] = useState('')
  const [arrastandoId, setArrastandoId] = useState(null)
  const [sobreId, setSobreId] = useState(null)

  async function carregar() {
    setLoading(true)
    try {
      const { data } = await api.get('/dominios/completo')
      setDominios(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [])

  const itensTipo = dominios.filter(d => d.tipo === secaoAtiva)

  async function adicionar() {
    if (!novoValor.trim()) return
    setAdicionando(true)
    setErro('')
    try {
      const maxOrdem = itensTipo.length > 0 ? Math.max(...itensTipo.map(d => d.ordem)) + 1 : 0
      const { data } = await api.post('/dominios/', { tipo: secaoAtiva, valor: novoValor.trim(), ordem: maxOrdem })
      setDominios(prev => [...prev, data])
      setNovoValor('')
    } catch (err) {
      setErro(err?.response?.data?.detail || 'Erro ao adicionar')
    } finally {
      setAdicionando(false)
    }
  }

  async function editar(id, novoVal) {
    const { data } = await api.put(`/dominios/${id}`, { valor: novoVal })
    setDominios(prev => prev.map(d => d.id === id ? data : d))
  }

  async function deletar(id) {
    await api.delete(`/dominios/${id}`)
    setDominios(prev => prev.filter(d => d.id !== id))
  }

  async function reordenar(idAlvo) {
    const idArrastado = arrastandoId
    setArrastandoId(null)
    setSobreId(null)
    if (!idArrastado || idArrastado === idAlvo) return

    const lista = [...itensTipo].sort((a, b) => a.ordem - b.ordem || a.valor.localeCompare(b.valor))
    const fromIdx = lista.findIndex(i => i.id === idArrastado)
    const toIdx = lista.findIndex(i => i.id === idAlvo)
    if (fromIdx === -1 || toIdx === -1) return

    const [movido] = lista.splice(fromIdx, 1)
    lista.splice(toIdx, 0, movido)

    const alterados = lista
      .map((item, idx) => ({ id: item.id, ordem: idx, mudou: item.ordem !== idx }))
      .filter(a => a.mudou)

    if (alterados.length === 0) return

    setDominios(prev => prev.map(d => {
      const ch = alterados.find(a => a.id === d.id)
      return ch ? { ...d, ordem: ch.ordem } : d
    }))

    await Promise.all(alterados.map(a => api.put(`/dominios/${a.id}`, { ordem: a.ordem })))
  }

  const tipoInfo = TIPOS.find(t => t.key === secaoAtiva)
  const isCarteiras = secaoAtiva === SECAO_CARTEIRAS

  function navegar(key) {
    setSecaoAtiva(key)
    setNovoValor('')
    setErro('')
  }

  return (
    <div className="h-full flex flex-col p-6 gap-4">
      <div className="flex items-center gap-3 shrink-0">
        <Settings size={22} className="text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Configurações</h1>
          <p className="text-gray-500 text-sm mt-0.5">Gerencie os valores dos dropdowns e as carteiras do sistema</p>
        </div>
      </div>

      <div className="flex gap-6 flex-1 min-h-0">
        {/* Sidebar */}
        <div className="w-52 shrink-0 overflow-y-auto">
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {/* Grupos de dropdowns */}
            {GRUPOS.map(g => (
              <div key={g.nome}>
                <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
                  <span className="text-gray-400 text-xs font-semibold uppercase tracking-wide">{g.nome}</span>
                </div>
                {g.tipos.map(t => (
                  <button
                    key={t.key}
                    onClick={() => navegar(t.key)}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors border-b border-gray-200 last:border-0 ${
                      secaoAtiva === t.key ? 'text-white font-semibold' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                    style={secaoAtiva === t.key ? { background: 'var(--focus-navy)' } : {}}
                  >
                    <span className="block">{t.label}</span>
                    <span className={`text-xs ${secaoAtiva === t.key ? 'text-blue-200' : 'text-gray-400'}`}>
                      {dominios.filter(d => d.tipo === t.key && d.ativo).length} itens
                    </span>
                  </button>
                ))}
              </div>
            ))}

            {/* Seção: Carteiras */}
            <div className="px-4 py-2 bg-gray-50 border-t border-b border-gray-200">
              <span className="text-gray-400 text-xs font-semibold uppercase tracking-wide">Estrutura</span>
            </div>
            <button
              onClick={() => navegar(SECAO_CARTEIRAS)}
              className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                isCarteiras ? 'text-white font-semibold' : 'text-gray-700 hover:bg-gray-50'
              }`}
              style={isCarteiras ? { background: 'var(--focus-navy)' } : {}}
            >
              <div className="flex items-center gap-2">
                <Layers size={13} className={isCarteiras ? 'text-blue-200' : 'text-gray-400'} />
                <span>Carteiras</span>
              </div>
              <span className={`text-xs ${isCarteiras ? 'text-blue-200' : 'text-gray-400'}`}>
                Gerenciar carteiras
              </span>
            </button>
          </div>
        </div>

        {/* Conteúdo */}
        <div className="flex-1 overflow-y-auto">
          {isCarteiras ? (
            <PainelCarteiras />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-gray-800 font-semibold">{tipoInfo?.label}</h2>
                <span className="text-gray-400 text-sm">{itensTipo.length} itens</span>
              </div>
              {tipoInfo?.usado && (
                <p className="text-xs text-gray-400 -mt-2">
                  Usado em: <span className="text-gray-500 font-medium">{tipoInfo.usado}</span>
                </p>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={novoValor}
                  onChange={e => { setNovoValor(e.target.value); setErro('') }}
                  onKeyDown={e => e.key === 'Enter' && adicionar()}
                  placeholder={`Novo valor para ${tipoInfo?.label}...`}
                  className="flex-1 bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
                />
                <button
                  onClick={adicionar}
                  disabled={adicionando || !novoValor.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                >
                  <Plus size={15} />
                  Adicionar
                </button>
              </div>
              {erro && <p className="text-red-500 text-sm">{erro}</p>}

              {loading ? (
                <div className="text-gray-500 text-sm py-4">Carregando...</div>
              ) : itensTipo.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
                  Nenhum item cadastrado. Adicione acima.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {itensTipo.sort((a, b) => a.ordem - b.ordem || a.valor.localeCompare(b.valor)).map(item => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      onDelete={deletar}
                      onEdit={editar}
                      isDragging={arrastandoId === item.id}
                      isDragOver={sobreId === item.id && arrastandoId !== item.id}
                      onDragStart={() => setArrastandoId(item.id)}
                      onDragOver={e => { e.preventDefault(); if (sobreId !== item.id) setSobreId(item.id) }}
                      onDrop={e => { e.preventDefault(); reordenar(item.id) }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
