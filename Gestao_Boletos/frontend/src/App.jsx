import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import { MesProvider } from './MesContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ControleMensal from './pages/ControleMensal'
import Clientes from './pages/Clientes'
import Calendario from './pages/Calendario'
import Usuarios from './pages/Usuarios'
import Importacao from './pages/Importacao'
import Configuracoes from './pages/Configuracoes'
import Logs from './pages/Logs'

function PrivateRoute({ children }) {
  const { usuario } = useAuth()
  return usuario ? <Layout>{children}</Layout> : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/login" replace />
  if (!usuario.is_admin) return <Navigate to="/" replace />
  return <Layout>{children}</Layout>
}

export default function App() {
  return (
    <AuthProvider>
      <MesProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/controle" element={<PrivateRoute><ControleMensal /></PrivateRoute>} />
          <Route path="/clientes" element={<PrivateRoute><Clientes /></PrivateRoute>} />
          <Route path="/calendario" element={<PrivateRoute><Calendario /></PrivateRoute>} />
          <Route path="/usuarios" element={<AdminRoute><Usuarios /></AdminRoute>} />
          <Route path="/importacao" element={<AdminRoute><Importacao /></AdminRoute>} />
          <Route path="/configuracoes" element={<AdminRoute><Configuracoes /></AdminRoute>} />
          <Route path="/logs" element={<AdminRoute><Logs /></AdminRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </MesProvider>
    </AuthProvider>
  )
}
