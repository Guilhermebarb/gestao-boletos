import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, X, Trash2, Download, RefreshCw } from 'lucide-react'
import api from '../api'

const GRUPOS = ['G-0', 'G-1', 'G-2', 'G-3', 'G-4', 'G-5', 'G-6', 'G-7', 'G-8', 'G-9', 'CARNÊ']
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB']

const GRUPO_CORES = {
  'G-0':  { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200' },
  'G-1':  { bg: 'bg-violet-100', text: 'text-violet-700', border: 'border-violet-200' },
  'G-2':  { bg: 'bg-cyan-100',   text: 'text-cyan-700',   border: 'border-cyan-200' },
  'G-3':  { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200' },
  'G-4':  { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200' },
  'G-5':  { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
  'G-6':  { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  'G-7':  { bg: 'bg-red-100',    text: 'text-red-700',    border: 'border-red-200' },
  'G-8':  { bg: 'bg-pink-100',   text: 'text-pink-700',   border: 'border-pink-200' },
  'G-9':  { bg: 'bg-rose-100',   text: 'text-rose-700',   border: 'border-rose-200' },
  'CARNÊ':{ bg: 'bg-slate-100',  text: 'text-slate-700',  border: 'border-slate-200' },
}

function toISO(ano, mes, dia) {
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

function buildCalendarDays(ano, mes) {
  const primeiroDia = new Date(ano, mes - 1, 1).getDay()
  const totalDias = new Date(ano, mes, 0).getDate()
  const totalDiasAnterior = new Date(ano, mes - 1, 0).getDate()
  const dias = []

  for (let i = primeiroDia - 1; i >= 0; i--) {
    dias.push({ dia: totalDiasAnterior - i, mesAtual: false })
  }
  for (let d = 1; d <= totalDias; d++) {
    dias.push({ dia: d, mesAtual: true })
  }
  const restante = 42 - dias.length
  for (let d = 1; d <= restante; d++) {
    dias.push({ dia: d, mesAtual: false })
  }
  return dias
}

function ModalGrupo({ grupo, dados, ano, mes, onClose, onSave }) {
  const [form, setForm] = useState({
    dt_processamento: dados?.dt_processamento || '',
    dt_remessa: dados?.dt_remessa || '',
  })
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setErro('')
    try {
      const { data } = await api.post('/calendario/grupos', {
        grupo, ano, mes,
        dt_processamento: form.dt_processamento || null,
        dt_remessa: form.dt_remessa || null,
      })
      onSave(data)
    } catch {
      setErro('Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  const inp = "w-full bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
  const lbl = "text-gray-500 text-xs font-medium block mb-1"
  const cor = GRUPO_CORES[grupo] || GRUPO_CORES['CARNÊ']

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl w-full max-w-sm">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className={`${cor.bg} ${cor.text} ${cor.border} border text-sm font-bold px-3 py-1 rounded-lg`}>
              {grupo}
            </span>
            <span className="text-gray-500 text-sm">{MESES[mes - 1]} {ano}</span>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 p-1 transition-colors"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className={lbl}>Data de Processamento</label>
            <input type="date" value={form.dt_processamento} onChange={e => setForm(f => ({ ...f, dt_processamento: e.target.value }))} className={inp} />
          </div>
          <div>
            <label className={lbl}>Data de Remessa</label>
            <input type="date" value={form.dt_remessa} onChange={e => setForm(f => ({ ...f, dt_remessa: e.target.value }))} className={inp} />
          </div>
          {erro && <p className="text-red-500 text-sm">{erro}</p>}
        </div>
        <div className="p-5 border-t border-gray-200 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-800 text-sm transition-colors">Cancelar</button>
          <button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}

function ModalFeriado({ onClose, onSave }) {
  const [form, setForm] = useState({ data: '', descricao: '' })
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSave(e) {
    e.preventDefault()
    if (!form.data) { setErro('Data é obrigatória'); return }
    setSaving(true)
    setErro('')
    try {
      const { data } = await api.post('/calendario/feriados', form)
      onSave(data)
    } catch {
      setErro('Erro ao salvar. Verifique se a data já está cadastrada.')
    } finally {
      setSaving(false)
    }
  }

  const inp = "w-full bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
  const lbl = "text-gray-500 text-xs font-medium block mb-1"

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl w-full max-w-sm">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-gray-800 font-bold">Novo Feriado</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 p-1 transition-colors"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className={lbl}>Data *</label>
            <input type="date" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} className={inp} required />
          </div>
          <div>
            <label className={lbl}>Descrição</label>
            <input type="text" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} className={inp} placeholder="Ex: Natal" />
          </div>
          {erro && <p className="text-red-500 text-sm">{erro}</p>}
        </div>
        <div className="p-5 border-t border-gray-200 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-800 text-sm transition-colors">Cancelar</button>
          <button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-colors">
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Calendario() {
  const hoje = new Date()
  const [ano, setAno] = useState(hoje.getFullYear())
  const [mes, setMes] = useState(hoje.getMonth() + 1)
  const [grupos, setGrupos] = useState([])
  const [feriados, setFeriados] = useState([])
  const [loading, setLoading] = useState(true)
  const [editandoGrupo, setEditandoGrupo] = useState(null)
  const [addFeriado, setAddFeriado] = useState(false)
  const [importando, setImportando] = useState(false)
  const [msgImport, setMsgImport] = useState('')

  async function carregar() {
    setLoading(true)
    try {
      const [gRes, fRes] = await Promise.all([
        api.get(`/calendario/grupos/${ano}/${mes}`),
        api.get('/calendario/feriados'),
      ])
      setGrupos(gRes.data)
      setFeriados(fRes.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [ano, mes])

  function navMes(delta) {
    let nm = mes + delta
    let na = ano
    if (nm < 1) { nm = 12; na -= 1 }
    if (nm > 12) { nm = 1; na += 1 }
    setMes(nm)
    setAno(na)
  }

  function getDadosGrupo(g) {
    return grupos.find(x => x.grupo === g) || null
  }

  function getGruposDia(isoDate) {
    return grupos.filter(g => g.dt_processamento === isoDate || g.dt_remessa === isoDate)
  }

  function getFeriadoDia(isoDate) {
    return feriados.find(f => f.data === isoDate) || null
  }

  function handleGrupoSaved(data) {
    setGrupos(prev => {
      const existe = prev.find(g => g.grupo === data.grupo)
      return existe ? prev.map(g => g.grupo === data.grupo ? data : g) : [...prev, data]
    })
    setEditandoGrupo(null)
  }

  async function removerFeriado(id) {
    try {
      await api.delete(`/calendario/feriados/${id}`)
      setFeriados(prev => prev.filter(f => f.id !== id))
    } catch { /* silent */ }
  }

  function handleFeriadoSaved(data) {
    setFeriados(prev => [...prev, data].sort((a, b) => a.data.localeCompare(b.data)))
    setAddFeriado(false)
  }

  // Feriados distritais do DF (Lei Distrital — fixos por ano)
  function feriadosDF(a) {
    return [
      { date: `${a}-04-21`, name: 'Aniversário de Brasília' },
      { date: `${a}-11-30`, name: 'Dia do Evangélico (DF)' },
      { date: `${a}-12-08`, name: 'Nossa Senhora da Conceição (DF)' },
    ]
  }

  async function importarFeriadosNacionais() {
    setImportando(true)
    setMsgImport('')
    try {
      let nacionais = []
      try {
        const res = await fetch(`https://brasilapi.com.br/api/feriados/v1/${ano}`)
        if (res.ok) nacionais = await res.json()
      } catch { /* API indisponível, continua só com distritais */ }

      // Distritais fixos do DF
      const distritais = feriadosDF(ano)

      // Mescla: se a data já existe nos nacionais, combina o nome (ex: Tiradentes + Aniversário de Brasília)
      const todos = [...nacionais]
      distritais.forEach(d => {
        const nacional = todos.find(n => n.date === d.date)
        if (nacional) {
          nacional.name = `${nacional.name} / ${d.name}`
        } else {
          todos.push(d)
        }
      })

      const datasExistentes = new Set(feriados.map(f => f.data))
      let criados = 0

      for (const f of todos) {
        if (!datasExistentes.has(f.date)) {
          try {
            const { data } = await api.post('/calendario/feriados', {
              data: f.date,
              descricao: f.name,
            })
            setFeriados(prev => [...prev, data].sort((a, b) => a.data.localeCompare(b.data)))
            criados++
          } catch { /* duplicata ou erro, ignora */ }
        }
      }

      setMsgImport(criados > 0
        ? `✓ ${criados} feriado${criados > 1 ? 's' : ''} importado${criados > 1 ? 's' : ''} para ${ano} (nacionais + DF)`
        : `Todos os feriados de ${ano} já estão cadastrados`
      )
    } catch {
      setMsgImport('Erro ao conectar com BrasilAPI. Verifique a internet.')
    } finally {
      setImportando(false)
      setTimeout(() => setMsgImport(''), 5000)
    }
  }

  const diasCalendario = buildCalendarDays(ano, mes)
  const hojeISO = hoje.toISOString().slice(0, 10)

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Calendário de Grupos</h1>
          <p className="text-gray-500 text-sm mt-0.5">Datas de processamento e remessa por grupo</p>
        </div>
        <div className="flex items-center gap-3">
          {msgImport && (
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg ${
              msgImport.startsWith('✓')
                ? 'bg-green-50 text-green-700 border border-green-200'
                : msgImport.startsWith('Todos')
                  ? 'bg-blue-50 text-blue-600 border border-blue-200'
                  : 'bg-red-50 text-red-600 border border-red-200'
            }`}>
              {msgImport}
            </span>
          )}
          <button
            onClick={importarFeriadosNacionais}
            disabled={importando}
            title={`Importar feriados nacionais de ${ano} via BrasilAPI`}
            className="border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 text-sm font-medium px-4 py-1.5 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {importando ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />}
            Feriados {ano}
          </button>
          <button
            onClick={() => setAddFeriado(true)}
            className="text-white text-sm font-semibold px-4 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
            style={{ background: 'var(--focus-navy)' }}
          >
            <Plus size={16} />
            Feriado Manual
          </button>
        </div>
      </div>

      {/* Navegação mês */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <button onClick={() => navMes(-1)} className="text-gray-500 hover:text-gray-800 transition-colors p-1 rounded-lg hover:bg-gray-50">
            <ChevronLeft size={20} />
          </button>
          <h2 className="text-gray-800 font-bold text-2xl">{MESES[mes - 1]} {ano}</h2>
          <button onClick={() => navMes(1)} className="text-gray-500 hover:text-gray-800 transition-colors p-1 rounded-lg hover:bg-gray-50">
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Cabeçalho dias da semana */}
        <div className="grid grid-cols-7 border-b border-gray-200">
          {DIAS_SEMANA.map(d => (
            <div key={d} className={`text-center py-4 text-base font-bold uppercase tracking-wide ${d === 'Dom' || d === 'Sáb' ? 'text-gray-400' : 'text-gray-700'}`}>
              {d}
            </div>
          ))}
        </div>

        {/* Grade do calendário */}
        {loading ? (
          <div className="flex items-center justify-center h-64 text-gray-500">Carregando...</div>
        ) : (
          <div className="grid grid-cols-7">
            {diasCalendario.map((item, idx) => {
              const isoDate = item.mesAtual ? toISO(ano, mes, item.dia) : null
              const gruposDia = isoDate ? getGruposDia(isoDate) : []
              const feriado = isoDate ? getFeriadoDia(isoDate) : null
              const isHoje = isoDate === hojeISO
              const isWeekend = idx % 7 === 0 || idx % 7 === 6

              return (
                <div
                  key={idx}
                  className={`min-h-36 border-b border-r border-gray-200/60 p-3 transition-colors ${
                    !item.mesAtual ? 'bg-gray-50/60' : isWeekend ? 'bg-gray-50' : 'bg-white'
                  } ${item.mesAtual ? 'hover:bg-gray-50' : ''}`}
                >
                  {/* Número do dia */}
                  <div className="flex items-start justify-between mb-2">
                    <span className={`text-lg font-bold w-9 h-9 flex items-center justify-center rounded-full ${
                      isHoje
                        ? 'bg-blue-600 text-white'
                        : !item.mesAtual
                          ? 'text-gray-300'
                          : isWeekend
                            ? 'text-gray-400'
                            : 'text-gray-700'
                    }`}>
                      {item.dia}
                    </span>
                    {feriado && (
                      <span className="text-orange-600 text-sm bg-orange-50 border border-orange-200 rounded px-2 py-0.5 leading-none truncate max-w-24" title={feriado.descricao || 'Feriado'}>
                        {feriado.descricao || 'Feriado'}
                      </span>
                    )}
                  </div>

                  {/* Grupos do dia */}
                  {item.mesAtual && gruposDia.length > 0 && (
                    <div className="space-y-1">
                      {gruposDia.map(g => {
                        const cor = GRUPO_CORES[g.grupo] || GRUPO_CORES['CARNÊ']
                        const isProc = g.dt_processamento === isoDate
                        const isRem = g.dt_remessa === isoDate
                        return (
                          <button
                            key={g.grupo}
                            onClick={() => setEditandoGrupo(g.grupo)}
                            className={`w-full text-left text-sm px-2 py-1 rounded-lg flex items-center gap-2 ${cor.bg} ${cor.text} ${cor.border} border hover:opacity-80 transition-opacity`}
                          >
                            <span className="font-bold shrink-0">{g.grupo}</span>
                            <span className="opacity-80 shrink-0 text-xs">
                              {isProc && isRem ? '● Proc+Rem' : isProc ? '● Processamento' : '● Remessa'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Célula clicável para adicionar grupo sem datas */}
                  {item.mesAtual && gruposDia.length === 0 && (
                    <div className="h-full" />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Legenda dos grupos */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-gray-800 font-semibold text-sm">Grupos</h3>
          <span className="text-gray-400 text-xs">— clique no grupo no calendário para editar as datas</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {GRUPOS.map(g => {
            const dados = getDadosGrupo(g)
            const cor = GRUPO_CORES[g] || GRUPO_CORES['CARNÊ']
            return (
              <button
                key={g}
                onClick={() => setEditandoGrupo(g)}
                className={`${cor.bg} ${cor.border} border rounded-xl px-4 py-3 text-left hover:opacity-80 transition-opacity`}
              >
                <p className={`${cor.text} font-bold text-base`}>{g}</p>
                {dados?.dt_processamento ? (
                  <p className="text-gray-700 text-sm mt-1 font-medium">
                    P {new Date(dados.dt_processamento + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    {dados.dt_remessa && (
                      <span className="block">R {new Date(dados.dt_remessa + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                    )}
                  </p>
                ) : (
                  <p className="text-gray-400 text-sm mt-1">Sem datas</p>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Feriados */}
      {feriados.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-3">Feriados</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {feriados.map(f => (
              <div key={f.id} className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
                <div>
                  <p className="text-orange-700 text-xs font-medium">
                    {new Date(f.data + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </p>
                  {f.descricao && <p className="text-gray-500 text-xs mt-0.5 truncate max-w-28">{f.descricao}</p>}
                </div>
                <button onClick={() => removerFeriado(f.id)} className="text-gray-300 hover:text-red-500 transition-colors ml-2 shrink-0" title="Remover">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {editandoGrupo && (
        <ModalGrupo
          grupo={editandoGrupo}
          dados={getDadosGrupo(editandoGrupo)}
          ano={ano}
          mes={mes}
          onClose={() => setEditandoGrupo(null)}
          onSave={handleGrupoSaved}
        />
      )}

      {addFeriado && (
        <ModalFeriado
          onClose={() => setAddFeriado(false)}
          onSave={handleFeriadoSaved}
        />
      )}
    </div>
  )
}
