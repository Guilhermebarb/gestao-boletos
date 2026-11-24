import { useEffect, useState } from 'react'
import { FileText, Plus, Edit2, Search, RefreshCw, X } from 'lucide-react'
import api from '../api'
import PainelChecklist from '../components/PainelChecklist'
import { useMes } from '../MesContext'
import { usePermissao } from '../hooks/usePermissao'
import { useAuth } from '../AuthContext'

const GRUPOS = ['G-0', 'G-1', 'G-2', 'G-3', 'G-4', 'G-5', 'G-6', 'G-7', 'G-8', 'G-9', 'CARNÊ']
const MESES_LABEL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

const DOMINIOS_PADRAO = {
  SITUACAO: ['NÃO INICIADO', 'EM PROCESSAMENTO', 'CONCLUIDO', 'PENDÊNCIA'],
  STATUS_CONSUMOS: ['NÃO INICIADO', 'EM PREPARAÇÃO', 'IMPORTADO', 'PENDENCIA'],
  STATUS_CONTABIL: [],
  CHECK_STATUS: ['SIM - REALIZADO', 'NÃO REALIZADO'],
  RESPONSAVEL: [],
  PENDENCIA: [],
}

const SITUACAO_STYLE = {
  'CONCLUIDO': 'bg-green-100 text-green-700 border-green-200',
  'EM PROCESSAMENTO': 'bg-blue-100 text-blue-700 border-blue-200',
  'NÃO INICIADO': 'bg-gray-100 text-gray-600 border-gray-200',
  'PENDÊNCIA': 'bg-yellow-100 text-yellow-700 border-yellow-200',
}

function BadgeSituacao({ status }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${SITUACAO_STYLE[status] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>
      {status}
    </span>
  )
}

function BadgeEnvio({ boleto_impresso, rota, concluido }) {
  const digital = !boleto_impresso || rota === 'DIGITAL'
  const impresso = boleto_impresso && rota !== 'DIGITAL'
  const correio = rota === 'CORREIO'
  const ambos = boleto_impresso && rota === 'DIGITAL'   // edge case

  if (correio) return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: '#ef4444' }}>
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: '#ef4444' }} />
      Correio
    </span>
  )
  if (ambos) return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
      <span className="flex gap-0.5">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#9333ea' }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#3b82f6' }} />
      </span>
      Digital+Impresso
    </span>
  )
  if (impresso) return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: '#9333ea' }}>
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: '#9333ea' }} />
      Impresso
    </span>
  )
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: '#3b82f6' }}>
      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: '#3b82f6' }} />
      Digital
    </span>
  )
}

function ResumoCard({ label, value, color }) {
  const cores = { slate: 'text-gray-500', blue: 'text-blue-600', green: 'text-green-600', yellow: 'text-yellow-600' }
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
      <p className={`text-2xl font-bold ${cores[color]}`}>{value}</p>
      <p className="text-gray-500 text-xs mt-1">{label}</p>
    </div>
  )
}

function contarPendencias(p) {
  return [p.pendencia_01, p.pendencia_02, p.pendencia_03, p.pendencia_04, p.pendencia_05].filter(Boolean).length
}

function fmtData(d) {
  return d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—'
}

function BadgePrazo({ dataRealizado, prazo }) {
  if (!prazo) return null
  const data = new Date(prazo + 'T00:00:00').toLocaleDateString('pt-BR')
  if (!dataRealizado) return (
    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-lg border bg-gray-50 text-gray-500 border-gray-200 font-medium whitespace-nowrap">
      📅 {data}
    </span>
  )
  const dentroDoP = dataRealizado <= prazo
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm px-3 py-1 rounded-lg border font-semibold whitespace-nowrap ${
      dentroDoP
        ? 'bg-green-50 text-green-700 border-green-200'
        : 'bg-red-50 text-red-600 border-red-200'
    }`}>
      {dentroDoP ? '✓ Dentro do prazo' : '✗ Fora do prazo'} · {data}
    </span>
  )
}

function SelectOpcao({ label, value, onChange, opcoes, className }) {
  const inp = className || "w-full bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
  return (
    <div>
      <label className="text-gray-500 text-xs font-medium block mb-1">{label}</label>
      <select value={value || ''} onChange={e => onChange(e.target.value)} className={inp}>
        <option value="">— selecione —</option>
        {opcoes.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

// Dropdown de Situação com fluxo sequencial: só libera a etapa atual, a próxima
// e PENDÊNCIA (exceção que pausa o fluxo e pode ser retomado de onde parou).
// Admins (irrestrito=true) podem mudar para qualquer etapa a qualquer momento.
function SelectSituacao({ value, situacaoAnteriorPendencia, onChange, opcoes, className, irrestrito }) {
  const SEQ = opcoes.filter(o => o !== 'PENDÊNCIA')
  const etapaEfetiva = value === 'PENDÊNCIA' ? (situacaoAnteriorPendencia || SEQ[0]) : value
  const idx = SEQ.indexOf(etapaEfetiva)
  const liberados = new Set([etapaEfetiva, SEQ[idx + 1]].filter(Boolean))
  liberados.add('PENDÊNCIA')
  liberados.add(value)

  function rotulo(o) {
    if (irrestrito || liberados.has(o)) return o
    const i = SEQ.indexOf(o)
    return i !== -1 && i < idx ? `${o} (concluído)` : `${o} (bloqueado)`
  }

  return (
    <div>
      <label className="text-gray-500 text-xs font-medium block mb-1">Situação</label>
      <select value={value || ''} onChange={e => onChange(e.target.value)} className={className}>
        <option value="">— selecione —</option>
        {opcoes.map(o => (
          <option key={o} value={o} disabled={!irrestrito && !liberados.has(o)}>
            {rotulo(o)}
          </option>
        ))}
      </select>
    </div>
  )
}

// Linha do tempo de mudanças de Situação (quem marcou cada etapa, quando)
function LinhaDoTempoStatus({ processamentoId }) {
  const [historico, setHistorico] = useState([])

  useEffect(() => {
    if (!processamentoId) return
    api.get(`/processamentos/${processamentoId}/historico`).then(({ data }) => setHistorico(data)).catch(() => {})
  }, [processamentoId])

  if (historico.length === 0) {
    return <p className="text-gray-400 text-sm text-center py-6">Nenhuma alteração registrada ainda</p>
  }

  return (
    <div className="space-y-1.5">
      {historico.map((h, i) => (
        <div key={i} className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-sm">
          <p className="text-gray-700 font-semibold">{h.situacao}</p>
          <p className="text-gray-400 text-xs">{h.criado_em}</p>
          {h.usuario_nome && (
            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-4 h-4 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                style={{ background: 'var(--focus-navy)', fontSize: '9px' }}>
                {h.usuario_nome[0].toUpperCase()}
              </div>
              <span className="text-xs text-gray-500">{h.usuario_nome}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function ModalEdicao({ processamento, dominios, onClose, onSave, somenteLeitura }) {
  const { pode } = usePermissao()
  const { usuario } = useAuth()
  const { mes } = useMes()
  const [form, setForm] = useState({
    situacao: processamento.situacao || 'NÃO INICIADO',
    situacao_anterior_pendencia: processamento.situacao_anterior_pendencia || '',
    competencia_apl: processamento.competencia_apl || '',
    data_processamento: processamento.data_processamento || '',
    prazo_impresso: processamento.prazo_impresso || '',
    data_envio_email: processamento.data_envio_email || '',
    prazo_email: processamento.prazo_email || '',
    check_status: processamento.check_status || '',
    responsavel_check: processamento.responsavel_check || '',
    status_contabil: processamento.status_contabil || '',
    status_consumos: processamento.status_consumos || '',
    responsavel_importacao: processamento.responsavel_importacao || '',
    pendencia_01: processamento.pendencia_01 || '',
    pendencia_02: processamento.pendencia_02 || '',
    pendencia_03: processamento.pendencia_03 || '',
    pendencia_04: processamento.pendencia_04 || '',
    pendencia_05: processamento.pendencia_05 || '',
  })
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')

  // Busca datas do calendário do grupo e preenche prazos automaticamente
  useEffect(() => {
    const [ano, m] = mes.split('-')
    api.get(`/calendario/grupos/${ano}/${m}`)
      .then(({ data }) => {
        const grupo = processamento.cliente_grupo
        const cal = data.find(g => g.grupo === grupo)
        if (!cal) return
        setForm(f => ({
          ...f,
          prazo_impresso: f.prazo_impresso || cal.dt_processamento || '',
          prazo_email:    f.prazo_email    || cal.dt_remessa       || '',
        }))
      })
      .catch(() => {})
  }, [])

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  async function handleSave() {
    setSaving(true)
    setErro('')
    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])
      )
      const { data } = await api.patch(`/processamentos/${processamento.id}`, payload)
      onSave(data)
    } catch {
      setErro('Erro ao salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const inp = `w-full border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558] ${somenteLeitura ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`
  const lbl = "text-gray-500 text-xs font-medium block mb-1"
  const dom = (tipo) => dominios[tipo] || DOMINIOS_PADRAO[tipo] || []

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3">
      <div className="flex gap-4 w-full max-w-[1400px] h-[94vh]">

      {/* ── Painel esquerdo: formulário ───────────────────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl flex flex-col w-[580px] shrink-0">
        <div style={{background:'var(--focus-navy)'}} className="p-5 rounded-t-2xl border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-lg">{processamento.cliente_nome}</h2>
            <p className="text-blue-200 text-sm">{processamento.cliente_carteira} · {processamento.cliente_grupo} · Rota {processamento.cliente_rota}</p>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white p-1 transition-colors"><X size={18} /></button>
        </div>

        <div className="flex flex-1 overflow-hidden">
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          <SelectSituacao
            value={form.situacao}
            situacaoAnteriorPendencia={form.situacao_anterior_pendencia}
            onChange={v => set('situacao', v)}
            opcoes={dom('SITUACAO')}
            irrestrito={!!usuario?.is_admin}
            className={inp}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Data Processamento / Impressão</label>
              <input type="date" value={form.data_processamento} onChange={e => set('data_processamento', e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Prazo Impresso</label>
              <BadgePrazo dataRealizado={form.data_processamento} prazo={form.prazo_impresso} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>Data Envio E-mail</label>
              <input type="date" value={form.data_envio_email} onChange={e => set('data_envio_email', e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Prazo E-mail</label>
              <BadgePrazo dataRealizado={form.data_envio_email} prazo={form.prazo_email} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectOpcao label="Check Status" value={form.check_status} onChange={v => set('check_status', v)} opcoes={dom('CHECK_STATUS')} className={inp} />
            <SelectOpcao label="Responsável Check" value={form.responsavel_check} onChange={v => set('responsavel_check', v)} opcoes={dom('RESPONSAVEL')} className={inp} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectOpcao label="Status Contábil" value={form.status_contabil} onChange={v => set('status_contabil', v)} opcoes={dom('STATUS_CONTABIL')} className={inp} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <SelectOpcao label="Status Consumos" value={form.status_consumos} onChange={v => set('status_consumos', v)} opcoes={dom('STATUS_CONSUMOS')} className={inp} />
            <SelectOpcao label="Responsável Importação" value={form.responsavel_importacao} onChange={v => set('responsavel_importacao', v)} opcoes={dom('RESPONSAVEL_IMPORTACAO')} className={inp} />
          </div>

          <div>
            <label className={lbl}>Competência APL</label>
            <input type="text" value={form.competencia_apl} onChange={e => set('competencia_apl', e.target.value)} className={inp} />
          </div>

          <div>
            <label className={lbl}>Pendências</label>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(i => (
                <SelectOpcao
                  key={i}
                  label=""
                  value={form[`pendencia_0${i}`]}
                  onChange={v => set(`pendencia_0${i}`, v)}
                  opcoes={dom('PENDENCIA')}
                  className={inp}
                />
              ))}
            </div>
          </div>

          {erro && <p className="text-red-500 text-sm">{erro}</p>}
        </div>
        </div> {/* fim flex-1 */}

        <div className="p-5 border-t border-gray-200 flex items-center justify-between">
          {somenteLeitura && (
            <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              Somente visualização
            </span>
          )}
          <div className="flex gap-3 ml-auto">
            <button onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-800 text-sm transition-colors">
              {somenteLeitura ? 'Fechar' : 'Cancelar'}
            </button>
            {!somenteLeitura && (
              <button onClick={handleSave} disabled={saving}
                style={{background:'var(--focus-navy)'}}
                className="hover:opacity-90 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2 rounded-lg transition-opacity">
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Painel direito: FocusConsulta details ─────────────────── */}
      <div className="bg-white rounded-2xl flex-1 overflow-hidden flex flex-col shadow-xl">
        <div className="flex-1 overflow-y-auto p-6">
          <PainelChecklist
            clienteId={processamento.cliente_id}
            clienteNome={processamento.cliente_nome}
            processamento={processamento}
            permissoes={{
              executarChecklist:   pode('controle_mensal', 'executar_checklist'),
              adicionarItem:       pode('controle_mensal', 'adicionar_item'),
              editarItem:          pode('controle_mensal', 'editar_item'),
              editarInformacoes:   pode('controle_mensal', 'editar_informacoes'),
            }}
          />
        </div>
      </div>

      {/* ── Coluna direita: Linha do tempo do status ──────────────── */}
      <div className="bg-white border border-gray-200 rounded-2xl flex flex-col w-[260px] shrink-0">
        <div className="p-4 border-b border-gray-200">
          <p className="text-gray-500 text-xs font-bold uppercase tracking-wider">Linha do Tempo do Status</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <LinhaDoTempoStatus processamentoId={processamento.id} />
        </div>
      </div>

      </div> {/* fim flex gap-4 */}
    </div>

  )
}

export default function ControleMensal() {
  const { mes } = useMes()
  const { pode } = usePermissao()
  const podeEdit = pode('controle_mensal', 'editar')
  const [registros, setRegistros] = useState([])
  const [resumo, setResumo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [editando, setEditando] = useState(null)
  const [filtros, setFiltros] = useState({ carteira: '', grupo: '', situacao: '', busca: '' })
  const [dominios, setDominios] = useState(DOMINIOS_PADRAO)
  const [carteiras, setCarteiras] = useState([])

  useEffect(() => {
    api.get('/dominios/').then(({ data }) => setDominios({ ...DOMINIOS_PADRAO, ...data })).catch(() => {})
    api.get('/carteiras/').then(({ data }) => setCarteiras(data.map(c => c.nome))).catch(() => {})
  }, [])

  const [ano, m] = mes.split('-').map(Number)

  async function carregar() {
    setLoading(true)
    try {
      const [rRes, sumRes] = await Promise.all([
        api.get(`/processamentos/${mes}`),
        api.get(`/processamentos/resumo/${mes}`),
      ])
      setRegistros(rRes.data)
      setResumo(sumRes.data)
    } catch {
      setRegistros([])
      setResumo(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { carregar() }, [mes])

  async function gerarMes() {
    setGerando(true)
    try {
      await api.post(`/processamentos/gerar/${ano}/${m}`)
      await carregar()
    } finally {
      setGerando(false)
    }
  }

  function handleSaved(updated) {
    setRegistros(prev => prev.map(r => r.id === updated.id ? updated : r))
    setEditando(null)
  }

  function setFiltro(k, v) { setFiltros(f => ({ ...f, [k]: v })) }

  const filtrados = registros.filter(r => {
    if (filtros.carteira && r.cliente_carteira !== filtros.carteira) return false
    if (filtros.grupo && r.cliente_grupo !== filtros.grupo) return false
    if (filtros.situacao && r.situacao !== filtros.situacao) return false
    if (filtros.busca && !r.cliente_nome?.toLowerCase().includes(filtros.busca.toLowerCase())) return false
    return true
  })

  const temFiltro = filtros.carteira || filtros.grupo || filtros.situacao || filtros.busca
  const selectCls = "bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#1a3558]"

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Controle Mensal</h1>
          <p className="text-gray-500 text-sm mt-0.5">Gestão de processamentos por cliente</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
            <span className="text-blue-600 text-xs font-semibold uppercase tracking-wide">Mês:</span>
            <span className="text-blue-700 font-bold text-sm">
              {MESES_LABEL[Number(mes.slice(5)) - 1]} / {mes.slice(2,4)}
            </span>
          </div>
          <button
            onClick={gerarMes}
            disabled={gerando}
            className="text-white text-sm font-semibold px-4 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
            style={{ background: '#16a34a' }}
          >
            <Plus size={16} />
            {gerando ? 'Gerando...' : 'Gerar Mês'}
          </button>
          <button onClick={carregar} disabled={loading} title="Atualizar" className="text-gray-500 hover:text-gray-800 transition-colors p-1">
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {resumo && (
        <div className="grid grid-cols-5 gap-3">
          <ResumoCard label="Total" value={resumo.total} color="slate" />
          <ResumoCard label="Não Iniciado" value={resumo.nao_iniciado} color="slate" />
          <ResumoCard label="Em Processamento" value={resumo.em_processamento} color="blue" />
          <ResumoCard label="Concluído" value={resumo.concluido} color="green" />
          <ResumoCard label="Pendência" value={resumo.pendencia} color="yellow" />
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 min-w-52 flex-1">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Buscar cliente..."
            value={filtros.busca}
            onChange={e => setFiltro('busca', e.target.value)}
            className="bg-transparent text-gray-800 text-sm focus:outline-none w-full"
          />
          {filtros.busca && (
            <button onClick={() => setFiltro('busca', '')} className="text-gray-400 hover:text-gray-800">
              <X size={13} />
            </button>
          )}
        </div>
        <select value={filtros.carteira} onChange={e => setFiltro('carteira', e.target.value)} className={selectCls}>
          <option value="">Todas carteiras</option>
          {carteiras.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filtros.grupo} onChange={e => setFiltro('grupo', e.target.value)} className={selectCls}>
          <option value="">Todos grupos</option>
          {GRUPOS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={filtros.situacao} onChange={e => setFiltro('situacao', e.target.value)} className={selectCls}>
          <option value="">Todas situações</option>
          {(dominios.SITUACAO || DOMINIOS_PADRAO.SITUACAO).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {temFiltro && (
          <button
            onClick={() => setFiltros({ carteira: '', grupo: '', situacao: '', busca: '' })}
            className="text-gray-500 hover:text-gray-800 text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
          >
            Limpar
          </button>
        )}
        {temFiltro && registros.length > 0 && (
          <span className="text-gray-400 text-sm">{filtrados.length} de {registros.length}</span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-500">Carregando...</div>
      ) : registros.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <FileText size={40} className="text-gray-400 mx-auto mb-3" />
          <p className="text-gray-800 font-semibold">Nenhum registro para {mes}</p>
          <p className="text-gray-500 text-sm mt-1">Clique em "Gerar Mês" para criar os registros</p>
        </div>
      ) : filtrados.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500 text-sm">
          Nenhum cliente encontrado com esses filtros.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtrados.map(r => {
            const nPend = contarPendencias(r)
            return (
              <div
                key={r.id}
                onClick={() => setEditando(r)}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                {/* Header navy */}
                <div className="px-4 py-3" style={{ background: 'var(--focus-navy)' }}>
                  <p className="text-white font-bold text-sm truncate">{r.cliente_nome}</p>
                  <p className="text-blue-200 text-xs mt-0.5">{r.cliente_carteira} · {r.cliente_grupo} · {r.cliente_rota}</p>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                  {/* Situação */}
                  <div className="flex items-center justify-between">
                    <BadgeSituacao status={r.situacao} />
                    {nPend > 0 && (
                      <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-semibold">
                        {nPend} pendência{nPend > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Datas */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-gray-400 uppercase tracking-wide mb-0.5">Processamento</p>
                      <p className="text-gray-700 font-medium">{fmtData(r.data_processamento)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 uppercase tracking-wide mb-0.5">E-mail</p>
                      <p className="text-gray-700 font-medium">{fmtData(r.data_envio_email)}</p>
                    </div>
                  </div>

                  {/* Check + Consumos */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-gray-400 uppercase tracking-wide mb-0.5">Check</p>
                      <p className={`font-medium truncate ${r.check_status === 'SIM - REALIZADO' ? 'text-green-600' : r.check_status ? 'text-red-500' : 'text-gray-300'}`}>
                        {r.check_status || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-400 uppercase tracking-wide mb-0.5">Consumos</p>
                      <p className="text-gray-700 font-medium truncate">{r.status_consumos || '—'}</p>
                    </div>
                  </div>

                  {/* Envio */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <BadgeEnvio
                      boleto_impresso={r.cliente_boleto_impresso}
                      rota={r.cliente_rota}
                      concluido={r.situacao === 'CONCLUIDO'}
                    />
                    <span className="text-xs text-gray-400 hover:text-blue-600 transition-colors">
                      Ver detalhes →
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {editando && (
        <ModalEdicao
          processamento={editando}
          dominios={dominios}
          onClose={() => setEditando(null)}
          onSave={handleSaved}
          somenteLeitura={!podeEdit}
        />
      )}
    </div>
  )
}
