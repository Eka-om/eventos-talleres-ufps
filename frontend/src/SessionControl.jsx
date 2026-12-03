import './EventViews.css'

export default function SessionControl({
  user,
  profile,
  loading = false,
  authConfigured = false,
  authError = '',
  onSignIn,
  onSignOut,
}) {
  const name = profile?.nombre || user?.displayName || user?.email || 'Usuario'

  return (
    <div className="ev-session">
      {authError && <span className="ev-session__message" role="status">{authError}</span>}
      {user ? (
        <div className="ev-session__user">
          {user.photoURL
            ? <img className="ev-session__avatar" src={user.photoURL} alt="" />
            : <span className="ev-session__avatar ev-session__avatar--initial" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>}
          <span className="ev-session__name">{loading ? 'Cargando perfil…' : name}</span>
          <button className="ev-session__action" type="button" onClick={onSignOut} disabled={loading}>Salir</button>
        </div>
      ) : (
        <div className="ev-session__guest">
          <button
            className="ev-session__login"
            type="button"
            onClick={onSignIn}
            disabled={loading || !authConfigured}
            title={!authConfigured ? 'El inicio de sesión todavía no está configurado.' : undefined}
          >
            <span className="ev-session__google" aria-hidden="true">G</span>
            {loading ? 'Conectando…' : 'Entrar con Google'}
          </button>
          {!authConfigured && <span className="ev-session__hint">Acceso en configuración</span>}
        </div>
      )}
    </div>
  )
}
