import { T } from '@start9labs/start-sdk'
import {
  ArrApi,
  downloadClientAddressFields,
  reconcileArrDownloadClient,
} from 'nzbget-startos/startos/utils'
import { storeJson, type StoreType } from './fileModels/store.json'

export const uiPort = 7878
export const uiHostId = 'ui-multi'
export const adminUsername = 'admin'
// Shared media paths must match qBittorrent, NZBGet and Jellyfin.
export const filebrowserMountpoint = '/mnt/filebrowser'
export const nextexplorerMountpoint = '/mnt/nextexplorer'
export const qbittorrentMountpoint = '/mnt/qbittorrent'
export const nzbgetMountpoint = '/mnt/nzbget'
export const prowlarrMountpoint = '/mnt/prowlarr'
// Must match qBittorrent's and NZBGet's shared-volume mount path.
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

type Located = { id: number; path: string } & Record<string, unknown>
type CollectionPath = { id: number; rootFolderPath: string | null }

const isWithin = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`)

type SharedVolumePathState = Pick<
  StoreType,
  | 'sharedVolumeNames'
  | 'sharedVolumeRenameTargets'
  | 'sharedVolumeNameConflicts'
>

type VolumeNames = SharedVolumePathState['sharedVolumeNames']

function conflictingVolumeNames(
  known: VolumeNames,
  pending: VolumeNames,
  volumes: readonly SharedVolume[],
) {
  const owners = new Map<string, string>()
  const conflicts = new Set<string>()
  for (const [id, name] of [
    ...Object.entries(known),
    ...Object.entries(pending),
    ...volumes.map(({ id, name }) => [id, name] as const),
  ]) {
    const owner = owners.get(name)
    if (owner !== undefined && owner !== id) conflicts.add(name)
    owners.set(name, id)
  }
  return conflicts
}

/** Radarr must not expose new mounts before their names are recorded. */
export async function rememberSharedVolumeGrants(
  effects: T.Effects,
  volumes: readonly SharedVolume[],
) {
  if (!volumes.length) return
  await storeJson.update(effects, (store) => {
    if (!store) throw new Error('store.json is missing')
    const newGrants = volumes.filter(
      ({ id }) => store.sharedVolumeNames[id] === undefined,
    )
    const names = {
      ...store.sharedVolumeNames,
      ...Object.fromEntries(newGrants.map(({ id, name }) => [id, name])),
    }
    const recorded = new Set(store.sharedVolumeNameConflicts)
    const conflicts = new Set([
      ...recorded,
      ...conflictingVolumeNames(
        names,
        store.sharedVolumeRenameTargets,
        volumes,
      ),
    ])
    if (!newGrants.length && conflicts.size === recorded.size) return null
    return {
      ...store,
      sharedVolumeNames: names,
      sharedVolumeNameConflicts: [...conflicts],
    }
  })
}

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
      conflicts: s.sharedVolumeNameConflicts,
    }))
    .once()
  const savePathState = (patch: Partial<SharedVolumePathState>) =>
    storeJson.update(effects, (store) => {
      if (!store) throw new Error('store.json is missing')
      return { ...store, ...patch }
    })
  const known = state?.names ?? {}
  const pending = state?.targets ?? {}
  const grantedIds = new Set(volumes.map(({ id }) => id))
  const ungranted = Object.entries(known).filter(([id]) => !grantedIds.has(id))
  const reserved = new Set(state?.conflicts)
  const changed = volumes.filter(
    ({ id, name, mounted }) =>
      mounted &&
      known[id] !== undefined &&
      (known[id] !== name || pending[id] !== undefined),
  )
  const [folders, library, collectionPaths] =
    changed.length || reserved.size || ungranted.length
      ? await Promise.all([
          request<Located[]>('/rootfolder'),
          request<Located[]>('/movie'),
          request<CollectionPath[]>('/collection'),
        ])
      : ([[], [], []] as const)
  const trim = (path: string) => path.replace(/\/+$/, '')
  const roots = folders.map((root) => ({ ...root, path: trim(root.path) }))
  const paths = [
    ...roots.map(({ path }) => path),
    ...library.map(({ path }) => path),
    ...collectionPaths.flatMap(({ rootFolderPath }) =>
      rootFolderPath ? [rootFolderPath] : [],
    ),
  ]

  const hasPathsUnder = (name: string) => {
    const prefix = sharedVolumePath(name)
    return paths.some((path) => isWithin(path, prefix))
  }
  const referencedConflicts = [...reserved].filter(hasPathsUnder)
  const activeConflicts = (names: VolumeNames, targets: VolumeNames) =>
    new Set([
      ...referencedConflicts,
      ...conflictingVolumeNames(names, targets, volumes),
    ])
  const blocked = activeConflicts(known, pending)

  const renamed = changed.flatMap(({ id, name }) => {
    const previousName = known[id]
    const target = pending[id]
    const hasObsoletePaths = [previousName, target].some(
      (oldName) =>
        oldName !== undefined && oldName !== name && hasPathsUnder(oldName),
    )
    if (!hasObsoletePaths) return []

    if (target !== undefined && target !== name)
      throw new Error(
        `Shared volume ${id} has an unfinished rename from ${JSON.stringify(previousName)} to ${JSON.stringify(target)}. Restore the pending name and restart Radarr, or follow the manual recovery steps in the service instructions.`,
      )
    const conflict = [previousName, name].find((name) => blocked.has(name))
    if (conflict !== undefined)
      throw new Error(
        `Cannot follow shared volume ${id} from ${JSON.stringify(previousName)} to ${JSON.stringify(name)}: ${JSON.stringify(conflict)} has been used by more than one volume. For manual recovery, see the service instructions.`,
      )
    return [{ id, name, previousName }]
  })

  if (renamed.some(({ id }) => pending[id] === undefined))
    await savePathState({
      sharedVolumeRenameTargets: {
        ...pending,
        ...Object.fromEntries(renamed.map(({ id, name }) => [id, name])),
      },
    })

  const renames = renamed.map(({ previousName, name }) => [
    sharedVolumePath(previousName),
    sharedVolumePath(name),
  ])
  const moved = (path: string) => {
    for (const [from, to] of renames)
      if (isWithin(path, from)) return to + path.slice(from.length)
    return null
  }

  if (renames.length) {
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
    for (const { id, rootFolderPath } of collectionPaths) {
      const path = rootFolderPath && moved(trim(rootFolderPath))
      if (path) collections.set(path, [...(collections.get(path) ?? []), id])
    }
    for (const [rootFolderPath, collectionIds] of collections)
      await request('/collection', 'PUT', { collectionIds, rootFolderPath })

    for (const root of roots)
      if (moved(root.path)) await request(`/rootfolder/${root.id}`, 'DELETE')
  }

  const completed = new Set(changed.map(({ id }) => id))
  // Revocation does not discard a partially applied rename.
  const remaining = Object.fromEntries(
    Object.entries(pending).filter(([id]) => !completed.has(id)),
  )
  const names = Object.fromEntries([
    ...ungranted.filter(
      ([id, name]) => remaining[id] !== undefined || hasPathsUnder(name),
    ),
    ...volumes.map(
      ({ id, name, mounted }) =>
        [id, mounted ? name : (known[id] ?? name)] as const,
    ),
  ])
  const conflicts = activeConflicts(names, remaining)
  if (
    completed.size > 0 ||
    JSON.stringify(names) !== JSON.stringify(known) ||
    conflicts.size < reserved.size
  )
    await savePathState({
      sharedVolumeNames: names,
      sharedVolumeRenameTargets: remaining,
      sharedVolumeNameConflicts: [...conflicts],
    })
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
