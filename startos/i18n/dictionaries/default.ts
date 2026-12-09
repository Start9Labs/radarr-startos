export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Radarr!': 0,
  'Web Interface': 1,
  'The web interface is ready': 2,
  'The web interface is not ready': 3,

  // interfaces.ts
  'Web UI': 4,
  'The Radarr web interface and API': 5,

  // actions/setAdminPassword.ts
  'Set Admin Password': 6,
  'Reset Admin Password': 7,
  'Generate a new random password for the Radarr admin account.': 8,
  'Replaces the current admin password. The old password stops working, and Radarr restarts.': 9,
  'Login Credentials': 10,
  'Use these credentials to sign in to Radarr.': 11,
  Username: 12,
  Password: 13,

  // actions/mediaStorage.ts
  'Media Storage': 14,
  '- FileBrowser Quantum: mounted at /mnt/filebrowser\n- NextExplorer: mounted at /mnt/nextexplorer, one folder per location, such as /mnt/nextexplorer/Files': 15,
  'FileBrowser Quantum': 16,
  NextExplorer: 17,
  'Choose which file managers Radarr can read and write movies in. Each one is mounted read-write, and changing the selection restarts Radarr. Shared volumes are not chosen here: give Radarr access to one in StartOS and it is mounted at /mnt/volumes/<volume name>.': 18,

  // init/tasks.ts
  'Set the admin password before signing in': 19,
  'Choose where Radarr keeps your movies, or give it access to a shared volume': 20,

  // actions/connectQbittorrent.ts
  'Disconnect qBittorrent': 21,
  'Removes the qBittorrent (StartOS) download client from Radarr.': 22,
  'Connect qBittorrent': 23,
  'Add qBittorrent on this server as a download client in Radarr, and keep its address and login up to date. Changing it restarts Radarr.': 24,
  'Disconnect NZBGet': 25,
  'Connect NZBGet': 26,
  'Manage the NZBGet download client. Changing the connection restarts the service; select the same shared storage for imports.': 27,
  'Removes only the NZBGet (StartOS) download client.': 28,

  // actions/connectProwlarr.ts
  'Disconnect Prowlarr': 29,
  'Connect Prowlarr': 30,
  'Sync the indexers in Prowlarr on this server to Radarr. Changing the connection restarts Radarr.': 31,
  'Removes the Radarr (StartOS) application from Prowlarr. Indexers it already synced stay in Radarr.': 32,
  'Shared Volumes': 33,
  'Not available: ${names}': 34,
  'Available under /mnt/volumes: ${names}': 35,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
