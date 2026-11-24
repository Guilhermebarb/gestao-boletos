import { useEffect, useState } from 'react'
import { Users, Plus, Edit2, Search, X, ToggleLeft, ToggleRight } from 'lucide-react'
import api from '../api'

const GRUPOS = ['G-0', 'G-1', 'G-2', 'G-3', 'G-4', 'G-5', 'G-6', 'G-7', 'G-8', 'G-9', 'CARNÊ']

const FORM_VAZIO = {
  nome: '',
  carteira_id: 1,
  grupo: 'G-0',
  rota: '',
  contador: '',
  vencimento: '',
  pontualidade: '',
  qtd_boletos: '',
  boleto_impresso: false,
  taxas_consumo: true,
  atrasa_consumo: false,
  lpc_liberado: false,
  ind_lct: '',
  lcto: '',
  data_envio_consumo: '',
  data_melhor: '',
  reservas: '',
  consumo_agua: '',
  energia: '',
  gas: '',
  carregador_eletrico: '',
  outros_consumos: '',
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg border transition-colors ${
        checked
          ? 'bg-blue-100 border-blue-200 text-blue-700'
          : 'bg-white border border-gray-200 text-gray-500'
      }`}
    >
      {checked ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
      {label}
    </button>
  )
}

function ModalCliente({ cliente, onClose, onSave, carteiras }) {
  const [form, setForm] = useState(
    cliente
      ? {
          ...FORM_VAZIO,
          ...cliente,
          carteira_id: cliente.carteira_id ?? 1,
          qtd_boletos: cliente.qtd_boletos ?? '',
          ind_lct: cliente.ind_lct ?? '',
          data_melhor: cliente.data_melhor ?? '',
        }
      : { ...FORM_VAZIO }
  )
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.nome.trim()) { setErro('Nome é obrigatório'); return }
    if (form.boleto_impresso && !form.rota.trim()) { setErro('Rota é obrigatória'); return }
    setSaving(true)
    setErro('')
    try {
      const payload = {
        ...form,
        rota: form.boleto_impresso ? form.rota.trim() : 'DIGITAL',
        carteira_id: Number(form.carteira_id),
        qtd_boletos: form.qtd_boletos === '' ? null : Number(form.qtd_boletos),
        ind_lct: form.ind_lct === '' ? null : Number(form.ind_lct),
        data_melhor: form.data_melhor === '' ? null : Number(form.data_melhor),
        contador: form.contador || null,
        vencimento: form.vencimento || null,
        pontualidade: form.pontualidade || null,
        lcto: form.lcto || null,
        data_envio_consumo: form.data_envio_consumo || null,
        reservas: form.reservas || null,
        consumo_agua: form.consumo_agua || null,
        energia: form.energia || null,
        gas: form.gas || null,
        carregador_eletrico: form.carregador_eletrico || null,
        outros_consumos: form.outros_consumos || null,
      }
      const { data } = cliente
        ? await api.patch(`/clientes/${cliente.id}`, payload)
        : await api.post('/clientes/', payload)
      onSave(data, !cliente)
    } catch {
      setErro('Erro ao salvar. Verifique os dados e tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const inp = "w-full bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
  const lbl = "text-gray-500 text-xs font-medium block mb-1"
  const sec = "text-gray-700 text-xs font-semibold uppercase tracking-wider mb-3 border-b border-gray-200 pb-1"

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-gray-800 font-bold">{cliente ? 'Editar Cliente' : 'Novo Cliente'}</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 p-1 transition-colors"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-5">
          {/* Dados principais */}
          <div>
            <p className={sec}>Dados Principais</p>
            <div className="space-y-3">
              <div>
                <label className={lbl}>Nome *</label>
                <input type="text" value={form.nome} onChange={e => set('nome', e.target.value)} className={inp} required />
              </div>
              <div className={`grid gap-3 ${form.boleto_impresso ? 'grid-cols-3' : 'grid-cols-2'}`}>
                <div>
                  <label className={lbl}>Carteira *</label>
                  <select value={form.carteira_id} onChange={e => set('carteira_id', e.target.value)} className={inp}>
                    {carteiras.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className={lbl}>Grupo *</label>
                  <select value={form.grupo} onChange={e => set('grupo', e.target.value)} className={inp}>
                    {GRUPOS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                {form.boleto_impresso && (
                  <div>
                    <label className={lbl}>Rota *</label>
                    <input type="text" value={form.rota === 'DIGITAL' ? '' : form.rota} onChange={e => set('rota', e.target.value)} className={inp} required />
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={lbl}>Contador</label>
                  <input type="text" value={form.contador} onChange={e => set('contador', e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Vencimento</label>
                  <input type="text" value={form.vencimento} onChange={e => set('vencimento', e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={lbl}>Pontualidade</label>
                  <input type="text" value={form.pontualidade} onChange={e => set('pontualidade', e.target.value)} className={inp} />
                </div>
              </div>
            </div>
          </div>

          {/* Boleto */}
          <div>
            <p className={sec}>Boletos</p>
            <div className="space-y-3">
              <div>
                <label className={lbl}>Qtd. Boletos</label>
                <input type="number" min={0} value={form.qtd_boletos} onChange={e => set('qtd_boletos', e.target.value)} className={inp} />
              </div>
              <div className="flex gap-3 flex-wrap">
                <Toggle checked={form.boleto_impresso} onChange={v => setForm(f => ({ ...f, boleto_impresso: v, rota: v ? '' : 'DIGITAL' }))} label="Boleto Impresso" />
                <Toggle checked={form.taxas_consumo} onChange={v => set('taxas_consumo', v)} label="Taxas Consumo" />
                <Toggle checked={form.atrasa_consumo} onChange={v => set('atrasa_consumo', v)} label="Atrasa Consumo" />
                <Toggle checked={form.lpc_liberado} onChange={v => set('lpc_liberado', v)} label="LPC Liberado" />
              </div>
            </div>
          </div>

          {/* Consumos */}
          <div>
            <p className={sec}>Consumos</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['consumo_agua', 'Consumo Água'],
                ['energia', 'Energia'],
                ['gas', 'Gás'],
                ['carregador_eletrico', 'Carregador Elétrico'],
                ['outros_consumos', 'Outros Consumos'],
                ['data_envio_consumo', 'Data Envio Consumo'],
              ].map(([k, label]) => (
                <div key={k}>
                  <label className={lbl}>{label}</label>
                  <input type="text" value={form[k]} onChange={e => set(k, e.target.value)} className={inp} />
                </div>
              ))}
            </div>
          </div>

          {/* Outros */}
          <div>
            <p className={sec}>Outros</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={lbl}>IND LCT</label>
                <input type="number" value={form.ind_lct} onChange={e => set('ind_lct', e.target.value)} className={inp} />
              </div>
              <div>
                <label className={lbl}>LCTO</label>
                <input type="text" value={form.lcto} onChange={e => set('lcto', e.target.value)} className={inp} />
              </div>
              <div>
                <label className={lbl}>Data Melhor</label>
                <input type="number" value={form.data_melhor} onChange={e => set('data_melhor', e.target.value)} className={inp} />
              </div>
            </div>
            <div className="mt-3">
              <label className={lbl}>Reservas</label>
              <input type="text" value={form.reservas} onChange={e => set('reservas', e.target.value)} className={inp} />
            </div>
          </div>

          {erro && <p className="text-red-500 text-sm">{erro}</p>}
        </div>

        <div className="p-5 border-t border-gray-200 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-800 text-sm transition-colors">Cancelar</button>
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Clientes() {
  const [clientes, setClientes] = useState([])
  const [carteiras, setCarteiras] = useState([])
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(null)
  const [criando, setCriando] = useState(false)
  const [filtros, setFiltros] = useState({ busca: '', carteira: '', grupo: '', ativo: true })

  useEffect(() => {
    api.get('/carteiras/').then(({ data }) => setCarteiras(data))
  }, [])

  async function carregar() {
    setLoading(true)
    try {
      const { data } = await api.get('/clientes/', { params: { ativo: filtros.ativo } })
      setClientes(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [filtros.ativo])

  function setFiltro(k, v) { setFiltros(f => ({ ...f, [k]: v })) }

  async function toggleAtivo(cliente) {
    try {
      if (cliente.ativo) {
        await api.delete(`/clientes/${cliente.id}`)
      } else {
        await api.patch(`/clientes/${cliente.id}`, { ativo: true })
      }
      carregar()
    } catch { /* silent */ }
  }

  function handleSaved(data, isNovo) {
    if (isNovo) {
      setClientes(prev => [data, ...prev].sort((a, b) => a.nome.localeCompare(b.nome)))
    } else {
      setClientes(prev => prev.map(c => c.id === data.id ? data : c))
    }
    setEditando(null)
    setCriando(false)
  }

  const filtrados = clientes.filter(c => {
    if (filtros.carteira && c.carteira_nome !== filtros.carteira) return false
    if (filtros.grupo && c.grupo !== filtros.grupo) return false
    if (filtros.busca && !c.nome.toLowerCase().includes(filtros.busca.toLowerCase())) return false
    return true
  })

  const temFiltro = filtros.busca || filtros.carteira || filtros.grupo
  const selectCls = "bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#1a3558]"

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Clientes</h1>
          <p className="text-gray-500 text-sm mt-0.5">{clientes.length} clientes {filtros.ativo ? 'ativos' : 'inativos'}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setFiltro('ativo', !filtros.ativo)}
            className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${filtros.ativo ? 'border-green-300 text-green-700 bg-green-50' : 'border-gray-200 text-gray-500 hover:text-gray-800'}`}
          >
            {filtros.ativo ? 'Ativos' : 'Inativos'}
          </button>
          <button
            onClick={() => setCriando(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            Novo Cliente
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 flex-1 min-w-52">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Buscar por nome..."
            value={filtros.busca}
            onChange={e => setFiltro('busca', e.target.value)}
            className="bg-transparent text-gray-800 text-sm focus:outline-none w-full"
          />
          {filtros.busca && (
            <button onClick={() => setFiltro('busca', '')} className="text-gray-400 hover:text-gray-800"><X size={13} /></button>
          )}
        </div>
        <select value={filtros.carteira} onChange={e => setFiltro('carteira', e.target.value)} className={selectCls}>
          <option value="">Todas carteiras</option>
          {carteiras.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}
        </select>
        <select value={filtros.grupo} onChange={e => setFiltro('grupo', e.target.value)} className={selectCls}>
          <option value="">Todos grupos</option>
          {GRUPOS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        {temFiltro && (
          <button
            onClick={() => setFiltros(f => ({ ...f, busca: '', carteira: '', grupo: '' }))}
            className="text-gray-500 hover:text-gray-800 text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
          >
            Limpar
          </button>
        )}
        {temFiltro && <span className="text-gray-400 text-sm">{filtrados.length} de {clientes.length}</span>}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-500">Carregando...</div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <Users size={40} className="text-gray-400 mx-auto mb-3" />
          <p className="text-gray-800 font-semibold">Nenhum cliente encontrado</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase tracking-wide bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium">Nome</th>
                  <th className="text-left px-4 py-3 font-medium">Carteira</th>
                  <th className="text-left px-4 py-3 font-medium">Grupo</th>
                  <th className="text-left px-4 py-3 font-medium">Rota</th>
                  <th className="text-left px-4 py-3 font-medium">Contador</th>
                  <th className="text-center px-4 py-3 font-medium">Boletos</th>
                  <th className="text-center px-4 py-3 font-medium">Impresso</th>
                  <th className="text-center px-4 py-3 font-medium">Consumos</th>
                  <th className="text-center px-4 py-3 font-medium">Data Melhor</th>
                  <th className="px-4 py-3 w-16"></th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c, i) => (
                  <tr
                    key={c.id}
                    className={`border-b border-gray-200/60 hover:bg-gray-50 transition-colors cursor-pointer ${i % 2 !== 0 ? 'bg-gray-50/40' : ''}`}
                    onClick={() => setEditando(c)}
                  >
                    <td className="px-4 py-2.5 text-gray-800 font-medium max-w-60 truncate">{c.nome}</td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs whitespace-nowrap">{c.carteira_nome}</td>
                    <td className="px-4 py-2.5 text-gray-700 whitespace-nowrap">{c.grupo}</td>
                    <td className="px-4 py-2.5 text-gray-500">{c.rota}</td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs">{c.contador || '—'}</td>
                    <td className="px-4 py-2.5 text-center text-gray-700">{c.qtd_boletos ?? '—'}</td>
                    <td className="px-4 py-2.5 text-center text-sm">
                      {c.boleto_impresso ? <span className="text-blue-600">Físico</span> : <span className="text-gray-400">Digital</span>}
                    </td>
                    <td className="px-4 py-2.5 text-center text-sm">
                      {c.taxas_consumo ? <span className="text-green-600 text-xs">Sim</span> : <span className="text-gray-300 text-xs">Não</span>}
                    </td>
                    <td className="px-4 py-2.5 text-center text-gray-700">{c.data_melhor ?? '—'}</td>
                    <td className="px-4 py-2.5" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditando(c)}
                          className="text-gray-400 hover:text-blue-600 transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => toggleAtivo(c)}
                          className={`transition-colors text-xs ${c.ativo ? 'text-gray-300 hover:text-red-500' : 'text-gray-300 hover:text-green-600'}`}
                          title={c.ativo ? 'Desativar' : 'Ativar'}
                        >
                          {c.ativo ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(criando || editando) && (
        <ModalCliente
          cliente={editando}
          onClose={() => { setEditando(null); setCriando(false) }}
          onSave={handleSaved}
          carteiras={carteiras}
        />
      )}
    </div>
  )
}
