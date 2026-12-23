/** Calls to the ERP. Same headers as the ERP's own web app; answers are { status, message, data }. */
const BASE = (process.env.NEXT_PUBLIC_API_URL || 'https://devnode.profithands.com').replace(/\/$/, '')
const TIMEOUT_MS = 20000

export class OfflineError extends Error {}
export class SignedOutError extends Error {}

const headersFor = (session) => (session ? {
  Authorization: session.token,
  'client-id': session.clientId,
  'user-id': session.userId,
  'user-name': session.name,
  'location-id': session.locationId,
} : {})

const call = async (method, path, { session, body } = {}) => {
  let response
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headersFor(session) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new OfflineError('No connection to the ERP. Your work is safe on this phone.')
  }
  if (response.status === 404) throw new Error('Field Sales is not switched on in the ERP yet. Ask your office.')
  if (response.status >= 500) throw new OfflineError('The ERP did not answer. It will be tried again.')
  const answer = await response.json().catch(() => null)
  if (Number(answer?.status) === 401) throw new SignedOutError('Your sign-in has ended. Sign in again to send your work.')
  if (Number(answer?.status) !== 200) throw new Error(answer?.message || 'The ERP did not accept this.')
  return answer
}

/** The ERP's existing username and password sign-in. One person can belong to several companies. */
export const signIn = async (username, password) => {
  const answer = await call('POST', '/web/login/password-login', { body: { username, password } })
  const accounts = (Array.isArray(answer.user_info) ? answer.user_info : []).map((user) => ({
    token: user.token, clientId: user.client_id, userId: user.user_id, name: user.user_name, empId: user.emp_id, company: user.company_name,
  }))
  if (!accounts.length) throw new Error('No company is linked to this sign-in.')
  return accounts
}
export const loadLocationId = async (session) => {
  const answer = await call('GET', '/web/login/business-locations', { session })
  const [first] = answer.data || []
  return String(first?.locationid ?? '')
}
export const loadBootstrap = async (session) => (await call('GET', '/field-sales/v1/bootstrap', { session })).data

const PATHS = {
  day: '/field-sales/v1/days',
  checkIn: '/field-sales/v1/visits/check-in',
  checkOut: '/field-sales/v1/visits/check-out',
  order: '/field-sales/v1/orders',
  receipt: '/field-sales/v1/receipts',
  location: '/field-sales/v1/customer-locations',
  route: '/field-sales/v1/route',
}
export const pushItem = async (session, item) => call('POST', PATHS[item.type], { session, body: { ...item.body, client_ref: item.ref } })
