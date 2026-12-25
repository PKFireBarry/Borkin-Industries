type Auth = { currentUser: { uid: string } | null; authStateReady: () => Promise<void> }
const auth: Auth = { currentUser: null, authStateReady: async () => {} }
export const getAuth = (_app?: unknown) => auth
export async function signInWithCustomToken(target: Auth, token: string) {
  target.currentUser = { uid: token.replace(/^demo:/, '') }
  return { user: target.currentUser }
}
export async function signOut(target: Auth) {
  target.currentUser = null
}
