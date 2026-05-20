import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export interface RegSubkey {
  path: string
  values: Record<string, string>
}

const cache = new Map<string, RegSubkey[]>()

function cacheKey(op: string, path: string): string {
  return `${op}:${path}`
}

/** Parse output of `reg query KEY` (single key, no /s) */
export function parseRegQueryKey(stdout: string, keyPath: string): RegSubkey {
  const values: Record<string, string> = {}
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('HKEY_')) continue
    const match = trimmed.match(/^(\S+)\s+REG_\w+\s+(.+)$/)
    if (match) values[match[1]] = match[2].trim()
  }
  return { path: keyPath, values }
}

/** Parse output of `reg query KEY /s` on Windows */
export function parseRegQueryS(stdout: string): RegSubkey[] {
  const entries: RegSubkey[] = []
  let current: RegSubkey | null = null

  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue

    if (trimmed.startsWith('HKEY_')) {
      if (current) entries.push(current)
      current = { path: trimmed, values: {} }
      continue
    }

    if (!current) continue

    const match = trimmed.match(/^(\S+)\s+REG_\w+\s+(.+)$/)
    if (match) current.values[match[1]] = match[2].trim()
  }

  if (current) entries.push(current)
  return entries
}

async function runRegQuery(args: string[]): Promise<string> {
  const { stdout } = await execFileAsync('reg', args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 2 * 1024 * 1024
  })
  return String(stdout)
}

/** Read values for one registry key (no subtree walk). */
export async function queryRegistryKey(keyPath: string): Promise<RegSubkey | null> {
  if (process.platform !== 'win32') return null
  try {
    const stdout = await runRegQuery(['query', keyPath])
    return parseRegQueryKey(stdout, keyPath)
  } catch {
    return null
  }
}

/** Direct child key paths under parent (one level). */
export async function listRegistryChildKeys(parentPath: string): Promise<string[]> {
  if (process.platform !== 'win32') return []
  const ck = cacheKey('children', parentPath)
  const hit = cache.get(ck)
  if (hit) return hit.map((e) => e.path)

  try {
    const stdout = await runRegQuery(['query', parentPath])
    const prefix = `${parentPath}\\`
    const children: string[] = []
    for (const line of stdout.split(/\r?\n/)) {
      const t = line.trim()
      if (!t.startsWith('HKEY_') || t === parentPath) continue
      if (t.startsWith(prefix)) {
        const rest = t.slice(prefix.length)
        if (rest && !rest.includes('\\')) children.push(t)
      }
    }
    cache.set(ck, children.map((path) => ({ path, values: {} })))
    return children
  } catch {
    return []
  }
}

/** Query each direct child under parent — faster than `reg query /s` for launcher install lists. */
export async function queryRegistryChildren(parentPath: string): Promise<RegSubkey[]> {
  if (process.platform !== 'win32') return []
  const ck = cacheKey('child-values', parentPath)
  const hit = cache.get(ck)
  if (hit) return hit

  const childPaths = await listRegistryChildKeys(parentPath)
  const entries: RegSubkey[] = []
  for (const path of childPaths) {
    const entry = await queryRegistryKey(path)
    if (entry) entries.push(entry)
  }
  cache.set(ck, entries)
  return entries
}

/** Full subtree scan — use sparingly (large trees). */
export async function queryRegistryTree(keyPath: string): Promise<RegSubkey[]> {
  if (process.platform !== 'win32') return []
  const ck = cacheKey('tree', keyPath)
  const hit = cache.get(ck)
  if (hit) return hit

  try {
    const stdout = await runRegQuery(['query', keyPath, '/s'])
    const entries = parseRegQueryS(stdout)
    cache.set(ck, entries)
    return entries
  } catch {
    return []
  }
}

export function clearRegistryCache(): void {
  cache.clear()
}
