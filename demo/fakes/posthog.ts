const posthog: any = new Proxy({}, { get: (_t, name) => (name === '__loaded' ? true : () => undefined) })
export default posthog
