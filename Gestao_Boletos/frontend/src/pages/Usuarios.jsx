import { useEffect, useState } from 'react'
import { UserCog, Plus, Edit2, X, Shield, Eye, Pencil, Trash2, CheckSquare, FilePlus, Settings } from 'lucide-react'
import api from '../api'

// Módulos com ações granulares
const MODULOS = [
  {
    key: 'controle_mensal',
    label: 'Controle Mensal',
    acoes: [
      { key: 'visualizar',            label: 'Visualizar registros',          icon: Eye },
      { key: 'editar',                label: 'Editar dados (situação/datas)',  icon: Pencil },
      { key: 'executar_checklist',    label: 'Executar checklist',            icon: CheckSquare },
      { key: 'adicionar_item',        label: 'Adicionar particularidades',    icon: FilePlus },
      { key: 'editar_item',           label: 'Editar/excluir particularidades', icon: Settings },
      { key: 'editar_informacoes',    label: 'Editar informações do condomínio', icon: Pencil },
    ],
  },
  {
    key: 'clientes',
    label: 'Clientes',
    acoes: [
      { key: 'visualizar', label: 'Visualizar clientes',   icon: Eye },
      { key: 'editar',     label: 'Editar dados',          icon: Pencil },
      { key: 'excluir',    label: 'Desativar/excluir',     icon: Trash2 },
    ],
  },
  {
    key: 'dashboard',
    label: 'Dashboard',
    acoes: [
      { key: 'visualizar', label: 'Visualizar KPIs', icon: Eye },
    ],
  },
  {
    key: 'calendario',
    label: 'Calendário',
    acoes: [
      { key: 'visualizar', label: 'Visualizar calendário', icon: Eye },
      { key: 'editar',     label: 'Editar datas/feriados', icon: Pencil },
    ],
  },
  {
    key: 'importacao',
    label: 'Importação',
    acoes: [
      { key: 'visualizar', label: 'Executar importações', icon: Eye },
    ],
  },
  {
    key: 'kpis',
    label: 'KPIs / Relatórios',
    acoes: [
      { key: 'visualizar', label: 'Visualizar KPIs', icon: Eye },
    ],
  },
]

// Ações que dependem de "visualizar" para funcionar
const REQUER_VISUALIZAR = ['editar', 'executar_checklist', 'adicionar_item', 'editar_item', 'editar_informacoes', 'excluir']

function permKey(modulo, acao) { return `${modulo}.${acao}` }

function acoesAtivas(permissoes, modKey) {
  const mod = MODULOS.find(m => m.key === modKey)
  return mod?.acoes.filter(a => permissoes.includes(permKey(modKey, a.key))).map(a => a.key) || []
}

// Cores por tipo de ação
const ACAO_COR = {
  visualizar:          'bg-blue-50 border-blue-200 text-blue-700',
  editar:              'bg-amber-50 border-amber-200 text-amber-700',
  excluir:             'bg-red-50 border-red-200 text-red-600',
  executar_checklist:  'bg-orange-50 border-orange-200 text-orange-700',
  adicionar_item:      'bg-green-50 border-green-200 text-green-700',
  editar_item:         'bg-purple-50 border-purple-200 text-purple-700',
  editar_informacoes:  'bg-indigo-50 border-indigo-200 text-indigo-700',
}

// ── Componente de módulo ──────────────────────────────────────────────────────
function ModuloPermissao({ modulo, permissoes, onChange }) {
  const ativas = acoesAtivas(permissoes, modulo.key)
  const ativo = ativas.length > 0

  function toggleAcao(acao) {
    const key = permKey(modulo.key, acao)
    const jaTem = permissoes.includes(key)

    if (jaTem) {
      // Não remove visualizar se tem outras ações dependentes
      const dependentes = ativas.filter(a => REQUER_VISUALIZAR.includes(a) && a !== acao)
      if (acao === 'visualizar' && dependentes.length > 0) return
      onChange(permissoes.filter(p => p !== key))
    } else {
      const novas = [...permissoes, key]
      // Ações que dependem de visualizar ativam visualizar automaticamente
      if (REQUER_VISUALIZAR.includes(acao) && !permissoes.includes(permKey(modulo.key, 'visualizar'))) {
        novas.push(permKey(modulo.key, 'visualizar'))
      }
      onChange(novas)
    }
  }

  return (
    <div className={`border rounded-xl overflow-hidden ${ativo ? 'border-blue-200' : 'border-gray-100'}`}>
      {/* Nome do módulo */}
      <div className={`px-3 py-2 flex items-center justify-between ${ativo ? 'bg-blue-50' : 'bg-gray-50'}`}>
        <span className={`text-xs font-bold uppercase tracking-wide ${ativo ? 'text-blue-700' : 'text-gray-400'}`}>
          {modulo.label}
        </span>
        {ativo && (
          <span className="text-xs text-blue-500">{ativas.length} ação{ativas.length > 1 ? 'ões' : ''} ativa{ativas.length > 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Ações */}
      <div className="p-3 grid grid-cols-1 gap-1.5 bg-white">
        {modulo.acoes.map(({ key, label, icon: Icon }) => {
          const pKey = permKey(modulo.key, key)
          const ativa = permissoes.includes(pKey)
          const bloqueado = key === 'visualizar' && ativas.filter(a => REQUER_VISUALIZAR.includes(a)).length > 0

          return (
            <button
              key={key}
              type="button"
              onClick={() => !bloqueado && toggleAcao(key)}
              title={bloqueado ? 'Obrigatório enquanto outras ações estiverem ativas' : label}
              className={`flex items-center gap-2.5 text-xs px-3 py-2 rounded-lg border font-medium transition-all text-left ${
                ativa
                  ? ACAO_COR[key] || 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-gray-100 text-gray-400 hover:border-gray-300 hover:text-gray-600'
              } ${bloqueado ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 text-xs ${
                ativa ? 'bg-current border-current text-white' : 'border-gray-300'
              }`} style={ativa ? { filter: 'invert(1)' } : {}}>
                {ativa && '✓'}
              </span>
              <Icon size={12} className="shrink-0" />
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Modal usuário ─────────────────────────────────────────────────────────────
function ModalUsuario({ usuario, onClose, onSave }) {
  const editando = !!usuario
  const [form, setForm] = useState(
    editando
      ? { nome: usuario.nome, email: usuario.email, senha: '', is_admin: usuario.is_admin, permissoes: usuario.permissoes ?? [] }
      : { nome: '', email: '', senha: '', is_admin: false, permissoes: [] }
  )
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState('')

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function marcarTudo() {
    const todas = MODULOS.flatMap(m => m.acoes.map(a => permKey(m.key, a.key)))
    set('permissoes', todas)
  }
  function desmarcarTudo() { set('permissoes', []) }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.nome.trim()) { setErro('Nome é obrigatório'); return }
    if (!form.email.trim()) { setErro('E-mail é obrigatório'); return }
    if (!editando && !form.senha.trim()) { setErro('Senha é obrigatória'); return }
    setSaving(true)
    setErro('')
    try {
      const todasPermissoes = MODULOS.flatMap(m => m.acoes.map(a => permKey(m.key, a.key)))
      const payload = {
        nome: form.nome,
        email: form.email,
        is_admin: form.is_admin,
        permissoes: form.is_admin ? todasPermissoes : form.permissoes,
        ...(form.senha ? { senha: form.senha } : {}),
      }
      const { data } = editando
        ? await api.put(`/usuarios/${usuario.id}`, payload)
        : await api.post('/usuarios/', { ...payload, senha: form.senha })
      onSave(data, !editando)
    } catch (err) {
      setErro(err?.response?.data?.detail || 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  const inp = "w-full bg-white border border-gray-200 text-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#1a3558]"
  const lbl = "text-gray-500 text-xs font-medium block mb-1"
  const modulosAtivos = MODULOS.filter(m => acoesAtivas(form.permissoes, m.key).length > 0).length

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <form onSubmit={handleSave} className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-gray-800 font-bold text-base">{editando ? 'Editar Usuário' : 'Novo Usuário'}</h2>
            {!form.is_admin && <p className="text-gray-400 text-xs mt-0.5">{modulosAtivos} módulo{modulosAtivos !== 1 ? 's' : ''} com permissão</p>}
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-800 p-1"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Dados */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={lbl}>Nome *</label>
              <input type="text" value={form.nome} onChange={e => set('nome', e.target.value)} className={inp} required />
            </div>
            <div>
              <label className={lbl}>E-mail *</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} className={inp} required />
            </div>
            <div>
              <label className={lbl}>{editando ? 'Nova Senha (em branco = manter)' : 'Senha *'}</label>
              <input type="password" value={form.senha} onChange={e => set('senha', e.target.value)} className={inp} autoComplete="new-password" />
            </div>
          </div>

          {/* Perfil */}
          <button type="button" onClick={() => set('is_admin', !form.is_admin)}
            className={`flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl border w-full transition-colors ${
              form.is_admin ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-white border-gray-200 text-gray-500 hover:text-gray-800'
            }`}>
            <Shield size={16} />
            {form.is_admin ? 'Administrador — acesso total a todos os módulos e ações' : 'Usuário comum — configure as permissões detalhadas abaixo'}
          </button>

          {/* Permissões */}
          {!form.is_admin && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-gray-700 text-sm font-semibold">Permissões por Módulo</p>
                <div className="flex gap-2">
                  <button type="button" onClick={marcarTudo} className="text-xs text-blue-600 hover:text-blue-800 font-medium">Marcar tudo</button>
                  <span className="text-gray-300">|</span>
                  <button type="button" onClick={desmarcarTudo} className="text-xs text-gray-400 hover:text-gray-600">Desmarcar</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {MODULOS.map(modulo => (
                  <ModuloPermissao
                    key={modulo.key}
                    modulo={modulo}
                    permissoes={form.permissoes}
                    onChange={novas => set('permissoes', novas)}
                  />
                ))}
              </div>
            </div>
          )}

          {erro && <p className="text-red-500 text-sm">{erro}</p>}
        </div>

        <div className="p-5 border-t border-gray-200 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-gray-500 hover:text-gray-800 text-sm">Cancelar</button>
          <button type="submit" disabled={saving}
            className="text-white text-sm font-semibold px-5 py-2 rounded-lg disabled:opacity-50"
            style={{ background: 'var(--focus-navy)' }}>
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ── Resumo na tabela ──────────────────────────────────────────────────────────
function ResumoPermissoes({ permissoes, is_admin }) {
  if (is_admin) return <span className="text-gray-400 text-xs">Acesso total</span>
  if (!permissoes?.length) return <span className="text-gray-300 text-xs">Sem permissões</span>

  const porModulo = {}
  permissoes.forEach(p => {
    const [mod, ...resto] = p.split('.')
    const acao = resto.join('.')
    if (!mod || !acao) return
    if (!porModulo[mod]) porModulo[mod] = []
    porModulo[mod].push(acao)
  })

  return (
    <div className="flex flex-wrap gap-1">
      {Object.entries(porModulo).map(([mod, acoes]) => {
        const modulo = MODULOS.find(m => m.key === mod)
        if (!modulo) return null
        return (
          <span key={mod} className="inline-flex items-center gap-1 text-xs bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded-full">
            {modulo.label}
            <span className="text-blue-400 font-normal">({acoes.length})</span>
          </span>
        )
      })}
    </div>
  )
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [editando, setEditando] = useState(null)
  const [criando, setCriando] = useState(false)

  async function carregar() {
    setLoading(true)
    try {
      const { data } = await api.get('/usuarios/')
      setUsuarios(data)
    } finally { setLoading(false) }
  }

  useEffect(() => { carregar() }, [])

  async function toggleAtivo(u) {
    try {
      await api.put(`/usuarios/${u.id}`, { ativo: !u.ativo })
      setUsuarios(prev => prev.map(x => x.id === u.id ? { ...x, ativo: !u.ativo } : x))
    } catch { /* silent */ }
  }

  function handleSaved(data, isNovo) {
    if (isNovo) setUsuarios(prev => [...prev, data])
    else setUsuarios(prev => prev.map(x => x.id === data.id ? data : x))
    setEditando(null)
    setCriando(false)
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Usuários</h1>
          <p className="text-gray-500 text-sm mt-0.5">{usuarios.length} usuário{usuarios.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setCriando(true)}
          className="text-white text-sm font-semibold px-4 py-1.5 rounded-lg flex items-center gap-2"
          style={{ background: 'var(--focus-navy)' }}>
          <Plus size={16} /> Novo Usuário
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-500">Carregando...</div>
      ) : usuarios.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
          <UserCog size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-semibold">Nenhum usuário encontrado</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-medium">Nome</th>
                <th className="text-left px-4 py-3 font-medium">E-mail</th>
                <th className="text-left px-4 py-3 font-medium">Perfil</th>
                <th className="text-left px-4 py-3 font-medium">Permissões</th>
                <th className="text-center px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u, i) => (
                <tr key={u.id}
                  className={`border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${i % 2 !== 0 ? 'bg-gray-50/40' : ''}`}
                  onClick={() => setEditando(u)}>
                  <td className="px-4 py-3 text-gray-800 font-medium">{u.nome}</td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    {u.is_admin
                      ? <span className="inline-flex items-center gap-1 text-yellow-700 text-xs bg-yellow-50 border border-yellow-200 px-2 py-0.5 rounded-full"><Shield size={10} />Admin</span>
                      : <span className="text-gray-400 text-xs">Usuário</span>}
                  </td>
                  <td className="px-4 py-3"><ResumoPermissoes permissoes={u.permissoes} is_admin={u.is_admin} /></td>
                  <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                    <button onClick={() => toggleAtivo(u)}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        u.ativo
                          ? 'bg-green-50 border-green-200 text-green-700 hover:bg-red-50 hover:border-red-200 hover:text-red-600'
                          : 'bg-white border-gray-200 text-gray-400 hover:text-green-700 hover:border-green-200'
                      }`}>
                      {u.ativo ? 'Ativo' : 'Inativo'}
                    </button>
                  </td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    <button onClick={() => setEditando(u)} className="text-gray-400 hover:text-blue-600 transition-colors">
                      <Edit2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(criando || editando) && (
        <ModalUsuario
          usuario={editando}
          onClose={() => { setEditando(null); setCriando(false) }}
          onSave={handleSaved}
        />
      )}
    </div>
  )
}
