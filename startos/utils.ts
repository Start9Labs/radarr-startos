import { T } from '@start9labs/start-sdk'
import {
  ArrApi,
  downloadClientAddressFields,
  reconcileArrDownloadClient,
} from 'nzbget-startos/startos/utils'
import { storeJson } from './fileModels/store.json'

export const uiPort = 7878
export const uiHostId = 'ui-multi'
export const adminUsername = 'admin'
// Shared media paths must match qBittorrent, NZBGet and Jellyfin.
export const filebrowserMountpoint = '/mnt/filebrowser'
export const nextexplorerMountpoint = '/mnt/nextexplorer'
export const qbittorrentMountpoint = '/mnt/qbittorrent'
export const nzbgetMountpoint = '/mnt/nzbget'
export const prowlarrMountpoint = '/mnt/prowlarr'
// Must match qBittorrent's shared-volume mount path.
export const sharedVolumePath = (name: string) => `/mnt/volumes/${name}`

// A grant counts as configured storage even when the volume is offline.
export const hasMediaStorage = (
  mediaSources: readonly string[],
  sharedVolumes: readonly T.GrantedSharedVolume[],
) => mediaSources.length > 0 || sharedVolumes.length > 0

const local = `http://127.0.0.1:${uiPort}`

async function api<A>(
  apiKey: string,
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<A> {
  const res = await fetch(`${local}/api/v3${path}`, {
    method,
    headers: { 'X-Api-Key': apiKey, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text}`)
  return JSON.parse(text || 'null')
}

async function canLogIn(password: string) {
  const res = await fetch(`${local}/login`, {
    method: 'POST',
    body: new URLSearchParams({ username: adminUsername, password }),
    redirect: 'manual',
  })
  return (
    res.status === 302 && !res.headers.get('location')?.includes('loginFailed')
  )
}

export type SharedVolume = { id: string; name: string; mounted: boolean }

type Located = { id: number; path: string }

// Automatic rewrites require both names to identify the same volume ID.
async function followRenamedVolumes(
  effects: T.Effects,
  request: ArrApi,
  volumes: SharedVolume[],
) {
  const state = await storeJson
    .read((s) => ({
      names: s.sharedVolumeNames,
      targets: s.sharedVolumeRenameTargets,
    }))
    .once()
  const known = state?.names ?? {}
  const pending = state?.targets ?? {}
  const grants = new Map(volumes.map(({ id, name }) => [id, name]))
  const owners = new Set([...grants.keys(), ...Object.keys(pending)])
  const renamed = volumes.flatMap(({ id, name, mounted }) => {
    if (!mounted) return []
    const target = pending[id]
    if (target !== undefined && target !== name)
      throw new Error(
        `Shared volume ${id} has an unfinished rename to ${JSON.stringify(target)}. Restore that name and restart Radarr to finish before renaming again.`,
      )
    const previousName = known[id]
    if (previousName === undefined || previousName === name) return []
    for (const other of owners) {
      if (other === id) continue
      const conflict = [grants.get(other), known[other], pending[other]].find(
        (otherName) => otherName === previousName || otherName === name,
      )
      if (conflict !== undefined)
        throw new Error(
          `Cannot follow shared volume ${id} from ${JSON.stringify(previousName)} to ${JSON.stringify(name)}: ${JSON.stringify(conflict)} also identifies volume ${other}. Rename this volume to a name no other volume has used. If that does not clear it, revoke and re-grant Radarr's access to this volume, which drops its old name, then repair its root folders in Radarr.`,
        )
    }
    return [{ id, name, previousName }]
  })

  if (renamed.some(({ id }) => pending[id] === undefined)) {
    const targets = {
      ...pending,
      ...Object.fromEntries(renamed.map(({ id, name }) => [id, name])),
    }
    await storeJson.update(effects, (store) => {
      if (!store) throw new Error('store.json is missing')
      return { ...store, sharedVolumeRenameTargets: targets }
    })
  }

  const renames = renamed.map(({ previousName, name }) => [
    sharedVolumePath(previousName),
    sharedVolumePath(name),
  ])
  const moved = (path: string) => {
    for (const [from, to] of renames)
      if (path === from || path.startsWith(`${from}/`))
        return to + path.slice(from.length)
    return null
  }
  const trim = (path: string) => path.replace(/\/+$/, '')

  if (renames.length) {
    const roots = (
      await request<(Located & Record<string, unknown>)[]>('/rootfolder')
    ).map((root) => ({ ...root, path: trim(root.path) }))
    const library =
      await request<(Located & Record<string, unknown>)[]>('/movie')

    for (const { id, ...root } of roots) {
      const path = moved(root.path)
      if (path && !roots.some((r) => r.path === path))
        await request('/rootfolder', 'POST', { ...root, path })
    }

    // Radarr keeps each folder relative to its root folder, so everything under
    // one root folder moves in a single bulk edit. The bulk edit only accepts a
    // root folder, so what sits outside them all is moved one at a time.
    const byRoot = new Map<string, number[]>()
    for (const item of library) {
      const path = moved(trim(item.path))
      if (!path) continue
      const root = roots
        .map((r) => r.path)
        .filter((r) => item.path.startsWith(`${r}/`))
        .sort((a, b) => b.length - a.length)[0]
      if (root) byRoot.set(root, [...(byRoot.get(root) ?? []), item.id])
      else
        await request(`/movie/${item.id}?moveFiles=false`, 'PUT', {
          ...item,
          path,
          rootFolderPath: undefined,
        })
    }
    for (const [root, ids] of byRoot)
      await request('/movie/editor', 'PUT', {
        movieIds: ids,
        rootFolderPath: moved(root),
        moveFiles: false,
      })

    // A collection records the root folder its future movies are added to.
    const collections = new Map<string, number[]>()
    for (const { id, rootFolderPath } of await request<
      { id: number; rootFolderPath: string | null }[]
    >('/collection')) {
      const path = rootFolderPath && moved(trim(rootFolderPath))
      if (path) collections.set(path, [...(collections.get(path) ?? []), id])
    }
    for (const [rootFolderPath, collectionIds] of collections)
      await request('/collection', 'PUT', { collectionIds, rootFolderPath })

    for (const root of roots)
      if (moved(root.path)) await request(`/rootfolder/${root.id}`, 'DELETE')
  }

  const completed = new Set(renamed.map(({ id }) => id))
  const remaining = Object.fromEntries(
    Object.entries(pending).filter(([id]) => !completed.has(id)),
  )
  const names = Object.fromEntries([
    ...Object.entries(known).filter(([id]) => remaining[id] !== undefined),
    ...volumes.map(
      ({ id, name, mounted }) =>
        [id, mounted ? name : (known[id] ?? name)] as const,
    ),
  ])
  if (completed.size > 0 || JSON.stringify(names) !== JSON.stringify(known))
    await storeJson.update(effects, (store) =>
      store
        ? {
            ...store,
            sharedVolumeNames: names,
            sharedVolumeRenameTargets: remaining,
          }
        : null,
    )
  for (const [from, to] of renames)
    console.info(`Shared volume renamed: ${from} -> ${to}`)
}

export async function reconcile(
  effects: T.Effects,
  apiKey: string,
  adminPassword: string | null,
  qbittorrent: {
    connected: boolean
    apiKey: string | null
    address: string | null
  },
  nzbget: {
    connected: boolean
    credentials: { username: string; password: string } | null
    address: string | null
  },
  sharedVolumes: SharedVolume[],
) {
  if (adminPassword && !(await canLogIn(adminPassword))) {
    const host = await api<object>(apiKey, '/config/host')
    await api(apiKey, '/config/host', 'PUT', {
      ...host,
      authenticationMethod: 'forms',
      authenticationRequired: 'enabled',
      username: adminUsername,
      password: adminPassword,
      passwordConfirmation: adminPassword,
    })
  }
  const request: ArrApi = (path, method, body) =>
    api(apiKey, path, method, body)
  const store = await storeJson.read().once()
  const qbittorrentClientId = await reconcileArrDownloadClient(request, {
    storedId: store?.qbittorrentClientId ?? null,
    name: 'qBittorrent (StartOS)',
    implementation: 'QBittorrent',
    connected: qbittorrent.connected,
    values:
      qbittorrent.address && qbittorrent.apiKey
        ? {
            ...downloadClientAddressFields(qbittorrent.address),
            apiKey: qbittorrent.apiKey,
            username: '',
            password: '',
          }
        : null,
  })
  const nzbgetClientId = await reconcileArrDownloadClient(request, {
    storedId: store?.nzbgetClientId ?? null,
    name: 'NZBGet (StartOS)',
    implementation: 'Nzbget',
    connected: nzbget.connected,
    values:
      nzbget.address && nzbget.credentials
        ? {
            ...downloadClientAddressFields(nzbget.address),
            username: nzbget.credentials.username,
            password: nzbget.credentials.password,
          }
        : null,
    // Must name a category seeded by NZBGet.
    defaults: { movieCategory: 'radarr' },
  })
  if (
    qbittorrentClientId !== (store?.qbittorrentClientId ?? null) ||
    nzbgetClientId !== (store?.nzbgetClientId ?? null)
  )
    await storeJson.merge(effects, { qbittorrentClientId, nzbgetClientId })
  await followRenamedVolumes(effects, request, sharedVolumes)
}
