import { useAuth } from '../AuthContext'

export function usePermissao() {
  const { usuario } = useAuth()

  if (usuario?.is_admin) {
    return { pode: () => true }
  }

  const permissoes = usuario?.permissoes || []

  function pode(modulo, acao) {
    return (
      permissoes.includes(`${modulo}.${acao}`) ||
      permissoes.includes(modulo) // backward compat
    )
  }

  return { pode }
}
