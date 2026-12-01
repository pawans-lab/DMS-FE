import { api } from './client'

export const authOptions = () => api('/auth/options', { silent: true })
export const me = () => api('/me', { silent: true })

export const verifyMfa = (code) => api('/auth/mfa', { method: 'POST', body: { code }, silent: true })
export const logout = () => api('/auth/logout', { method: 'POST', silent: true })
export const mfaSetup = () => api('/auth/mfa/setup')
export const mfaEnable = (code) => api('/auth/mfa/setup', { method: 'POST', body: { code } })

/** 200 → true, 403 → false. Used to infer capabilities /me does not return (MIGRATION.md G1). */
export async function probe(path, query) {
  try {
    await api(path, { query, silent: true })
    return true
  } catch {
    return false
  }
}
