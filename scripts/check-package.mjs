import { execFileSync, execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packageRoot = join(projectRoot, 'packages/library')
const packRoot = join(projectRoot, '.tmp-pack')
const consumerRoot = join(projectRoot, '.tmp-consumer')
const packageJson = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8'))

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const pnpmCommand = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

function shellQuote(value) {
  return `"${String(value).replaceAll('"', '\\"')}"`
}

function runNpm(args, cwd) {
  return execSync(`${npmCommand} ${args.map(shellQuote).join(' ')}`, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function runPnpm(args, cwd) {
  execSync(`${pnpmCommand} ${args.map(shellQuote).join(' ')}`, {
    cwd,
    stdio: 'inherit',
  })
}

rmSync(packRoot, { recursive: true, force: true })
rmSync(consumerRoot, { recursive: true, force: true })
mkdirSync(packRoot, { recursive: true })
mkdirSync(consumerRoot, { recursive: true })
execSync(`${pnpmCommand} init`, { cwd: consumerRoot, stdio: 'ignore' })

const packOutput = runNpm(['pack', '--pack-destination', packRoot], packageRoot)
const tarballName = packOutput.trim().split(/\r?\n/).filter(Boolean).at(-1)
const tarballPath = join(packRoot, tarballName)

execSync(`${pnpmCommand} add --ignore-scripts ${shellQuote(tarballPath)}`, {
  cwd: consumerRoot,
  stdio: 'inherit',
})

const installedPackage = join(consumerRoot, 'node_modules', packageJson.name)
runPnpm(['add', '--ignore-scripts', 'vue@^3.5.0', 'three@^0.149.0', '@paper-design/shaders@^0.0.80'], consumerRoot)

for (const [specifier, target] of Object.entries(packageJson.exports)) {
  const importTarget = typeof target === 'string' ? target : target.import
  const filePath = join(installedPackage, importTarget)
  if (!existsSync(filePath)) throw new Error(`Packed entry is missing: ${specifier} -> ${importTarget}`)
  if (specifier.endsWith('.css')) {
    continue
  }
  if (specifier === './package.json') {
    if (!existsSync(join(installedPackage, 'package.json'))) throw new Error('Packed package.json is missing')
    continue
  }

  const moduleName = specifier === '.' ? packageJson.name : `${packageJson.name}${specifier.slice(1)}`
  execFileSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(moduleName)})`], {
    cwd: consumerRoot,
    stdio: 'inherit',
  })
  execFileSync(process.execPath, ['-e', `require(${JSON.stringify(moduleName)})`], {
    cwd: consumerRoot,
    stdio: 'inherit',
  })
}

rmSync(packRoot, { recursive: true, force: true })
rmSync(consumerRoot, { recursive: true, force: true })
console.log(`Package check passed for ${packageJson.name}@${packageJson.version}: ${Object.keys(packageJson.exports).length} exports.`)
