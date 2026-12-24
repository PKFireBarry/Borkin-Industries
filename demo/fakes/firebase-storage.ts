// Files are not kept; every upload shows the site logo.
export const getStorage = (_app?: unknown) => ({})
export const ref = (_storage: unknown, path: string) => ({ path })
export const uploadBytes = async (_ref: unknown, _file: unknown) => ({})
export const getDownloadURL = async (_ref: unknown) => '/logo.png'
