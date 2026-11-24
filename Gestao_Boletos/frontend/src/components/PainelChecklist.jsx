import { useEffect, useRef, useState } from 'react'
import { Plus, Trash2, Edit2, Check, X, ClipboardList, AlertCircle, Building2, ChevronDown } from 'lucide-react'
import api from '../api'

/* ── Modal Executar Checklist ───────────────────────────────────────────── */
function ModalExecutar({ clienteId, clienteNome, itens, onClose, onSaved }) {
  const [mes, setMes] = useState(() => {
    const d = new Date()
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  })
  const [obs, setObs] = useState('')
  const [marcados, setMarcados] = useState([])
  const [saving, setSaving] = useState(false)

  const toggle = id => setMarcados(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const pct = itens.length > 0 ? Math.round((marcados.length / itens.length) * 100) : 0

  async function confirmar() {
    setSaving(true)
    try {
      const [m, a] = mes.split('/')
      const mesRef = `${a}-${m.padStart(2, '0')}`
      await api.post(`/checklist/${clienteId}/execucoes`, {
        mes_referencia: mesRef,
        observacao: obs || null,
        itens_marcados: marcados,
      })
      onSaved()
      onClose()
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[70] p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
        <div className="bg-[#1a3558] text-white p-5 rounded-t-2xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 font-bold"><ClipboardList size={18} /> Executar Checklist</div>
            <p className="text-blue-200 text-sm">{clienteNome}</p>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">Mês de Referência</label>
              <input value={mes} onChange={e => setMes(e.target.value)} placeholder="05/2026"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" />
            </div>
            <div>
              <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">Observação (Opcional)</label>
              <input value={obs} onChange={e => setObs(e.target.value)} placeholder="Alguma observação..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-green-600 font-semibold text-sm">{marcados.length}/{itens.length} — {pct}%</span>
              <div className="flex gap-3">
                <button onClick={() => setMarcados(itens.map(i => i.id))} className="text-xs text-blue-600 font-medium hover:underline">Marcar todos</button>
                <button onClick={() => setMarcados([])} className="text-xs text-gray-500 hover:underline">Desmarcar</button>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="space-y-2">
            {itens.map(item => {
              const ok = marcados.includes(item.id)
              return (
                <button key={item.id} type="button" onClick={() => toggle(item.id)}
                  className={`w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg border text-sm transition-colors ${ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-amber-50 border-amber-100 text-gray-700 hover:bg-amber-100'}`}>
                  <span className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 ${ok ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}>
                    {ok && <Check size={12} />}
                  </span>
                  {item.texto}
                </button>
              )
            })}
          </div>
        </div>
        <div className="p-4 border-t flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-gray-500 text-sm font-medium hover:text-gray-700">Cancelar</button>
          <button onClick={confirmar} disabled={saving}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold text-sm px-5 py-2 rounded-lg flex items-center gap-2">
            <Check size={15} /> {saving ? 'Salvando...' : 'Confirmar Execução'}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Campo de info estilo FocusConsulta ─────────────────────────────────── */
function InfoCampo({ label, value, wide, email }) {
  if (!value) return null
  return (
    <div className={`bg-gray-50 rounded-lg p-3 ${wide ? 'col-span-2' : ''}`}>
      <p className="text-gray-400 text-xs font-semibold uppercase tracking-wide mb-1">{label}</p>
      {email
        ? <a href={`mailto:${value}`} className="text-blue-500 text-sm font-medium">{value}</a>
        : <p className="text-gray-800 text-sm font-medium">{value}</p>
      }
    </div>
  )
}

function InfoCampoEdit({ label, field, value, onChange }) {
  return (
    <div>
      <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">{label}</label>
      <input value={value} onChange={e => onChange(field, e.target.value)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:border-blue-400" />
    </div>
  )
}

function InfoCampoEditSelect({ label, field, value, onChange, opcoes }) {
  return (
    <div>
      <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">{label}</label>
      <select value={value} onChange={e => onChange(field, e.target.value)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:border-blue-400 bg-white">
        <option value="">— selecione —</option>
        {opcoes.map(o => <option key={o} value={o}>{o}</option>)}
        {value && !opcoes.includes(value) && <option value={value}>{value}</option>}
      </select>
    </div>
  )
}

function InfoCampoEditMultiSelect({ label, field, value, onChange, opcoes }) {
  const [aberto, setAberto] = useState(false)
  const ref = useRef(null)
  const selecionados = (value || '').split(',').map(v => v.trim()).filter(Boolean)

  useEffect(() => {
    function onClickFora(e) { if (ref.current && !ref.current.contains(e.target)) setAberto(false) }
    document.addEventListener('mousedown', onClickFora)
    return () => document.removeEventListener('mousedown', onClickFora)
  }, [])

  function toggle(opcao) {
    const novo = selecionados.includes(opcao)
      ? selecionados.filter(v => v !== opcao)
      : [...selecionados, opcao]
    onChange(field, novo.join(', '))
  }

  const todasOpcoes = [...new Set([...opcoes, ...selecionados])]

  return (
    <div ref={ref} className="relative">
      <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">{label}</label>
      <button type="button" onClick={() => setAberto(a => !a)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-left flex items-center justify-between gap-2 focus:outline-none focus:border-blue-400 bg-white">
        <span className={selecionados.length ? 'text-gray-800 truncate' : 'text-gray-400'}>
          {selecionados.length ? selecionados.join(', ') : '— selecione —'}
        </span>
        <ChevronDown size={14} className="text-gray-400 shrink-0" />
      </button>
      {aberto && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {todasOpcoes.length === 0 ? (
            <p className="text-gray-400 text-sm px-3 py-2">Nenhuma opção cadastrada</p>
          ) : todasOpcoes.map(o => (
            <label key={o} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
              <input type="checkbox" checked={selecionados.includes(o)} onChange={() => toggle(o)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-400" />
              {o}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

// dd/mm/aaaa <-> aaaa-mm-dd (formato do <input type="date">)
function paraInputDate(brData) {
  const m = (brData || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ''
}
function paraDataBr(isoData) {
  const m = (isoData || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

function InfoCampoEditData({ label, field, value, onChange }) {
  return (
    <div>
      <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">{label}</label>
      <input type="date" value={paraInputDate(value)} onChange={e => onChange(field, paraDataBr(e.target.value))}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:border-blue-400" />
    </div>
  )
}


/* ── Painel principal ───────────────────────────────────────────────────── */
const PERM_PADRAO = { executarChecklist: true, adicionarItem: true, editarItem: true, editarInformacoes: true }

export default function PainelChecklist({ clienteId, clienteNome, processamento, permissoes = PERM_PADRAO }) {
  const perm = { ...PERM_PADRAO, ...permissoes }
  const [dados, setDados] = useState(null)
  const [loading, setLoading] = useState(true)
  const [novoItem, setNovoItem] = useState('')
  const [editandoItem, setEditandoItem] = useState(null)
  const [editandoTexto, setEditandoTexto] = useState('')
  const [executando, setExecutando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState({})
  const [dominios, setDominios] = useState({ BANCO: [], CONSUMO: [] })

  async function carregar() {
    setLoading(true)
    try {
      const { data } = await api.get(`/checklist/${clienteId}`)
      setDados(data)
      setForm({
        banco: data.banco || '',
        referencia: data.referencia || '',
        desconto_antecipacao: data.desconto_antecipacao || '',
        taxa_condominio: data.taxa_condominio || '',
        fundo_reserva: data.fundo_reserva || '',
        ultima_atualizacao: data.ultima_atualizacao || '',
        ultima_ago_age: data.ultima_ago_age || '',
        email_condominio: data.email_condominio || '',
        observacao_boleto: data.observacao_boleto || '',
        forma_envio_detalhe: data.forma_envio_detalhe || '',
        consumo: data.consumo || '',
      })
    } finally { setLoading(false) }
  }

  useEffect(() => { carregar() }, [clienteId])

  useEffect(() => {
    api.get('/dominios/').then(({ data }) => setDominios(d => ({ ...d, ...data }))).catch(() => {})
  }, [])

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function salvar() {
    await api.put(`/checklist/${clienteId}/detalhes`, form)
    setEditando(false)
    carregar()
  }

  async function adicionarItem() {
    if (!novoItem.trim()) return
    await api.post(`/checklist/${clienteId}/itens`, { texto: novoItem.trim(), ordem: dados?.itens?.length || 0 })
    setNovoItem('')
    carregar()
  }

  async function deletarItem(id) { await api.delete(`/checklist/itens/${id}`); carregar() }

  async function salvarEdicaoItem(id) {
    if (!editandoTexto.trim()) return
    await api.put(`/checklist/itens/${id}`, { texto: editandoTexto.trim(), ordem: 0 })
    setEditandoItem(null); carregar()
  }

  if (loading) return <div className="flex items-center justify-center h-32 text-gray-400 text-sm">Carregando...</div>

  const formaEnvio = processamento?.cliente_boleto_impresso
    ? (dados?.forma_envio_detalhe || 'Boletos Impressos')
    : 'Digital'

  return (
    <div className="h-full overflow-y-auto space-y-5 pr-1">
      {/* Header estilo FocusConsulta */}
      <div className="bg-[#1a3558] rounded-xl p-5 text-white">
        <h2 className="text-xl font-bold">{clienteNome}</h2>
        <div className="flex items-center gap-1.5 mt-1 text-blue-200 text-sm">
          <Building2 size={14} />
          <span>{dados?.banco || 'Banco não informado'}</span>
        </div>
      </div>

      {/* Seção: Informações Principais */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Informações Principais</p>
          {perm.editarInformacoes && (
            <button onClick={() => setEditando(!editando)} className="text-blue-500 hover:text-blue-700 text-xs font-semibold">
              {editando ? 'Cancelar' : 'Editar'}
            </button>
          )}
        </div>

        {editando ? (
          <div className="space-y-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
            <div className="grid grid-cols-2 gap-3">
              <InfoCampoEditSelect label="Banco" field="banco" value={form.banco} onChange={setF} opcoes={dominios.BANCO || []} />
              <InfoCampoEdit label="Ref. Lançamento" field="referencia" value={form.referencia} onChange={setF} />
              <InfoCampoEdit label="Desconto de Antecipação" field="desconto_antecipacao" value={form.desconto_antecipacao} onChange={setF} />
              <InfoCampoEdit label="Forma de Envio (detalhe)" field="forma_envio_detalhe" value={form.forma_envio_detalhe} onChange={setF} />
              <InfoCampoEditMultiSelect label="Consumo" field="consumo" value={form.consumo} onChange={setF} opcoes={dominios.CONSUMO || []} />
              <InfoCampoEdit label="Taxa de Condomínio" field="taxa_condominio" value={form.taxa_condominio} onChange={setF} />
              <InfoCampoEdit label="Fundo de Reserva" field="fundo_reserva" value={form.fundo_reserva} onChange={setF} />
              <InfoCampoEditData label="Última Atualização" field="ultima_atualizacao" value={form.ultima_atualizacao} onChange={setF} />
              <InfoCampoEditData label="Última AGO/AGE" field="ultima_ago_age" value={form.ultima_ago_age} onChange={setF} />
              <InfoCampoEdit label="E-mail do Condomínio" field="email_condominio" value={form.email_condominio} onChange={setF} />
            </div>
            <div>
              <label className="text-gray-500 text-xs font-semibold uppercase block mb-1">Observação</label>
              <textarea value={form.observacao_boleto} onChange={e => setF('observacao_boleto', e.target.value)}
                rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400 resize-none" />
            </div>
            <button onClick={salvar} className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg w-full">
              Salvar
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <InfoCampo label="Vencimento" value={processamento?.cliente_vencimento} />
              <InfoCampo label="Ref. Lançamento" value={dados?.referencia} />
              <InfoCampo label="Desconto de Antecipação" value={dados?.desconto_antecipacao} wide />
              <InfoCampo label="Total de Unidades" value={processamento?.cliente_qtd_boletos?.toString()} />
              <InfoCampo label="Forma de Envio" value={formaEnvio} />
            </div>

            {dados?.consumo && (
              <InfoCampo label="Consumo" value={dados?.consumo} wide />
            )}

            {(dados?.taxa_condominio || dados?.fundo_reserva) && (
              <>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-wider pt-1">Taxas</p>
                <div className="grid grid-cols-2 gap-2">
                  <InfoCampo label="Taxa de Condomínio" value={dados?.taxa_condominio} />
                  <InfoCampo label="Fundo de Reserva" value={dados?.fundo_reserva} />
                </div>
              </>
            )}

            {(dados?.ultima_atualizacao || dados?.ultima_ago_age) && (
              <>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-wider pt-1">Atualizações</p>
                <div className="grid grid-cols-2 gap-2">
                  <InfoCampo label="Última Atualização" value={dados?.ultima_atualizacao} />
                  <InfoCampo label="Última AGO/AGE" value={dados?.ultima_ago_age} />
                </div>
              </>
            )}

            {dados?.email_condominio && (
              <InfoCampo label="E-mail do Condomínio" value={dados.email_condominio} wide email />
            )}

            {dados?.observacao_boleto && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-start gap-2">
                <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{dados.observacao_boleto}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Checklist */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">
            Checklist / Particularidades
            {dados?.itens?.length > 0 && <span className="ml-1 text-gray-400 font-normal">({dados.itens.length})</span>}
          </p>
          {dados?.itens?.length > 0 && perm.executarChecklist && (
            <button onClick={() => setExecutando(true)}
              className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors">
              <ClipboardList size={13} /> Executar
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          {dados?.itens?.map(item => (
            <div key={item.id} className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5 flex items-start gap-2 group">
              {editandoItem === item.id ? (
                <>
                  <input autoFocus value={editandoTexto} onChange={e => setEditandoTexto(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') salvarEdicaoItem(item.id); if (e.key === 'Escape') setEditandoItem(null) }}
                    className="flex-1 bg-white border border-amber-300 rounded px-2 py-0.5 text-sm focus:outline-none" />
                  <button onClick={() => salvarEdicaoItem(item.id)} className="text-green-500 hover:text-green-700 shrink-0"><Check size={14} /></button>
                  <button onClick={() => setEditandoItem(null)} className="text-gray-400 hover:text-gray-600 shrink-0"><X size={14} /></button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-gray-700 text-sm leading-relaxed">{item.texto}</span>
                  {perm.editarItem && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button onClick={() => { setEditandoItem(item.id); setEditandoTexto(item.texto) }} className="text-gray-400 hover:text-blue-500"><Edit2 size={12} /></button>
                      <button onClick={() => deletarItem(item.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={12} /></button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          {dados?.itens?.length === 0 && (
            <p className="text-gray-400 text-sm text-center py-3 bg-gray-50 rounded-lg">Nenhum item cadastrado</p>
          )}
        </div>

        {perm.adicionarItem && (
          <div className="flex gap-2 mt-2">
            <input value={novoItem} onChange={e => setNovoItem(e.target.value)} onKeyDown={e => e.key === 'Enter' && adicionarItem()}
              placeholder="Adicionar particularidade..."
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400" />
            <button onClick={adicionarItem} disabled={!novoItem.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-3 py-2 rounded-lg">
              <Plus size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Histórico */}
      {dados?.execucoes?.length > 0 && (
        <div>
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
            Histórico de Checklist
            <span className="ml-1 text-gray-400 font-normal">({dados.execucoes.length} execução{dados.execucoes.length !== 1 ? 'ões' : ''})</span>
          </p>
          <div className="space-y-1.5">
            {dados.execucoes.slice(0, 6).map(ex => (
              <div key={ex.id} className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-semibold">{ex.mes_referencia}</span>
                  <span className={`font-bold ${ex.itens_concluidos === ex.total_itens ? 'text-green-600' : 'text-orange-500'}`}>
                    {ex.itens_concluidos}/{ex.total_itens} ({ex.total_itens > 0 ? Math.round(ex.itens_concluidos / ex.total_itens * 100) : 0}%)
                  </span>
                  <span className="text-gray-400 text-xs">{ex.criado_em}</span>
                </div>
                {ex.usuario_nome && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ background: 'var(--focus-navy)', fontSize: '9px' }}>
                      {ex.usuario_nome[0].toUpperCase()}
                    </div>
                    <span className="text-xs text-gray-500">{ex.usuario_nome}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {executando && (
        <ModalExecutar clienteId={clienteId} clienteNome={clienteNome} itens={dados?.itens || []}
          onClose={() => setExecutando(false)} onSaved={carregar} />
      )}
    </div>
  )
}
