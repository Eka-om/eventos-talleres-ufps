import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'
import DashboardLayout from './dashboard/DashboardLayout'
import Icon from './dashboard/components/Icon'

function destinationFrom(location) {
  const from = location.state?.from
  return from ? `${from.pathname || '/'}${from.search || ''}${from.hash || ''}` : '/'
}

export default function LoginPage() {
  const auth = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const destination = destinationFrom(location)

  useEffect(() => {
    if (auth.user && !auth.loading) navigate(destination, { replace: true })
  }, [auth.user, auth.loading, destination, navigate])

  return (
    <DashboardLayout title="Iniciar sesión">
      <section className="dashboard-auth-gate login-page">
        <span className="dashboard-auth-gate__icon"><Icon name="users" size={22} /></span>
        <p className="dashboard-section-heading__eyebrow">ACCESO A EVENTIA</p>
        <h2>Inicia sesión con Google</h2>
        <p>Usa tu cuenta para crear y administrar los eventos que publicas.</p>
        {auth.authConfigured ? (
          <button className="dashboard-button dashboard-button--primary" type="button" onClick={auth.signIn} disabled={auth.loading}>
            {auth.loading ? 'Verificando sesión…' : 'Continuar con Google'}
          </button>
        ) : (
          <p className="login-page__configuration">El acceso con Google no está configurado en este entorno.</p>
        )}
        <Link to="/">Volver al panel</Link>
      </section>
    </DashboardLayout>
  )
}
