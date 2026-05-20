/** Split command-line args respecting double quotes */
export function parseLaunchArgs(argsStr?: string): string[] {
  if (!argsStr?.trim()) return []
  const result: string[] = []
  let current = ''
  let inQuote = false

  for (let i = 0; i < argsStr.length; i++) {
    const char = argsStr[i]
    if (char === '"') {
      inQuote = !inQuote
      continue
    }
    if (char === ' ' && !inQuote) {
      if (current) {
        result.push(current)
        current = ''
      }
      continue
    }
    current += char
  }
  if (current) result.push(current)
  return result
}
