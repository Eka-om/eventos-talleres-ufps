import { useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth'
import { apiRequest } from './api'
import { firebaseAuth, firebaseConfigured, googleProvider } from './firebase'
import { AuthContext } from './auth-context'

function friendlyAuthMessage(error) {
  if (error?.code === 'auth/popup-closed-by-user') return 'Se cerró la ventana de inicio de sesión.'
  if (error?.code === 'auth/popup-blocked') return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo otra vez.'
  if (error?.code === 'auth/unauthorized-domain') return 'Este dominio todavía no está autorizado en Firebase Authentication.'
  return error?.message || 'No se pudo completar el inicio de sesión con Google.'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(firebaseConfigured)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!firebaseAuth) return undefined

    let active = true
    const unsubscribe = onAuthStateChanged(firebaseAuth, (nextUser) => {
      if (!active) return
      setUser(nextUser)
      setProfile(null)
      setAuthError('')

      if (!nextUser) {
        setLoading(false)
        return
      }

      setLoading(true)
      nextUser.getIdToken()
        .then((token) => apiRequest('/yo/', { token }))
        .then((apiProfile) => {
          if (active) setProfile(apiProfile)
        })
        .catch((error) => {
          if (active) setAuthError(friendlyAuthMessage(error))
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const signIn = async () => {
    setAuthError('')
    if (!firebaseAuth) {
      setAuthError('El inicio de sesión con Google todavía no está configurado.')
      return
    }
    try {
      await signInWithPopup(firebaseAuth, googleProvider)
    } catch (error) {
      setAuthError(friendlyAuthMessage(error))
    }
  }

  const signOut = async () => {
    try {
      if (firebaseAuth) await firebaseSignOut(firebaseAuth)
      setProfile(null)
      setAuthError('')
    } catch (error) {
      setAuthError(friendlyAuthMessage(error))
    }
  }

  const value = useMemo(() => ({
    user,
    profile,
    loading,
    authConfigured: firebaseConfigured,
    authError,
    signIn,
    signOut,
  }), [user, profile, loading, authError])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
