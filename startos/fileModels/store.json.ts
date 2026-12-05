import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const nullableString = z.string().nullable().catch(null)

const shape = z.looseObject({
  apiKey: z.string(),
  adminPassword: nullableString,
  mediaSources: z.array(z.enum(['filebrowser', 'nextexplorer'])).catch([]),
  // First granted or last reconciled name by volume ID.
  // A revoked volume keeps its name while library paths still refer to it.
  sharedVolumeNames: z.record(z.string(), z.string()).catch({}),
  // Retries keep the same destination until all Radarr paths are reconciled.
  sharedVolumeRenameTargets: z.record(z.string(), z.string()).catch({}),
  // Observed conflicts outlive grant changes while library paths still use them.
  sharedVolumeNameConflicts: z.array(z.string()).catch([]),
  qbittorrentConnected: z.boolean().catch(false),
  qbittorrentClientId: z.number().nullable().catch(null),
  nzbgetConnected: z.boolean().catch(false),
  nzbgetClientId: z.number().nullable().catch(null),
  // Reconciliation may resolve null; explicit choices belong to the action.
  prowlarrConnected: z.boolean().nullable().catch(null),
  prowlarrAppId: z.number().nullable().catch(null),
  // Legacy ownership transfers once, independently of explicit connection choices.
  prowlarrLegacyPending: z.boolean().catch(true),
  // A disconnect stays pending until reconciled, even without a stored id.
  prowlarrRemovalPending: z.boolean().catch(false),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.startos, subpath: '/store.json' },
  shape,
)

export type StoreType = z.infer<typeof shape>
