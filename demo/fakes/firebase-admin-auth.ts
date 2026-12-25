export const getAuth = (_app?: unknown) => ({
  createCustomToken: async (uid: string, _claims?: unknown) => `demo:${uid}`,
})
