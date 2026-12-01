import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate, useSearchParams } from 'react-router-dom'
import { authOptions } from '../../api/auth'
import { backendUrl } from '../../api/client'
import { APP_NAME, useAuth } from '../../auth/authContext'
import Loading from '../../components/Loading'
import ParticleBackground from '../../components/ParticleBackground'
import { useTitle } from '../../hooks/data'
import { safeNext } from '../../lib/format'
import '../../styles/login.css'

/** Where the browser goes to sign in: the backend SSO route (routes/auth.py GET /auth/login), carrying `next`. */
function ssoTarget(loginUrl, next) {
  return backendUrl(next && next !== '/' ? `${loginUrl}?next=${encodeURIComponent(next)}` : loginUrl)
}

/**
 * Sign-in is single sign-on (ADFS) only: there is no username/password form. A signed-out user is sent
 * straight to the identity provider and comes back to `next` afterwards. This page only renders something
 * itself when SSO cannot start: after a failed attempt (?sso_error=1, so a failure cannot loop back to ADFS)
 * or when SSO is not configured on the server.
 */
export default function Login() {
  useTitle('Sign in')
  const { status } = useAuth()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const options = useQuery({ queryKey: ['auth-options'], queryFn: authOptions })

  useEffect(() => {
    document.body.classList.add('login-body')
    return () => document.body.classList.remove('login-body')
  }, [])

  const ssoLoginUrl = options.data?.sso?.[0]?.login_url
  const ssoFailed = params.has('sso_error')
  const autoSso = !!ssoLoginUrl && !ssoFailed && status === 'anon'
  useEffect(() => {
    if (autoSso) window.location.replace(ssoTarget(ssoLoginUrl, next))
  }, [autoSso, ssoLoginUrl, next])

  if (status === 'ok') return <Navigate to={next} replace />
  if (status === 'mfa') return <Navigate to="/mfa" replace />
  if (status === 'mfa_setup') return <Navigate to="/account/mfa" replace />
  if (status === 'device_pending') return <Navigate to="/device-pending" replace />
  if (status === 'blocked') return <Navigate to="/blocked" replace />
  if (autoSso || options.isPending || status === 'loading') return <Loading text="Redirecting to sign-in…" />

  const message = ssoFailed && ssoLoginUrl
    ? 'Single sign-on did not complete. Try again, or contact your administrator if this keeps happening.'
    : 'Single sign-on is not available right now. Please contact your administrator.'

  return (
    <>
      <ParticleBackground />
      <div className="lx-ambient" aria-hidden="true" />
      <div className="lx-ambient two" aria-hidden="true" />

      <main className="lx-page">
        <section className="lx-wrap" aria-label={`${APP_NAME} sign in`}>
          <div className="lx-brand" aria-label={APP_NAME}>
            <div className="lx-brand-logo">
              <img src="/jmbaxi-logo-light.png" alt="JMBAXi logo" />
            </div>
            <div className="lx-brand-name">{APP_NAME}</div>
          </div>

          <div className="lx-card">
            <h1>Sign in</h1>
            <p className="lx-subtitle">Sign in with your organisation account.</p>
            <div className="lx-error" role="alert">{message}</div>
            {ssoLoginUrl ? (
              <div className="lx-sso">
                {/* Full-page redirect handled by Flask (routes/auth.py). */}
                <a className="lx-sso-btn" href={ssoTarget(ssoLoginUrl, next)}>Sign in with single sign-on</a>
              </div>
            ) : (
              <button type="button" className="lx-submit" onClick={() => options.refetch()}
                disabled={options.isFetching}>{options.isFetching ? 'Checking…' : 'Try again'}</button>
            )}
          </div>
          <div className="lx-footer">Secure document access · {APP_NAME}</div>
        </section>
      </main>
    </>
  )
}
