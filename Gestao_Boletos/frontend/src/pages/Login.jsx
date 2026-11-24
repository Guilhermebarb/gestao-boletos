import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import focusLogo from '../assets/focus-logo-vertical-white.png'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', senha: '' })
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setErro('')
    setLoading(true)
    try {
      await login(form.email, form.senha)
      navigate('/')
    } catch {
      setErro('E-mail ou senha inválidos')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--focus-bg)' }}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
        {/* Header navy */}
        <div className="p-8 pb-6 text-center" style={{ background: 'var(--focus-navy)' }}>
          <img src={focusLogo} alt="Focus" className="h-16 mx-auto mb-4" />
          <h1 className="text-white text-2xl font-black">Controle Boleto</h1>
          <p className="text-blue-200 text-sm mt-1">Faça login para continuar</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div>
            <label className="text-gray-600 text-sm font-medium block mb-1">E-mail</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full bg-white text-gray-800 rounded-lg px-4 py-2.5 border border-gray-200 focus:outline-none focus:border-[#1a3558] focus:ring-2 focus:ring-[#1a3558]/10"
              placeholder="admin@boletos.com"
              required
            />
          </div>
          <div>
            <label className="text-gray-600 text-sm font-medium block mb-1">Senha</label>
            <input
              type="password"
              value={form.senha}
              onChange={e => setForm(f => ({ ...f, senha: e.target.value }))}
              className="w-full bg-white text-gray-800 rounded-lg px-4 py-2.5 border border-gray-200 focus:outline-none focus:border-[#1a3558] focus:ring-2 focus:ring-[#1a3558]/10"
              required
            />
          </div>
          {erro && <p className="text-red-500 text-sm">{erro}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full disabled:opacity-50 text-white font-semibold rounded-lg py-2.5 transition-colors"
            style={{ background: 'var(--focus-navy)' }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
