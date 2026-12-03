import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import { useAuth } from './useAuth'
import { apiGet } from './api'
import Dashboard from './dashboard/Dashboard'
import DashboardLayout from './dashboard/DashboardLayout'
import EventCreatePage from './dashboard/EventCreatePage'
import EventListPage from './dashboard/EventListPage'
import InscritosPage from './dashboard/InscritosPage'
import EventDetailView from './EventDetailView'
import LoginPage from './LoginPage'

function ProtectedRoute({ children }) {
  const auth = useAuth()
  const location = useLocation()

  if (auth.loading) {
    return (
      <DashboardLayout title="Verificando sesión">
        <section className="event-detail-state" role="status">
          <span className="event-detail-state__mark" aria-hidden="true">E</span>
          <h2>Verificando tu sesión</h2>
          <p>Estamos comprobando el acceso con Google.</p>
        </section>
      </DashboardLayout>
    )
  }

  if (!auth.user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

function EventDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [result, setResult] = useState({ id: null, event: null, status: 'loading', error: '' })

  useEffect(() => {
    const controller = new AbortController()
    apiGet(`/eventos/${id}/`, { signal: controller.signal })
      .then((data) => {
        setResult({ id, event: data, status: data ? 'success' : 'empty', error: '' })
      })
      .catch((requestError) => {
        if (requestError.name === 'AbortError') return
        setResult({
          id,
          event: null,
          status: requestError.status === 404 ? 'empty' : 'error',
          error: requestError.status === 404
            ? ''
            : requestError.message || 'Ocurrió un error inesperado.',
        })
      })
    return () => controller.abort()
  }, [id])

  const currentResult = result.id === id ? result : null

  const goBack = () => {
    const from = location.state?.from
    navigate(from ? `/${from}` : '/')
  }

  return (
    <EventDetailView
      event={currentResult?.event || null}
      status={currentResult?.status || 'loading'}
      error={currentResult?.error || ''}
      onBack={goBack}
    />
  )
}

function NotFoundPage() {
  return (
    <DashboardLayout title="Página no encontrada">
      <section className="event-detail-state">
        <span className="event-detail-state__mark" aria-hidden="true">?</span>
        <h2>No encontramos esta página</h2>
        <p>La dirección puede haber cambiado o no estar disponible.</p>
        <Link className="dashboard-button dashboard-button--primary" to="/">Volver al panel</Link>
      </section>
    </DashboardLayout>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/eventos" element={<EventListPage />} />
          <Route path="/eventos/nuevo" element={<ProtectedRoute><EventCreatePage /></ProtectedRoute>} />
          <Route path="/eventos/:id/editar" element={<ProtectedRoute><EventCreatePage edit /></ProtectedRoute>} />
          <Route path="/eventos/:id/inscritos" element={<ProtectedRoute><InscritosPage /></ProtectedRoute>} />
          <Route path="/eventos/:id" element={<EventDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
