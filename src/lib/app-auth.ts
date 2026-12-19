import 'server-only'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export async function campusPayload() { return getPayload({ config }) }
export function createAppAuth(collection: 'users') {
  const cookie = 'app-session'
  return {
    async currentUser() {
      const token = (await cookies()).get(cookie)?.value
      if (!token) return null
      const { user } = await (await campusPayload()).auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
      return user?.collection === collection && !user.suspended ? user : null
    },
    async login(email: string, password: string) {
      const result = await (await campusPayload()).login({ collection, data: { email, password }, overrideAccess: false })
      if (!result.token || result.user?.suspended) return false
      ;(await cookies()).set(cookie, result.token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' || process.env.FIGMA === '1', path: '/', maxAge: 28800 })
      return true
    },
    async logout() { (await cookies()).delete(cookie) },
  }
}
export const appAuth = createAppAuth('users')
