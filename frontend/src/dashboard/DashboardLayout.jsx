import { Link } from 'react-router-dom'
import { useAuth } from '../useAuth'
import Icon from './components/Icon'
import './Dashboard.css'

function ProfileControl({ auth }) {
  const name = auth.profile?.nombre || auth.user?.displayName || 'Invitado'
  const email = auth.profile?.correo || auth.user?.email || ''

  if (!auth.user) {
    return (
      <div className="dashboard-profile dashboard-profile--guest">
        <button
          className="dashboard-login-button"
          type="button"
          onClick={auth.signIn}
          disabled={!auth.authConfigured || auth.loading}
          title={!auth.authConfigured ? 'Configura el acceso con Google para habilitarlo.' : undefined}
        >
          {auth.authConfigured ? 'Entrar con Google' : 'Acceso no configurado'}
        </button>
      </div>
    )
  }

  return (
    <div className="dashboard-profile">
      {auth.user.photoURL
        ? <img className="dashboard-profile__avatar" src={auth.user.photoURL} alt="" />
        : <span className="dashboard-profile__avatar dashboard-profile__avatar--initial" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
      <span className="dashboard-profile__copy">
        <strong>{auth.loading ? 'Cargando perfil…' : name}</strong>
        {email && <small>{email}</small>}
      </span>
      <button className="dashboard-profile__logout" type="button" onClick={auth.signOut} disabled={auth.loading}>Salir</button>
    </div>
  )
}

export default function DashboardLayout({ title, search, onSearchChange, children }) {
  const auth = useAuth()

  return (
    <div className="dashboard-app">
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar__identity">
            <Link className="dashboard-topbar__brand" to="/" aria-label="Eventia, ir al panel">
              <span className="dashboard-topbar__brand-mark">E</span>
              <span>Eventia<span className="dashboard-topbar__brand-period">.</span></span>
            </Link>
            <span className="dashboard-topbar__divider" aria-hidden="true" />
            <h1 className="dashboard-topbar__title">{title}</h1>
          </div>
          {onSearchChange && (
            <label className="dashboard-search">
              <Icon name="search" size={18} />
              <span className="sr-only">Buscar eventos y talleres</span>
              <input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Buscar eventos y talleres" />
            </label>
          )}
          <ProfileControl auth={auth} />
        </header>
        {auth.authError && <div className="dashboard-auth-message" role="status">{auth.authError}</div>}
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  )
}
