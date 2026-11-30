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
8. In your file manager, create a folder for your movies, such as `movies`.
9. In Radarr, go to **Settings → Media Management → Root Folders → Add Root Folder** and pick that folder:
   - FileBrowser Quantum: `/mnt/filebrowser/movies`
   - NextExplorer: `/mnt/nextexplorer/<location>/movies`, where `<location>` is one of NextExplorer's locations, such as `Files`
10. Point a Jellyfin library at the same folder, then add movies in Radarr with **Movies → Add New**.

## Keeping your library on a shared volume

A shared volume is a folder StartOS manages outside any one service — on your server's drive, an external drive, or a network share — so several services, and other devices, can use the same files. You can use one in place of a file manager:

1. In StartOS, open **System → Shared Volumes** and create a volume, or pick one you already have.
2. Give Radarr **Read/write** access to it, either there or on this service's **Shared Volumes** tab, and give qBittorrent the same. There is nothing to choose in **Media Storage**.
3. In qBittorrent, run **Set Download Location**, choose **Shared volume** and pick the same volume.
4. In Radarr, add the root folder `/mnt/volumes/<volume name>/movies`.

Things to know:

- **Each service needs its own access.** Radarr only imports downloads from a volume it has been given itself.
- **Renaming a volume in StartOS renames its folder.** Radarr updates its root folders and your movies to the new path when it restarts; nothing on disk moves.
- **Giving, changing, renaming or removing access restarts Radarr**, which takes a few seconds.
- **If a volume is offline** — an unplugged drive, a network share that is down — Radarr keeps running, and the **Shared Volumes** health check names what is missing.
- **Radarr shows a "mounted read-only" warning** under **System → Status** for a library on a shared volume. It is a false alarm; importing works.
- **Back the volume up separately.** A backup of Radarr does not include the files on a shared volume; select the volume itself when you create a StartOS backup.

## Using Radarr

- **Reset Admin Password** generates a new password and restarts Radarr. The old password stops working.
- **Media Storage** changes which file managers Radarr can use, and restarts Radarr. Shared volumes are not chosen there.
- **Connect qBittorrent** / **Disconnect qBittorrent** adds qBittorrent as a download client, or removes Radarr's `qBittorrent (StartOS)` download client. The connection follows qBittorrent automatically; there is nothing to redo when qBittorrent's password changes.
- **Connect NZBGet** / **Disconnect NZBGet** manages only `NZBGet (StartOS)`, without removing qBittorrent or manually named clients. The initial category is `radarr`; keep it in NZBGet, or select another category consistently in both applications. Authentication follows NZBGet automatically, including after an admin-password reset. Changing the connection restarts Radarr.
- **Connect Prowlarr** / **Disconnect Prowlarr** adds Radarr to Prowlarr's **Settings → Apps** as `Radarr (StartOS)`, so Prowlarr syncs its indexers here, or removes it. Disconnecting leaves the indexers already synced; delete the ones ending in **(Prowlarr)** under **Settings → Indexers**. Changing the connection restarts Radarr.
- Radarr's login is managed by StartOS: changing the username or authentication method in Radarr's settings is undone on the next restart. Use **Reset Admin Password** instead.
