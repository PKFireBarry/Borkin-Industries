const apps: { name: string }[] = []
export const cert = (_account: unknown) => ({})
export const getApps = () => apps
export function initializeApp(_options: unknown, name: string) {
  const app = { name }
  apps.push(app)
  return app
}
