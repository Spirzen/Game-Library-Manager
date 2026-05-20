import { shell } from 'electron'
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { extname } from 'path'
import type { Game, LaunchProfile } from '../shared/types'
import type { AppSettings } from '../shared/types'
import { recordLaunch, trackPlaySession } from './playtime'
import { parseLaunchArgs } from './args'
import { setDiscordActivity, clearDiscordActivity } from './discord'

export interface ResolvedLaunch {
  game: Game
  profile: LaunchProfile
  exe: string
  args: string[]
  cwd: string | undefined
  runAsAdmin: boolean
  useSteam: boolean
}

export function resolveLaunch(
  game: Game,
  settings: AppSettings,
  profileId?: string
): ResolvedLaunch {
  const profiles = game.launchProfiles?.length
    ? game.launchProfiles
    : [{ id: 'default', name: 'По умолчанию' }]

  let profile =
    profiles.find((p) => p.id === profileId) ??
    profiles.find((p) => p.id === game.defaultProfileId) ??
    profiles[0]

  const exe = profile.executablePath?.trim() || game.executablePath
  const args = parseLaunchArgs(profile.args)
  const cwd = profile.cwd?.trim() || game.installDir
  const runAsAdmin = !!profile.runAsAdmin

  const useSteam =
    !!game.steamAppId &&
    (profile.useSteamLaunch === true ||
      (profile.useSteamLaunch !== false &&
        settings.preferSteamProtocol !== false &&
        !profile.executablePath?.trim() &&
        (!exe.trim() || !existsSync(exe) || exe.toLowerCase().endsWith('steam.exe'))))

  return { game, profile, exe, args, cwd, runAsAdmin, useSteam }
}

async function runScript(scriptPath: string): Promise<void> {
  if (!scriptPath?.trim() || !existsSync(scriptPath)) return

  const ext = extname(scriptPath).toLowerCase()
  return new Promise((resolve) => {
    let child
    if (ext === '.ps1') {
      child = spawn(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
        { detached: true, stdio: 'ignore', windowsHide: true }
      )
    } else {
      child = spawn('cmd.exe', ['/c', scriptPath], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        shell: true
      })
    }
    child?.unref()
    setTimeout(resolve, 600)
  })
}

function spawnWindowsAdmin(exe: string, args: string[], cwd?: string): void {
  const argList = args.length ? args.map((a) => `'${a.replace(/'/g, "''")}'`).join(', ') : "''"
  const wd = cwd ? `-WorkingDirectory '${cwd.replace(/'/g, "''")}'` : ''
  const ps = `Start-Process -FilePath '${exe.replace(/'/g, "''")}' -ArgumentList ${argList} ${wd} -Verb RunAs`
  spawn('powershell.exe', ['-NoProfile', '-Command', ps], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  }).unref()
}

function spawnNormal(exe: string, args: string[], cwd?: string): number | undefined {
  const child = spawn(exe, args, {
    detached: true,
    stdio: 'ignore',
    cwd,
    windowsHide: true
  })
  child.unref()
  return child.pid
}

export async function launchGame(
  game: Game,
  settings: AppSettings,
  profileId?: string
): Promise<void> {
  const resolved = resolveLaunch(game, settings, profileId)
  recordLaunch(game.id)

  if (settings.globalPreLaunchScript) {
    await runScript(settings.globalPreLaunchScript)
  }
  if (resolved.profile.preLaunchScript) {
    await runScript(resolved.profile.preLaunchScript)
  }

  if (resolved.useSteam && game.steamAppId) {
    await shell.openExternal(`steam://rungameid/${game.steamAppId}`)
    await setDiscordActivity(game, resolved.profile.name)
    return
  }

  if (!existsSync(resolved.exe)) {
    throw new Error(`Файл не найден: ${resolved.exe}`)
  }

  let pid: number | undefined
  if (resolved.runAsAdmin && process.platform === 'win32') {
    spawnWindowsAdmin(resolved.exe, resolved.args, resolved.cwd)
  } else {
    pid = spawnNormal(resolved.exe, resolved.args, resolved.cwd)
  }

  trackPlaySession(game.id, pid)
  await setDiscordActivity(game, resolved.profile.name)
}

export async function stopDiscordOnQuit(): Promise<void> {
  await clearDiscordActivity()
}
