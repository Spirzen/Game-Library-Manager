import { app, nativeImage } from 'electron'
import { existsSync } from 'fs'

const cache = new Map<string, string>()

export async function getExeIconDataUrl(exePath: string): Promise<string | null> {
  if (!exePath || !existsSync(exePath)) return null

  const cached = cache.get(exePath)
  if (cached) return cached

  try {
    const image = await app.getFileIcon(exePath, { size: 'large' })
    const dataUrl = image.toDataURL()
    if (dataUrl) cache.set(exePath, dataUrl)
    return dataUrl || null
  } catch {
    return null
  }
}

export function fileToDataUrl(filePath: string): string | null {
  if (!existsSync(filePath)) return null
  try {
    const image = nativeImage.createFromPath(filePath)
    if (image.isEmpty()) return null
    return image.resize({ width: 400, height: 600 }).toDataURL()
  } catch {
    return null
  }
}
