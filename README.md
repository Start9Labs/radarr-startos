<p align="center">
  <img src="icon.svg" alt="Radarr Logo" width="21%">
</p>

# Radarr on StartOS

> Everything not listed in this document should behave the same as upstream Radarr.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

[Radarr](https://github.com/Radarr/Radarr) is a movie collection manager: it watches for the movies you want, sends releases to a download client, and imports the finished files into a library. This package owns Radarr's API key and admin login, closes the first-run "create a login" screen, manages optional qBittorrent and NZBGet download clients, registers itself with Prowlarr for indexer sync, publishes its API key for dependents, and keeps the library on a shared volume, in FileBrowser Quantum or in NextExplorer.

- **Upstream repo:** <https://github.com/Radarr/Radarr>
- **Wrapper repo:** <https://github.com/Start9Labs/radarr-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The LinuxServer image, run unmodified through its own s6-overlay entrypoint.

| Property      | Value                                       |
| ------------- | ------------------------------------------- |
| Image         | `lscr.io/linuxserver/radarr`                |
| Architectures | x86_64, aarch64                             |
| Command       | The image's `/init`, as PID 1 (`runAsInit`) |
| Environment   | `PUID=1000`, `PGID=1000`, `TZ=Etc/UTC`      |

| Subcontainer | Purpose                                       |
| ------------ | --------------------------------------------- |
| `radarr-sub` | The `primary` daemon — the one to `attach` to |

Radarr runs as uid 1000 (`abc`). The image's init re-owns `/config` to that uid on every boot, so files the package writes there as root are fine. In-app updates are disabled by the image (`UpdateMechanism=Docker`); Radarr is updated by updating the package.

The `reconcile` oneshot runs in the package's JavaScript context once `primary` is ready, on every start, against Radarr's API on `127.0.0.1:7878` with the stored API key:

- **Login.** If the stored password no longer logs in, it reads `GET /api/v3/config/host` and `PUT`s it back with Forms authentication, authentication required, username `admin` and the stored password, so a credential changed in Radarr's settings is reverted at the next start.
- **qBittorrent download client.** While qBittorrent is connected, it creates or updates a QBittorrent download client named `qBittorrent (StartOS)` (the name is unique, so it cannot collide with a client you named `qBittorrent`) at qBittorrent's bridge address, authenticating with qBittorrent's Web API key and no username or password, and records its id in `store.json` as `qbittorrentClientId`. It finds that client by the recorded id, or by its name when no id was recorded, so a start interrupted after the create never leaves a second client behind. Disconnected, it deletes that one client. Clients you add yourself are never touched, unless you name one `qBittorrent (StartOS)` in any letter case. A new client is created disabled and then enabled with `forceSave`, because Radarr tests an enabled client on create even with `forceSave`.
- **NZBGet download client.** The shared `reconcileArrDownloadClient` primitive, imported from `nzbget-startos`, independently manages `NZBGet (StartOS)` using NZBGet's restricted username and password, never its admin password, and tracks it as `nzbgetClientId`. Creation seeds category `radarr`, which NZBGet defines out of the box; later categories and non-connection settings remain user-owned. Disconnect deletes only the reserved client. Missing credentials or an absent bridge preserve its existing record until the dependency returns.

## Volume and Data Layout

Three volumes of its own, plus a read-write mount of each file manager the user selects, every shared volume granted to it, and a read-only mount of each connected and installed download client's `public` volume.

| Volume                 | Mount Point           | Purpose                                                                                                              |
| ---------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `main`                 | `/config`             | `config.xml`, `radarr.db`, `logs.db`, `MediaCover/`, `logs/`, and scheduled database copies                          |
| `startos`              | not mounted           | `store.json`                                                                                                         |
| `public`               | not mounted           | `api-key`, for dependents to mount read-only                                                                         |
| `filebrowser` `data`   | `/mnt/filebrowser`    | Movie library and downloads, when FileBrowser Quantum is selected                                                    |
| `nextexplorer` `data`  | `/mnt/nextexplorer`   | Movie library and downloads, when NextExplorer is selected; one directory per location                               |
| shared volumes         | `/mnt/volumes/<name>` | Movie library and downloads; every shared volume granted to Radarr, read-write or read-only as granted               |
| `qbittorrent` `public` | `/mnt/qbittorrent`    | Read-only while connected and installed; qBittorrent's `api-key`                                                     |
| `nzbget` `public`      | `/mnt/nzbget`         | Read-only while connected and installed; NZBGet's restricted username/password in `credentials.json`                 |
| `prowlarr` `public`    | `/mnt/prowlarr`       | Read-only while Prowlarr is installed and the connection is on, undecided, or awaiting removal; Prowlarr's `api-key` |

**The mount points are a contract with qBittorrent, NZBGet and Jellyfin.** qBittorrent and NZBGet mount the same volumes at the same paths, so a path either reports for a finished download is the path Radarr sees: no remote path mapping is needed, and a root folder on the same volume as the download lets Radarr hardlink instead of copy. Changing either mount point breaks that.

**Shared volumes follow the same contract by name.** Every shared volume granted to Radarr is mounted at `/mnt/volumes/<volume name>`, with nothing to select in Media Storage, and qBittorrent mounts each of its own grants at the same path. Grants do not pass through a dependency, so Radarr and qBittorrent each need their own access to a volume; a download Radarr cannot see is not imported. A volume that is offline at start (an unplugged drive, an unreachable share) leaves an empty read-only folder in its place and fails the Shared Volumes check; Radarr runs, and root folders on it show as missing until it is back. NZBGet has no shared-volume support, so its downloads still arrive through a file manager.

**Renames update library paths, not the files.** Once Radarr is ready, `reconcile` re-adds affected root folders at their new paths, updates movies without moving files, updates collection root folders, and removes the old root folders. Radarr requires write access to recreate a root folder. Import lists, the recycling bin and remote path mappings are not rewritten.

`store.json` records each volume ID's first granted name before Radarr starts. Reconciliation saves the pending destination before the first API write. A retry continues to that destination. The last reconciled name advances and the pending destination clears together after the API changes succeed or no root folder, movie, or collection root folder references either obsolete name. An unfinished rename retains both names if the volume goes offline or its grant is revoked. Otherwise, a revoked volume keeps its last name while Radarr still references it.

Before Radarr starts, the package also records names it observes under multiple volume IDs. Reconciliation refuses to rewrite from or to such a name while it has conflicting owners or Radarr still has a root folder, movie, or collection root folder under it. A grant change or a fresh name does not erase a conflict that still has library references; see the manual repair steps in `instructions.md`.

## File Models

Three models.

| File                 | Format | Modelled                  | Written by                                        |
| -------------------- | ------ | ------------------------- | ------------------------------------------------- |
| `store.json`         | JSON   | Yes — `FileHelper.json`   | Install init (`apiKey`), the actions, `reconcile` |
| `config.xml`         | XML    | Yes — `FileHelper.xml`    | Install init, then `setupMain` on every start     |
| `api-key` (`public`) | text   | Yes — `FileHelper.string` | Every init, from `store.json` `apiKey`            |

| `store.json` key         | Set by                                   | Notes                                                                            |
| ------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------- |
| `apiKey`                 | Install                                  | 32 hex characters; also published as `api-key` on `public`                       |
| `adminPassword`          | Set Admin Password                       | Plaintext, because Radarr's API takes the password itself                        |
| `mediaSources`           | Media Storage                            | `filebrowser`, `nextexplorer`, or both                                           |
| `sharedVolumeNames`      | Startup, `reconcile`                     | First granted or last reconciled name by shared volume ID                        |
| `sharedVolumeRenameTargets` | `reconcile`                           | Pending destination names by volume ID                                           |
| `sharedVolumeNameConflicts` | Startup, `reconcile`                  | Names observed under more than one volume ID                                     |
| `qbittorrentConnected`   | Connect qBittorrent                      | Whether qBittorrent is connected                                                 |
| `qbittorrentClientId`    | `reconcile`                              | Radarr's id for `qBittorrent (StartOS)`                                          |
| `nzbgetConnected`        | Connect NZBGet                           | Whether NZBGet is connected                                                      |
| `nzbgetClientId`         | `reconcile`                              | Radarr's id for `NZBGet (StartOS)`                                               |
| `prowlarrConnected`      | Connect Prowlarr, the `prowlarr` oneshot | Whether Prowlarr syncs to Radarr; `null` until decided                           |
| `prowlarrAppId`          | the `prowlarr` oneshot                   | Prowlarr's id for `Radarr (StartOS)`                                             |
| `prowlarrLegacyPending`  | Install, the `prowlarr` oneshot          | Legacy ownership awaiting handoff; false on fresh installs                       |
| `prowlarrRemovalPending` | Connect Prowlarr, the `prowlarr` oneshot | Disconnect awaiting reconciliation, even without an id                           |

`config.xml` is Radarr's own file and Radarr rewrites it whenever settings are saved. The package writes only these keys:

| Key                      | When         | Value                               |
| ------------------------ | ------------ | ----------------------------------- |
| `ApiKey`                 | Every start  | `store.json` `apiKey`               |
| `AuthenticationMethod`   | Every start  | `Forms`                             |
| `AuthenticationRequired` | Every start  | `Enabled`                           |
| `BindAddress`            | Every start  | `*`                                 |
| `Port`                   | Every start  | `7878`                              |
| `UrlBase`                | Every start  | empty                               |
| `TrustedNetworks`        | Every start  | The OS's bridge address (`getOsIp`) |
| `AnalyticsEnabled`       | Install only | `False`                             |

**Writing these before Radarr's first boot is what closes the first-run screen.** Out of the box Radarr starts with no authentication and offers whoever loads the UI first the chance to create the login. With Forms authentication and no user yet, it redirects everyone to a login page nobody can pass until `reconcile` creates the user.

**`AuthenticationRequired=Enabled` is forced because every proxied request comes from a local address.** Radarr's "disabled for local addresses" option would otherwise open the UI to anyone who can reach the interface.

**`TrustedNetworks` is the StartOS reverse proxy.** Without it Radarr ignores `X-Forwarded-Proto`, and its login redirect sends an HTTPS browser to an `http://` URL on the HTTPS port.

Everything else in `config.xml`, and every setting in the UI, is yours. Regenerating the API key in the UI does not stick: the next start restores the stored one.

## Dependencies

Five, all optional.

| Dependency     | Kind                              | Declared while            |
| -------------- | --------------------------------- | ------------------------- |
| `filebrowser`  | `exists`                          | Selected in Media Storage |
| `nextexplorer` | `exists`                          | Selected in Media Storage |
| `qbittorrent`  | `running`, health check `primary` | qBittorrent is connected  |
| `nzbget`       | `running`, health check `primary` | NZBGet is connected       |
| `prowlarr`     | `running`, health check `primary` | Prowlarr is connected     |

Radarr reads and writes a file manager's `data` volume whether or not that service is running, so it only has to be installed. While a selected file manager is uninstalled, Radarr mounts nothing of it and starts anyway: its root folders show as missing, the disk scan skips them, and imports into them are refused. Installing it again restarts Radarr, which mounts it. Both serve their volume as uid 1000, the uid Radarr runs as, so imported movies are immediately manageable there.

qBittorrent's bridge address is resolved with `getBridgeAddress` from qBittorrent's `ui-multi` host and its internal port, imported from `qbittorrent-startos`; a change to it restarts Radarr, which re-points the download client. The key is read from `/mnt/qbittorrent/api-key` and watched the same way, so when qBittorrent's key changes Radarr restarts and `reconcile` updates the client: the connection follows qBittorrent automatically. While qBittorrent is uninstalled its address resolves to nothing, so Radarr mounts nothing of it, starts normally and leaves the client as it is; installing qBittorrent again restarts Radarr, which reconnects it.

NZBGet's bridge address is resolved through its exported `uiHostId` and `uiPort` in the same way. Only username and password in `/mnt/nzbget/credentials.json` are watched: a change restarts Radarr and updates the managed client; changes to NZBGet's published download path do not restart Radarr. The credentials are not copied into `store.json`; Radarr retains them in its client settings. While NZBGet is uninstalled, its volume is not mounted and the existing client remains unchanged until it returns.

Prowlarr's bridge address is resolved from its `ui-multi` host and internal port, imported from `prowlarr-startos`, and its API key read from `/mnt/prowlarr/api-key`; a change to either restarts Radarr. The `prowlarr` oneshot then calls `reconcileProwlarrApplication`, imported from `prowlarr-startos`, against Prowlarr's API: connected, it creates or updates the application `Radarr (StartOS)` in Prowlarr with Radarr's own bridge address and API key and sync level **Full Sync**, adopting a record by its stored id, that name, or the owned id Prowlarr's migration hands off; a record named plainly `Radarr` is never adopted by name; disconnected, it deletes that record. It does not require `primary`, and retries until Prowlarr answers. While Prowlarr is uninstalled, Radarr mounts nothing of it and starts normally, and a pending removal is dropped since nothing is left to remove. Prowlarr deletes the record itself when Radarr is uninstalled.

An upgrade from a release without **Connect Prowlarr** starts with `prowlarrConnected` set to `null` and `prowlarrLegacyPending` set to `true`. Until the handoff completes, Radarr reads `/mnt/prowlarr/legacy-applications.json` (shape `legacyApplicationsShape`, imported from `prowlarr-startos`) and waits until Prowlarr publishes it. Its entry carries the old Connect Apps selection and owned record id. That id identifies the legacy record even after an explicit Connect or Disconnect. The legacy selection resolves only an undecided connection; an action's explicit choice takes precedence. Without an entry, an undecided connection adopts an existing `Radarr (StartOS)` record and otherwise records `false`. Successful reconciliation clears `prowlarrLegacyPending`. Fresh installs seed both fields as `false` and never import a legacy selection or id.

A completed reconciliation never overwrites a later action's choice. Disconnecting records `prowlarrRemovalPending` until deletion succeeds or Prowlarr is absent; absence also clears the legacy handoff. A missing stored id does not prove that no record exists.

## Network Access and Interfaces

One HTTP interface, serving both the web UI and the API.

| Interface | Id   | Type | Port | Masked | Description                      |
| --------- | ---- | ---- | ---- | ------ | -------------------------------- |
| Web UI    | `ui` | ui   | 7878 | No     | The Radarr web interface and API |

The host id is `ui-multi` and the internal port 7878; dependents resolve Radarr's bridge address from both (exported from `startos/utils.ts` as `uiHostId` and `uiPort`), so neither may change. **`api-key` at the root of the `public` volume is the interface dependents read:** the bare API key, no newline, alone on that volume. Radarr hands Prowlarr its address and key itself. The API takes the `X-Api-Key` header; the web UI uses a session cookie.

## Installation and First-Run Flow

Install generates the API key, seeds `config.xml`, and raises two critical tasks: Set Admin Password and Media Storage. Radarr does not start until both are done; granting Radarr a shared volume clears the Media Storage task without running it.

After that: connect qBittorrent or NZBGet, create a root folder, and add indexers, by hand or by running Connect Prowlarr. `instructions.md` walks through it.

## Actions

Five actions, all available whether or not Radarr is running. Each writes `store.json`, and the restart that triggers applies it.

### Set Admin Password / Reset Admin Password

- **When:** once at setup; again to rotate the password.
- **What it changes:** `adminPassword` in `store.json`; `reconcile` applies it to Radarr on the restart.
- **Cost:** seconds, then a restart.
- **Repeat safety:** safe; each run replaces the password, the old one stops working, and StartOS asks for confirmation once a password exists.
- **Outputs:** username `admin` and the password, masked and copyable.

### Media Storage

- **When:** at setup, and whenever you add or drop a file manager.
- **What it changes:** `mediaSources` in `store.json`, which decides the mounts and which dependencies are declared.
- **Cost:** a restart.
- **Repeat safety:** safe. Dropping a file manager unmounts it; root folders on it go missing in Radarr until it is selected again, and nothing on disk is touched.
- **Shared volumes** are not chosen here. The selection may be left empty once Radarr has access to a shared volume.

### Connect qBittorrent / Disconnect qBittorrent

- **When:** once, to connect; again to disconnect. Nothing to redo when qBittorrent's password or key changes.
- **What it changes:** toggles `qbittorrentConnected` in `store.json`, which declares the dependency, mounts qBittorrent's `public` volume while qBittorrent is installed, and has `reconcile` create or delete the managed client. StartOS asks for confirmation before disconnecting.
- **Cost:** a restart.
- **Repeat safety:** safe; connecting again reuses the one package-managed client.

### Connect NZBGet / Disconnect NZBGet

- **When:** once to connect, again to disconnect. Select NZBGet's file manager in Media Storage for imports; no reconnection is needed after its admin password changes.
- **What it changes:** toggles `nzbgetConnected` in `store.json`, which declares the dependency, mounts NZBGet's `public` volume while connected and installed, and has `reconcile` create, update or delete the reserved `NZBGet (StartOS)` record. The package reapplies its name, enabled state, host, port, SSL flag, username and password using NZBGet's restricted login, not its admin password. Creation seeds the `radarr` category defined by NZBGet; later category changes remain user-owned.
- **Cost:** a restart.
- **Repeat safety:** not idempotent; each run reverses selection. Reconciliation reuses the stored id or reserved case-insensitive name. Disconnecting leaves qBittorrent and manually added clients with other names untouched.

### Connect Prowlarr / Disconnect Prowlarr

- **When:** once Prowlarr is installed, to sync its indexers into Radarr; again to disconnect.
- **What it changes:** toggles `prowlarrConnected` in `store.json`, which declares the dependency and has the `prowlarr` oneshot create or delete `Radarr (StartOS)` in Prowlarr's **Settings → Apps**. Name, URLs, API key and sync level are reapplied on every start; sync categories and tags are yours. StartOS asks for confirmation before disconnecting.
- **Cost:** a restart.
- **Repeat safety:** connecting again reuses the one record. Disconnecting stops the sync, but indexers Prowlarr already added (named `<indexer> (Prowlarr)`) stay in Radarr until deleted there.

## Tasks

| Task               | Raised when                                           | Severity | Cleared by                                      |
| ------------------ | ----------------------------------------------------- | -------- | ----------------------------------------------- |
| Set Admin Password | No password in `store.json`                           | critical | Running the action                              |
| Media Storage      | No file manager selected and no shared volume granted | critical | Running the action, or granting a shared volume |

## Health Checks

| Check          | Probes                                                                                 | Failure means                                              |
| -------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Web Interface  | `GET /ping` on port 7878                                                               | Radarr is starting, migrating its database, or has crashed |
| Shared Volumes | Whether each granted shared volume mounted at start; present only while one is granted | A granted volume is offline; the message names it          |

`/ping` answers without authentication. The `reconcile` oneshot has no check of its own; its errors are in the service log.

## Backups and Restore

The `startos` and `main` volumes, excluding `MediaCover/` (poster and fanart cache, re-downloaded), `logs/`, `logs.db`, and `Backups/` (Radarr's own scheduled database copies, which the StartOS backup already covers). Radarr is stopped during the backup, so `radarr.db` is copied quiescent. The `public` volume is not backed up; init rewrites `api-key` from `store.json`.

The movie files themselves live in a shared volume, FileBrowser Quantum or NextExplorer and are backed up with it, not with this service: a shared volume is its own item in a StartOS backup, and a restored one is a new volume that has to be granted again. A restore brings back the library database, settings, download clients, the API key and the admin password; restore the file manager too, or Radarr's root folders point at movies that are not there. The next start reconciles each managed download client with its downloader's live address and credentials.

## Limitations and Differences

1. **Authentication cannot be turned off.** The package always applies Forms login with user `admin` on start; a different username or method set in the UI is reverted.
2. **The API key is fixed by the package.** Regenerating it in the UI lasts only until the next start.
3. **No local media storage.** Movies go to a shared volume, FileBrowser Quantum or NextExplorer; Radarr's own volume holds only its configuration.
4. **The `qBittorrent (StartOS)` and `NZBGet (StartOS)` clients' name, enabled state, host, port, SSL, username and password, and qBittorrent's API key, are reset on every start.** Other settings, including categories, remain user-owned.
5. **Radarr reports even read/write shared-volume grants as read-only.** **System → Status** reads the read-only placeholder underneath the shared-volume mount. A read-only grant, unlike this warning, prevents writes and blocks root-folder recreation during a rename.

---

## Quick Reference for AI Consumers

```yaml
package_id: 'radarr'
image: 'lscr.io/linuxserver/radarr'
architectures: [x86_64, aarch64]
subcontainers: [radarr-sub]
volumes:
  main: '/config'
  startos: 'store.json (not mounted)'
  public: 'api-key (not mounted); dependents mount it read-only'
dependency_mounts:
  prowlarr: '/mnt/prowlarr (public, read-only)'
  filebrowser: '/mnt/filebrowser (read-write)'
  nextexplorer: '/mnt/nextexplorer (read-write)'
  qbittorrent: '/mnt/qbittorrent (public, read-only)'
  nzbget: '/mnt/nzbget (public, read-only)'
shared_volumes: '/mnt/volumes/<name>, every granted one, read-write or read-only as granted'
file_models: [store.json, config.xml, public/api-key]
startos_managed_env_vars: [PUID, PGID, TZ]
dependencies:
  - { id: filebrowser, kind: exists, optional: true }
  - { id: nextexplorer, kind: exists, optional: true }
  - { id: qbittorrent, kind: running, optional: true }
  - { id: nzbget, kind: running, optional: true }
  - { id: prowlarr, kind: running, optional: true }
interfaces:
  ui: { host_id: ui-multi, port: 7878, type: ui, protocol: http }
actions:
  [
    set-admin-password,
    media-storage,
    connect-qbittorrent,
    connect-nzbget,
    connect-prowlarr,
  ]
tasks:
  - { action: set-admin-password, severity: critical }
  - { action: media-storage, severity: critical }
health_checks: [primary, shared-volumes]
oneshots: [reconcile, prowlarr]
api_key: 'store.json apiKey (startos volume); published as public api-key on every init; enforced into config.xml ApiKey on every start'
```
