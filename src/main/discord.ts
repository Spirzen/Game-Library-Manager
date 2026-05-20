import type { Game } from '../shared/types'
import { getSettings } from './settings'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let rpcClient: any = null
let connected = false

type DiscordRpcModule = {
  Client?: new (opts: { transport: string }) => DiscordRpcClient
  default?: { Client?: new (opts: { transport: string }) => DiscordRpcClient }
}

interface DiscordRpcClient {
  login(opts: { clientId: string }): Promise<void>
  setActivity(activity: object): Promise<void>
  clearActivity(): Promise<void>
  destroy(): Promise<void>
  on(event: string, fn: () => void): void
}

function loadDiscordRpcModule(): DiscordRpcModule | null {
  try {
    // CJS require — dynamic import() breaks in packaged Electron main
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('discord-rpc') as DiscordRpcModule
  } catch {
    return null
  }
}

async function getClient(): Promise<DiscordRpcClient | null> {
  const settings = getSettings()
  if (!settings.discordEnabled || !settings.discordClientId?.trim()) return null

  if (rpcClient && connected) return rpcClient

  try {
    const RPC = loadDiscordRpcModule()
    const Client = RPC?.default?.Client ?? RPC?.Client
    if (!Client) return null

    const client = new Client({ transport: 'ipc' })
    await client.login({ clientId: settings.discordClientId.trim() })
    rpcClient = client
    connected = true
    client.on('disconnected', () => {
      connected = false
      rpcClient = null
    })
    return client
  } catch {
    connected = false
    rpcClient = null
    return null
  }
}

export async function setDiscordActivity(game: Game, profileName?: string): Promise<void> {
  const client = await getClient()
  if (!client) return

  try {
    await client.setActivity({
      details: 'Играет через GLM',
      state: game.name,
      largeImageText: profileName ? `Профиль: ${profileName}` : undefined,
      startTimestamp: Date.now(),
      instance: false
    })
  } catch {
    /* Discord not running */
  }
}

export async function clearDiscordActivity(): Promise<void> {
  if (!rpcClient) return
  try {
    await rpcClient.clearActivity()
    await rpcClient.destroy()
  } catch {
    /* ignore */
  }
  rpcClient = null
  connected = false
}
