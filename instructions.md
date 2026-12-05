# Radarr

## Documentation

- [Radarr Quick Start Guide](https://github.com/Servarr/Wiki/blob/master/radarr/quick-start-guide.md) — the upstream walkthrough of first setup
- [Radarr Settings](https://github.com/Servarr/Wiki/blob/master/radarr/settings.md) — every settings page explained
- [Radarr FAQ](https://github.com/Servarr/Wiki/blob/master/radarr/faq.md) — common questions about searching, importing and quality
- [Radarr Troubleshooting](https://github.com/Servarr/Wiki/blob/master/radarr/troubleshooting.md) — diagnosing failed downloads and imports

## What you get on StartOS

- The Radarr web interface, behind a login that is set up for you.
- Optional managed qBittorrent and NZBGet download clients on this server, with connection details kept up to date for you.
- Indexers from Prowlarr on this server, once you run **Connect Prowlarr**.
- Your movie library kept on a StartOS shared volume, or in FileBrowser Quantum or NextExplorer, where you can browse the files and where Jellyfin can read them.
- Radarr's settings, history and library database in StartOS backups. The movie files are backed up with the shared volume, FileBrowser Quantum or NextExplorer that holds them.

## Getting set up

1. Install FileBrowser Quantum or NextExplorer, if you have neither. To use a StartOS shared volume instead, follow [Keeping your library on a shared volume](#keeping-your-library-on-a-shared-volume) in place of steps 1, 3 and 4.
2. Run **Set Admin Password** and save the username and password it shows.
3. Run **Media Storage** and choose FileBrowser Quantum, NextExplorer, or both.
4. In qBittorrent or NZBGet, run **Set Download Location** and choose the same file manager. Radarr can only import downloads it can see, and moves them fastest when they are on the same file manager as your library. Configure your news server in NZBGet if using Usenet.
5. Run **Connect qBittorrent**, **Connect NZBGet**, or both.
6. If you use Prowlarr, run **Connect Prowlarr**. Indexers you add in Prowlarr then appear in Radarr on their own.
7. Start Radarr, open the Web UI, and sign in.
8. On the storage you chose, create a folder for your movies, such as `movies`.
9. In Radarr, go to **Settings → Media Management → Root Folders → Add Root Folder** and pick that folder:
   - Shared volume: `/mnt/volumes/<volume name>/movies`
   - FileBrowser Quantum: `/mnt/filebrowser/movies`
   - NextExplorer: `/mnt/nextexplorer/<location>/movies`, where `<location>` is one of NextExplorer's locations, such as `Files`
10. Add movies in Radarr with **Movies → Add New**. If Jellyfin has access to the same storage, point a Jellyfin library at that folder.

## Keeping your library on a shared volume

A shared volume is a folder StartOS manages outside any one service — on your server's drive, an external drive, or a network share — so several services, and other devices, can use the same files. You can use one in place of a file manager:

1. In StartOS, open **System → Shared Volumes** and create a volume, or pick one you already have.
2. Give Radarr **Read/write** access to it, either there or on this service's **Shared Volumes** tab. You do not select the volume in **Media Storage**.
3. If you use qBittorrent, give it **Read/write** access too, then run **Set Download Location**, choose **Shared volume** and pick the same volume. For NZBGet, select a file manager for its downloads and enable that file manager in Radarr's **Media Storage** action.

Things to know:

- **Each service needs its own access.** Radarr only imports downloads from a volume it has been given itself.
- **Use a new name and finish each rename before starting another.** Radarr updates library paths on restart without moving files. If you rename a volume again during an unfinished update, restore the pending name shown in the service log and restart Radarr, or follow the manual recovery steps below. If Radarr cannot recreate a root folder because it has read-only access, grant it read/write access and restart.
- **Do not reuse a name that Radarr still references**, even if you removed its grant. Radarr cannot tell which volume an old path refers to once another volume has used the name. If a name conflict blocks an update, use the manual recovery steps below.
- **Giving, changing, renaming or removing access restarts Radarr**, which takes a few seconds.
- **If a volume is offline** — an unplugged drive, a network share that is down — Radarr keeps running, and the **Shared Volumes** health check names what is missing.
- **Radarr shows a "mounted read-only" warning** under **System → Status** even with a read/write shared-volume grant. With read/write access it is a false alarm; a read-only grant really does prevent writes.
- **Back the volume up separately.** A backup of Radarr does not include the files on a shared volume; select the volume itself when you create a StartOS backup.

### Fixing library paths after a blocked rename

1. Give each affected volume a fresh name, including any volume still using an old or pending name shown in the service log. Give Radarr access again to any revoked volume whose files you want in the library. Removing and restoring access does not reset a pending rename.
2. In Radarr, add the root folders at the new paths. Update affected movie paths and collection root folders to point at the files on the correct volumes. If Radarr offers to move files, choose **No**. Remove the obsolete root folders from Radarr's settings once no movies or collections use them.
3. Restart Radarr after all references to the obsolete paths have been removed. It can then record the current names without rewriting the repaired library.

## Using Radarr

- **Reset Admin Password** generates a new password and restarts Radarr. The old password stops working.
- **Media Storage** changes which file managers Radarr can use, and restarts Radarr. Shared volumes are not chosen there.
- **Connect qBittorrent** / **Disconnect qBittorrent** adds qBittorrent as a download client, or removes Radarr's `qBittorrent (StartOS)` download client. The connection follows qBittorrent automatically; there is nothing to redo when qBittorrent's password changes.
- **Connect NZBGet** / **Disconnect NZBGet** manages only `NZBGet (StartOS)`, without removing qBittorrent or manually named clients. The initial category is `radarr`; keep it in NZBGet, or select another category consistently in both applications. Authentication follows NZBGet automatically, including after an admin-password reset. Changing the connection restarts Radarr.
- **Connect Prowlarr** / **Disconnect Prowlarr** adds Radarr to Prowlarr's **Settings → Apps** as `Radarr (StartOS)`, so Prowlarr syncs its indexers here, or removes it. Disconnecting leaves the indexers already synced; delete the ones ending in **(Prowlarr)** under **Settings → Indexers**. Changing the connection restarts Radarr.
- Radarr's login is managed by StartOS: changing the username or authentication method in Radarr's settings is undone on the next restart. Use **Reset Admin Password** instead.
