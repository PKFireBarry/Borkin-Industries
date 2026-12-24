type App = { name: string }
const apps: App[] = []
export const getApps = () => apps
export function initializeApp(_config?: unknown, name = '[DEFAULT]') {
  const app = { name }
  apps.push(app)
  return app
}
export const getApp = () => apps[0]
