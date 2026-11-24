import { useEffect, useState } from 'react'
import { Activity, Search, X, RefreshCw, User } from 'lucide-react'
import api from '../api'
import { card, selectCls } from '../theme'

const ACAO_COR = {
  LOGIN: 'bg-blue-100 text-blue-700',
  UPDATE_PROCESSAMENTO: 'bg-amber-100 text-amber-700',
  EXECUTAR_CHECKLIST: 'bg-orange-100 text-orange-700',
  IMPORTACAO_BASE: 'bg-purple-100 text-purple-700',
  IMPORTACAO_CONTROLE: 'bg-purple-100 text-purple-700',
  CREATE_USUARIO: 'bg-green-100 text-green-700',
  UPDATE_USUARIO: 'bg-green-100 text-green-700',
  DEFAULT: 'bg-gray-100 text-gray-600',
}

function BadgeAcao({ acao }) {
  const cls = ACAO_COR[acao] || ACAO_COR.DEFAULT
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls}`}>{acao}</span>
}

export default function Logs() {
  const [registros, setRegistros] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [filtros, setFiltros] = useState({ acao: '', usuario: '' })
  const [acoes, setAcoes] = useState([])
  const [page, setPage] = useState(0)
  const PER_PAGE = 50

  async function carregar(p = 0) {
    setLoading(true)
    try {
      const { data } = await api.get('/logs/', {
        params: {
          acao: filtros.acao || undefined,
          usuario_email: filtros.usuario || undefined,
          limit: PER_PAGE,
          offset: p * PER_PAGE,
        },
      })
      setRegistros(data.registros)
      setTotal(data.total)
    } finally { setLoading(false) }
  }

  useEffect(() => {
    api.get('/logs/acoes').then(({ data }) => setAcoes(data)).catch(() => {})
  }, [])

  useEffect(() => { carregar(page) }, [page, filtros])

  const totalPages = Math.ceil(total / PER_PAGE)

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--focus-navy)' }}>
            <Activity size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Logs do Sistema</h1>
            <p className="text-gray-500 text-sm">{total.toLocaleString('pt-BR')} registros</p>
          </div>
        </div>
        <button onClick={() => carregar(page)} className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Filtros */}
      <div className={`${card} p-4 flex items-center gap-3 flex-wrap`}>
        <select value={filtros.acao} onChange={e => { setFiltros(f => ({ ...f, acao: e.target.value })); setPage(0) }} className={selectCls}>
          <option value="">Todas as ações</option>
          {acoes.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-1.5 flex-1 min-w-48">
          <Search size={14} className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Filtrar por usuário..."
            value={filtros.usuario}
            onChange={e => { setFiltros(f => ({ ...f, usuario: e.target.value })); setPage(0) }}
            className="bg-transparent text-gray-800 text-sm focus:outline-none w-full"
          />
          {filtros.usuario && <button onClick={() => setFiltros(f => ({ ...f, usuario: '' }))} className="text-gray-400 hover:text-gray-600"><X size={13} /></button>}
        </div>
        {(filtros.acao || filtros.usuario) && (
          <button onClick={() => { setFiltros({ acao: '', usuario: '' }); setPage(0) }}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50">
            Limpar
          </button>
        )}
      </div>

      {/* Tabela */}
      <div className={card}>
        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400">Carregando...</div>
        ) : registros.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-400">
            <Activity size={36} className="mb-2 text-gray-300" />
            <p>Nenhum registro encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Data/Hora</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Usuário</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Ação</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Entidade</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r, i) => (
                  <tr key={r.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${i % 2 !== 0 ? 'bg-gray-50/50' : ''}`}>
                    <td className="px-4 py-2.5 text-gray-500 text-xs whitespace-nowrap font-mono">{r.criado_em}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ background: 'var(--focus-navy)' }}>
                          {(r.usuario_nome || r.usuario_email || '?')[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-gray-800 font-medium text-xs">{r.usuario_nome || '—'}</p>
                          <p className="text-gray-400 text-xs">{r.usuario_email || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5"><BadgeAcao acao={r.acao} /></td>
                    <td className="px-4 py-2.5 text-gray-600 text-xs">
                      {r.entidade && <span>{r.entidade}{r.entidade_id ? ` #${r.entidade_id}` : ''}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-gray-500 text-xs max-w-xs truncate">
                      {r.detalhes ? JSON.stringify(r.detalhes).slice(0, 80) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <p className="text-gray-500 text-xs">Página {page + 1} de {totalPages} · {total} registros</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                Anterior
              </button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
