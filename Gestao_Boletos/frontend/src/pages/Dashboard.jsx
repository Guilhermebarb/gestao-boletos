import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid,
} from 'recharts'
import {
  CheckCircle, Clock, AlertTriangle, XCircle,
  FileText, Printer, Mail, TrendingUp, Users, AlertCircle, X,
} from 'lucide-react'
import api from '../api'
import { useMes } from '../MesContext'

const MESES_LABEL = {
  '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr',
  '05': 'Mai', '06': 'Jun', '07': 'Jul', '08': 'Ago',
  '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez',
}

const STATUS_CORES = {
  'CONCLUIDO': '#22c55e',
  'EM PROCESSAMENTO': '#3b82f6',
  'NÃO INICIADO': '#64748b',
  'PENDÊNCIA': '#f59e0b',
}

const TOOLTIP_STYLE = { background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, color: '#1a2942' }

function ModalDrilldown({ titulo, situacao, atrasado, pendenciaMotivo, mes, onClose }) {
  const [registros, setRegistros] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = {}
    if (situacao) params.situacao = situacao
    if (atrasado) params.atrasado = true
    if (pendenciaMotivo) params.pendencia_motivo = pendenciaMotivo
    api.get(`/processamentos/${mes}`, { params })
      .then(({ data }) => setRegistros(data))
      .finally(() => setLoading(false))
  }, [mes, situacao, atrasado, pendenciaMotivo])

  const SITUACAO_COR = {
    'CONCLUIDO': 'bg-green-100 text-green-700 border-green-200',
    'EM PROCESSAMENTO': 'bg-blue-100 text-blue-700 border-blue-200',
    'NÃO INICIADO': 'bg-gray-100 text-gray-600 border-gray-200',
    'PENDÊNCIA': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-gray-800 font-bold">{titulo} <span className="text-gray-500 font-normal text-sm">({registros.length})</span></h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-800 p-1 transition-colors"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto flex-1 p-2">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-gray-500">Carregando...</div>
          ) : registros.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400">Nenhum registro</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs uppercase tracking-wide bg-gray-50">
                  <th className="text-left px-3 py-2">Cliente</th>
                  <th className="text-left px-3 py-2">Carteira</th>
                  <th className="text-left px-3 py-2">Grupo</th>
                  <th className="text-left px-3 py-2">Situação</th>
                  <th className="text-left px-3 py-2">Pendências</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r, i) => {
                  const pends = [r.pendencia_01, r.pendencia_02, r.pendencia_03, r.pendencia_04, r.pendencia_05].filter(Boolean)
                  return (
                    <tr key={r.id} className={`border-t border-gray-200/60 ${i % 2 !== 0 ? 'bg-gray-50/40' : ''}`}>
                      <td className="px-3 py-2 text-gray-800 font-medium truncate max-w-48">{r.cliente_nome}</td>
                      <td className="px-3 py-2 text-gray-500 text-xs whitespace-nowrap">{r.cliente_carteira}</td>
                      <td className="px-3 py-2 text-gray-700 whitespace-nowrap">{r.cliente_grupo}</td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${SITUACAO_COR[r.situacao] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                          {r.situacao}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-500 text-xs">{pends.join(' · ') || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, sub, color = 'blue', trend, onClick }) {
  const colors = {
    green: 'from-green-50 to-green-50/0 border-green-200 text-green-600',
    blue: 'from-blue-50 to-blue-50/0 border-blue-200 text-blue-600',
    yellow: 'from-yellow-50 to-yellow-50/0 border-yellow-200 text-yellow-600',
    red: 'from-red-50 to-red-50/0 border-red-200 text-red-600',
    slate: 'from-gray-50 to-gray-50/0 border-gray-200 text-gray-500',
  }
  return (
    <div
      onClick={onClick}
      className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-4 ${onClick ? 'cursor-pointer hover:brightness-95 transition-all' : ''}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">{label}</p>
          <p className="text-gray-800 text-3xl font-bold mt-1">{value}</p>
          {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
        </div>
        <div className="p-2 rounded-lg bg-current/10">
          <Icon size={22} className="opacity-80" />
        </div>
      </div>
      {trend !== undefined && (
        <div className="mt-3 flex items-center gap-1">
          <TrendingUp size={12} className="opacity-60" />
          <span className="text-xs opacity-70">{trend}</span>
        </div>
      )}
      {onClick && <p className="text-xs opacity-40 mt-2">Clique para ver clientes →</p>}
    </div>
  )
}

function BarraProgresso({ label, valor, total, cor = '#3b82f6' }) {
  const pct = total ? Math.round((valor / total) * 100) : 0
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-700">{label}</span>
        <span className="text-gray-500">{valor}/{total} <span className="text-gray-400">({pct}%)</span></span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: cor }} />
      </div>
    </div>
  )
}

function BadgeStatus({ status }) {
  const map = {
    'CONCLUIDO': 'bg-green-100 text-green-700 border-green-200',
    'EM PROCESSAMENTO': 'bg-blue-100 text-blue-700 border-blue-200',
    'NÃO INICIADO': 'bg-gray-100 text-gray-600 border-gray-200',
    'PENDÊNCIA': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    'N/A': 'bg-gray-100 text-gray-400 border-gray-200',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${map[status] || map['N/A']}`}>
      {status}
    </span>
  )
}

export default function Dashboard() {
  const { mes } = useMes()
  const [kpis, setKpis] = useState(null)
  const [historico, setHistorico] = useState([])
  const [loading, setLoading] = useState(true)
  const [drilldown, setDrilldown] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [kRes] = await Promise.all([
          api.get(`/kpis/${mes}`),
        ])
        setKpis(kRes.data)

        // Histórico dos últimos 6 meses
        const [ano, m] = mes.split('-').map(Number)
        const mesesHist = []
        for (let i = 5; i >= 0; i--) {
          let ma = m - i
          let ya = ano
          if (ma <= 0) { ma += 12; ya -= 1 }
          mesesHist.push(`${ya}-${String(ma).padStart(2, '0')}`)
        }
        const hRes = await api.get('/kpis/historico/evolucao', { params: { meses: mesesHist } })
        setHistorico(hRes.data.map(h => ({
          ...h,
          label: MESES_LABEL[h.mes.slice(5)] + '/' + h.mes.slice(2, 4),
        })))
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [mes])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-gray-500 text-lg">Carregando KPIs...</div>
    </div>
  )

  if (!kpis || kpis.sem_dados) return (
    <div className="p-8">
      <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
        <AlertCircle size={40} className="text-yellow-500 mx-auto mb-3" />
        <p className="text-gray-800 text-lg font-semibold">Nenhum dado para {mes}</p>
        <p className="text-gray-500 mt-1">Gere o mês primeiro em Controle Mensal</p>
      </div>
    </div>
  )

  const { visao_geral: vg, boletos, por_carteira, por_grupo, por_rota, top_pendencias, calendario_grupos, nao_concluido_grupo_carteira, carteiras_ordem } = kpis
  const GRUPOS_ORDEM = ['G-0','G-1','G-2','G-3','G-4','G-5','G-6','G-7','G-8','G-9','CARNÊ']

  // Dados para pizza de situação
  const pizzaSituacao = [
    { name: 'Concluído', value: vg.concluido, color: '#22c55e' },
    { name: 'Em Processo', value: vg.em_processamento, color: '#3b82f6' },
    { name: 'Não Iniciado', value: vg.nao_iniciado, color: '#94a3b8' },
    { name: 'Pendência', value: vg.pendencia, color: '#f59e0b' },
  ].filter(d => d.value > 0)

  // Dados para pizza boletos
  const pizzaBoletos = [
    { name: 'Digital', value: boletos.digitais, color: '#3b82f6' },
    { name: 'Físico', value: boletos.fisicos, color: '#8b5cf6' },
  ].filter(d => d.value > 0)

  // Grupos ordenados
  const gruposOrdenados = Object.entries(por_grupo)
    .sort(([a], [b]) => a.localeCompare(b))

  const [anoMes, mesMes] = mes.split('-')

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">Visão geral do controle de boletos</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
          <span className="text-blue-600 text-xs font-semibold uppercase tracking-wide">Mês:</span>
          <span className="text-blue-700 font-bold text-sm">{MESES_LABEL[mes.slice(5)]} / {mes.slice(2,4)}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={CheckCircle} color="green"
          label="Concluídos"
          value={`${vg.pct_concluido}%`}
          sub={`${vg.concluido} de ${vg.total_clientes} clientes`}
          onClick={() => setDrilldown({ titulo: 'Concluídos', situacao: 'CONCLUIDO' })}
        />
        <KpiCard
          icon={Clock} color="blue"
          label="Em Processamento"
          value={vg.em_processamento}
          sub={`${vg.nao_iniciado} não iniciados`}
          onClick={() => setDrilldown({ titulo: 'Em Processamento', situacao: 'EM PROCESSAMENTO' })}
        />
        <KpiCard
          icon={AlertTriangle} color="yellow"
          label="Pendências"
          value={vg.pendencia}
          sub={`${vg.total_atrasados} fora do prazo`}
          onClick={() => setDrilldown({ titulo: 'Pendências', situacao: 'PENDÊNCIA' })}
        />
        <KpiCard
          icon={XCircle} color="slate"
          label="Não Iniciados"
          value={vg.nao_iniciado}
          sub={`${vg.total_atrasados} fora do prazo`}
          onClick={() => setDrilldown({ titulo: 'Não Iniciados', situacao: 'NÃO INICIADO' })}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={Printer} color="slate"
          label="Boletos Físicos"
          value={boletos.fisicos.toLocaleString('pt-BR')}
          sub={`${boletos.resmas_papel} resmas de papel`}
        />
        <KpiCard
          icon={Mail} color="blue"
          label="Boletos Digitais"
          value={boletos.digitais.toLocaleString('pt-BR')}
          sub="enviados por e-mail"
        />
        <KpiCard
          icon={XCircle} color="red"
          label="Fora do Prazo"
          value={vg.total_atrasados}
          sub="clientes com prazo vencido"
          onClick={() => setDrilldown({ titulo: 'Fora do Prazo', situacao: null, atrasado: true })}
        />
        <KpiCard
          icon={Users} color="green"
          label="Total de Clientes"
          value={vg.total_clientes}
          sub="clientes ativos"
        />
      </div>

      {/* Gráficos linha 1 */}
      <div className="grid grid-cols-3 gap-4">
        {/* Pizza situação */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Situação Geral</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pizzaSituacao} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                {pizzaSituacao.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [v, '']} contentStyle={TOOLTIP_STYLE} />
              <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-gray-700 text-xs">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Pizza boletos */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Distribuição Boletos</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pizzaBoletos} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                {pizzaBoletos.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [v.toLocaleString('pt-BR'), '']} contentStyle={TOOLTIP_STYLE} />
              <Legend iconType="circle" iconSize={8} formatter={(v) => <span className="text-gray-700 text-xs">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top pendências */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Top Motivos de Pendência</h3>
          {top_pendencias.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">Sem pendências</div>
          ) : (
            <>
              <div className="space-y-2">
                {top_pendencias.slice(0, 6).map((p, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between cursor-pointer hover:bg-gray-50 rounded-lg px-1 -mx-1 transition-colors"
                    onClick={() => setDrilldown({ titulo: `Pendência: ${p.motivo}`, pendenciaMotivo: p.motivo })}
                  >
                    <span className="text-gray-700 text-xs truncate flex-1 pr-2">{p.motivo}</span>
                    <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-medium">{p.quantidade}</span>
                  </div>
                ))}
              </div>
              <p className="text-gray-400 text-xs mt-2">Clique em um motivo para ver os condomínios.</p>
            </>
          )}
        </div>
      </div>

      {/* Progresso por Carteira */}
      <div className="grid grid-cols-3 gap-4">
        {Object.entries(por_carteira).sort(([a], [b]) => a.localeCompare(b)).map(([nome, dados]) => (
          <div key={nome} className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-gray-800 font-semibold text-sm">{nome}</h3>
              <span className="text-2xl font-bold text-gray-800">{dados.pct_concluido}%</span>
            </div>
            <div className="space-y-3">
              <BarraProgresso label="Concluído" valor={dados.concluido} total={dados.total} cor="#22c55e" />
              {dados.em_processamento > 0 && <BarraProgresso label="Em Processo" valor={dados.em_processamento} total={dados.total} cor="#3b82f6" />}
              {dados.pendencia > 0 && <BarraProgresso label="Pendência" valor={dados.pendencia} total={dados.total} cor="#f59e0b" />}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-gray-500 text-xs">Boletos</p>
                <p className="text-gray-800 font-bold text-sm">{(dados.boletos || 0).toLocaleString('pt-BR')}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2 text-center">
                <p className="text-gray-500 text-xs">Atrasados</p>
                <p className={`font-bold text-sm ${dados.atrasados > 0 ? 'text-red-500' : 'text-green-600'}`}>{dados.atrasados}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Gráfico por Grupo + Evolução histórica */}
      <div className="grid grid-cols-2 gap-4">
        {/* Grupos */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Status por Grupo</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={gruposOrdenados.map(([g, d]) => ({ grupo: g, Concluído: d.concluido, Pendência: d.pendencia, 'Não Iniciado': d.nao_iniciado }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="grupo" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="Concluído" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Pendência" stackId="a" fill="#f59e0b" />
              <Bar dataKey="Não Iniciado" stackId="a" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Histórico */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Evolução Mensal (% Concluído)</h3>
          {historico.length < 2 ? (
            <div className="flex items-center justify-center h-52 text-gray-400 text-sm">Dados insuficientes para histórico</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={historico}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} unit="%" />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => [`${v}%`, '% Concluído']}
                />
                <Line type="monotone" dataKey="pct_concluido" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Não concluídos por Grupo x Carteira */}
      {nao_concluido_grupo_carteira && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Pendentes por Grupo × Carteira</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-3 py-2 text-gray-500 text-xs font-semibold uppercase">Grupo</th>
                  {(carteiras_ordem || []).map(c => (
                    <th key={c} className="text-center px-3 py-2 text-gray-500 text-xs font-semibold uppercase">{c}</th>
                  ))}
                  <th className="text-center px-3 py-2 text-gray-500 text-xs font-semibold uppercase">Total</th>
                </tr>
              </thead>
              <tbody>
                {GRUPOS_ORDEM.filter(g => nao_concluido_grupo_carteira[g]).map((g, i) => {
                  const dadosGrupo = nao_concluido_grupo_carteira[g] || {}
                  const totalNaoConc = Object.values(dadosGrupo).reduce((s, d) => s + (d.nao_concluido || 0), 0)
                  const totalGrupo = Object.values(dadosGrupo).reduce((s, d) => s + (d.total || 0), 0)
                  return (
                    <tr
                      key={g}
                      className={`border-b border-gray-200/60 hover:bg-gray-50 cursor-pointer transition-colors ${i % 2 !== 0 ? 'bg-gray-50/40' : ''}`}
                      onClick={() => setDrilldown({ titulo: `Grupo ${g} — Pendentes`, situacao: null, grupo: g })}
                    >
                      <td className="px-3 py-2 text-gray-800 font-bold">{g}</td>
                      {(carteiras_ordem || []).map(c => {
                        const d = dadosGrupo[c] || { nao_concluido: 0, total: 0, concluido: 0 }
                        const pct = d.total ? Math.round(d.concluido / d.total * 100) : 0
                        return (
                          <td key={c} className="px-3 py-2 text-center">
                            {d.total > 0 ? (
                              <div className="flex flex-col items-center gap-0.5">
                                <span className={`font-bold ${d.nao_concluido === 0 ? 'text-green-600' : d.nao_concluido <= 2 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {d.nao_concluido}
                                </span>
                                <span className="text-gray-400 text-xs">{pct}% ok</span>
                              </div>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                        )
                      })}
                      <td className="px-3 py-2 text-center">
                        <span className={`font-bold text-sm ${totalNaoConc === 0 ? 'text-green-600' : 'text-gray-700'}`}>
                          {totalNaoConc}/{totalGrupo}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="text-gray-400 text-xs mt-2">Números = quantidade não concluída. Clique no grupo para ver os clientes.</p>
        </div>
      )}

      {/* Calendário de Grupos */}
      {calendario_grupos.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-800 font-semibold text-sm mb-4">Calendário de Processamento — {MESES_LABEL[mes.slice(5)]}/{mes.slice(2, 4)}</h3>
          <div className="grid grid-cols-5 lg:grid-cols-10 gap-2">
            {calendario_grupos.map((cg) => (
              <div key={cg.grupo} className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-center">
                <p className="text-gray-800 font-bold text-sm">{cg.grupo}</p>
                <BadgeStatus status={cg.status_grupo} />
                <div className="mt-2 space-y-1">
                  {cg.dt_processamento && (
                    <p className="text-gray-500 text-xs">
                      <span className="text-blue-600 font-medium">P </span>
                      {new Date(cg.dt_processamento + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    </p>
                  )}
                  {cg.dt_remessa && (
                    <p className="text-gray-500 text-xs">
                      <span className="text-purple-600 font-medium">R </span>
                      {new Date(cg.dt_remessa + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {drilldown && (
        <ModalDrilldown
          titulo={drilldown.titulo}
          situacao={drilldown.situacao}
          atrasado={drilldown.atrasado}
          pendenciaMotivo={drilldown.pendenciaMotivo}
          mes={mes}
          onClose={() => setDrilldown(null)}
        />
      )}
    </div>
  )
}
