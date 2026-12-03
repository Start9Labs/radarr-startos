import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { hasMediaStorage } from '../utils'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  mediaSources: Value.multiselect({
    name: i18n('Media Storage'),
    description: i18n(
      '- FileBrowser Quantum: mounted at /mnt/filebrowser\n- NextExplorer: mounted at /mnt/nextexplorer, one folder per location, such as /mnt/nextexplorer/Files',
    ),
    values: {
      filebrowser: i18n('FileBrowser Quantum'),
      nextexplorer: i18n('NextExplorer'),
    },
    default: [],
  }),
})

export const mediaStorage = sdk.Action.withInput(
  'media-storage',

  async () => ({
    name: i18n('Media Storage'),
    description: i18n(
      'Choose which file managers Radarr can read and write movies in. Each one is mounted read-write, and changing the selection restarts Radarr. Shared volumes are not chosen here: give Radarr access to one in StartOS and it is mounted at /mnt/volumes/<volume name>.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async ({ effects }) => ({
    mediaSources:
      (await storeJson.read((s) => s.mediaSources).const(effects)) ?? [],
  }),

  async ({ effects, input }) => {
    if (
      !hasMediaStorage(
        input.mediaSources,
        await sdk.getSharedVolumes(effects).once(),
      )
    )
      throw new Error(
        i18n(
          'Choose where Radarr keeps your movies, or give it access to a shared volume',
        ),
      )
    await storeJson.merge(effects, { mediaSources: input.mediaSources })
  },
)
