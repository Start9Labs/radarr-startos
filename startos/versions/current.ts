import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.0.3.10918:2',
  releaseNotes: {
    en_US:
      "Radarr can now keep your movie library on StartOS shared volumes. Every volume you give Radarr access to is mounted at /mnt/volumes under its name, the same path qBittorrent uses, so finished downloads on that volume are imported without copying. If you rename a volume in StartOS, Radarr's root folders and movies follow it. Requires StartOS 0.4.3 or later.",
    es_ES:
      'Radarr ahora puede guardar tu biblioteca de películas en volúmenes compartidos de StartOS. Cada volumen al que des acceso a Radarr se monta en /mnt/volumes con su nombre, la misma ruta que usa qBittorrent, de modo que las descargas terminadas en ese volumen se importan sin copiarse. Si cambias el nombre de un volumen en StartOS, las carpetas raíz y las películas de Radarr lo siguen. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Radarr kann Ihre Filmbibliothek jetzt auf geteilten StartOS-Volumes ablegen. Jedes Volume, auf das Sie Radarr Zugriff geben, wird unter /mnt/volumes mit seinem Namen eingebunden, demselben Pfad, den qBittorrent verwendet, sodass fertige Downloads auf diesem Volume ohne Kopieren importiert werden. Wenn Sie ein Volume in StartOS umbenennen, folgen ihm die Stammordner und Filme von Radarr. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Radarr może teraz przechowywać bibliotekę filmów na woluminach współdzielonych StartOS. Każdy wolumin, do którego przyznasz Radarr dostęp, jest montowany w /mnt/volumes pod swoją nazwą, tą samą ścieżką, której używa qBittorrent, więc ukończone pobrania na tym woluminie są importowane bez kopiowania. Jeśli zmienisz nazwę woluminu w StartOS, foldery główne i filmy w Radarr podążą za nią. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Radarr peut désormais conserver votre bibliothèque de films sur des volumes partagés StartOS. Chaque volume auquel vous donnez accès à Radarr est monté sous /mnt/volumes avec son nom, le même chemin que celui utilisé par qBittorrent, de sorte que les téléchargements terminés sur ce volume sont importés sans copie. Si vous renommez un volume dans StartOS, les dossiers racine et les films de Radarr le suivent. Nécessite StartOS 0.4.3 ou ultérieur.',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
