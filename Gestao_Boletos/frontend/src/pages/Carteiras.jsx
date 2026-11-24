import { useEffect, useState } from 'react'
import { Layers, Plus, Trash2, Edit2, Check, ArrowRight } from 'lucide-react'
import api from '../api'

export default function Carteiras() {
  const [carteiras, setCarteiras] = useState([])
  const [clientes, setClientes] = useState([])
  const [selecionada, setSelecionada] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingClientes, setLoadingClientes] = useState(false)
  const [novaCarteira, setNovaCarteira] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [erroAdd, setErroAdd] = useState('')
  const [editandoId, setEditandoId] = useState(null)
  const [editandoNome, setEditandoNome] = useState('')

  async function carregarCarteiras(manterSelecionada) {
    setLoading(true)
    try {
      const { data } = await api.get('/carteiras/')
      setCarteiras(data)
      if (!manterSelecionada) setSelecionada(data[0] || null)
    } finally {
      setLoading(false)
    }
  }

  async function carregarClientes(carteiraId) {
    setLoadingClientes(true)
    try {
      const { data } = await api.get('/clientes/', { params: { carteira_id: carteiraId } })
      setClientes(data)
    } finally {
      setLoadingClientes(false)
    }
  }

  useEffect(() => { carregarCarteiras(false) }, [])

  useEffect(() => {
    if (selecionada) carregarClientes(selecionada.id)
    else setClientes([])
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
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Layers size={22} className="text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Carteiras</h1>
          <p className="text-gray-500 text-sm mt-0.5">Gerencie carteiras e distribua os condomínios</p>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-64 shrink-0 space-y-2">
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

          {loading ? (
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

        {/* Conteúdo */}
        <div className="flex-1">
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

              {loadingClientes ? (
                <div className="text-gray-500 text-sm py-4">Carregando...</div>
              ) : clientes.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-400 text-sm">
                  Nenhum condomínio nesta carteira.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...clientes].sort((a, b) => a.nome.localeCompare(b.nome)).map(cli => (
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
    </div>
  )
}
