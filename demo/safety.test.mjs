// The demo must be impossible to switch on for the live site, and must replace
// every outside service when it is on. Run: node demo/safety.test.mjs
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ts = createRequire(join(root, 'package.json'))('typescript')
const source = ts.transpileModule(readFileSync(join(root, 'next.config.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

async function configFor(env) {
  const module = { exports: {} }
  new Function('module', 'exports', 'process', source)(module, module.exports, { env })
  const config = module.exports.default
  const policy = (await config.headers())[0].headers.find((h) => h.key === 'Content-Security-Policy').value
  return { config, policy, fakes: config.turbopack?.resolveAlias }
}

let checks = 0
const off = [
  {},
  { VERCEL_ENV: 'production' },
  { VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'claude/preview' },
  { VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'claude/preview', DEMO_MODE: '1' },
  { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'main', DEMO_MODE: '1' },
  { VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'some-other-branch' },
]
for (const env of off) {
  const { config, policy } = await configFor(env)
  assert.equal(config.turbopack, undefined, JSON.stringify(env))
  assert.equal(config.pageExtensions, undefined, JSON.stringify(env))
  assert.equal(config.env, undefined, JSON.stringify(env))
  assert.ok(!policy.includes('connect-src'), 'the live policy is unchanged')
  checks++
}

const { config, policy, fakes } = await configFor({ VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'claude/preview' })
assert.ok(fakes, 'the demo is on for the preview branch')
assert.ok(policy.includes("connect-src 'self' blob:;"), 'the demo browser can only talk to this site')
assert.deepEqual(await config.rewrites(), [], 'no analytics relay in the demo')
checks += 3

// Every outside service the app imports has a fake.
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
const files = ['app', 'components', 'lib', 'hooks'].flatMap((d) => walk(join(root, d))).concat(['middleware.ts', 'firebase.ts'].map((f) => join(root, f)))
const outside = /^(@clerk|firebase|firebase-admin|stripe|@stripe|nodemailer|posthog|@vercel\/(?!og))/
const used = new Set()
for (const file of files.filter((f) => /\.(ts|tsx)$/.test(f))) {
  const text = readFileSync(file, 'utf8').replace(/^import type .*$/gm, '')
  for (const [, name] of text.matchAll(/(?:from|import\(|require\()\s*['"]([^'"]+)['"]/g)) if (outside.test(name)) used.add(name)
}
for (const name of used) {
  assert.ok(fakes[name], `no demo fake for ${name}`)
  checks++
}
for (const target of Object.values(fakes).flatMap((t) => (typeof t === 'string' ? [t] : Object.values(t)))) {
  assert.ok(existsSync(join(root, target)), `missing ${target}`)
}

// Demo-only server routes are invisible to a real build, and email links shown
// on screen are never signed with a real secret.
assert.ok([...walk(join(root, 'app/api/demo')), ...walk(join(root, 'app/demo'))].every((f) => f.endsWith('.demo.tsx')), 'demo pages and routes must be .demo.tsx')
assert.ok(fakes['@/lib/auth/completion-tokens'], 'demo completion links use a demo key')
assert.ok(!readFileSync(join(root, fakes['@/lib/auth/completion-tokens']), 'utf8').includes('process.env'), 'the demo key is not a real secret')
checks += 3

// Every secret the server reads is dropped or replaced when the demo starts.
const startup = readFileSync(join(root, 'instrumentation.ts'), 'utf8')
const secrets = new Set()
for (const file of files.filter((f) => /\.(ts|tsx)$/.test(f))) {
  for (const [, name] of readFileSync(file, 'utf8').matchAll(/process\.env\.([A-Z0-9_]+)/g)) if (!name.startsWith('NEXT_PUBLIC_') && /SECRET|KEY|PASS|TOKEN|SERVICE_ACCOUNT/.test(name)) secrets.add(name)
}
for (const name of secrets) {
  assert.ok(startup.includes(name), `the demo keeps the real ${name}`)
  checks++
}

// The fakes themselves never reach for a real service.
for (const file of walk(join(root, 'demo')).filter((f) => /\.(ts|tsx)$/.test(f))) {
  for (const [, name] of readFileSync(file, 'utf8').matchAll(/^import .* from ['"]([^'"]+)['"]/gm)) {
    assert.ok(!outside.test(name), `${file} imports ${name}`)
  }
}
checks++
console.log(`${checks} demo safety checks passed (${used.size} outside services replaced)`)
