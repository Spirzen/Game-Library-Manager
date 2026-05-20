import type { Game } from '../shared/types'
import { getSettings } from './settings'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let rpcClient: any = null
let connected = false

async function getClient(): Promise<typeof rpcClient> {
  const settings = getSettings()
  if (!settings.discordEnabled || !settings.discordClientId?.trim()) return null

  if (rpcClient && connected) return rpcClient

  try {
    const RPC = await import('discord-rpc')
    const Client = RPC.default?.Client ?? RPC.Client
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
