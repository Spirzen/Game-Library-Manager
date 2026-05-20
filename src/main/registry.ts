import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export interface RegSubkey {
  path: string
  values: Record<string, string>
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
    if (match) {
      current.values[match[1]] = match[2].trim()
    }
  }

  if (current) entries.push(current)
  return entries
}

export async function queryRegistryTree(keyPath: string): Promise<RegSubkey[]> {
  if (process.platform !== 'win32') return []

  try {
    const { stdout } = await execFileAsync('reg', ['query', keyPath, '/s'], {
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 10 * 1024 * 1024
    })
    return parseRegQueryS(String(stdout))
  } catch {
    return []
  }
}
