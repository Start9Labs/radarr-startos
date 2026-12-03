import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.0.3.10918:2',
  releaseNotes: {
    en_US:
      'Radarr can now keep your movie library on StartOS shared volumes. Radarr and qBittorrent use the same mount paths, so imports need no remote path mapping and can use hardlinks when the library and downloads share a volume. Requires StartOS 0.4.3 or later.',
    es_ES:
      'Radarr ahora puede guardar tu biblioteca de películas en volúmenes compartidos de StartOS. Radarr y qBittorrent usan las mismas rutas de montaje, por lo que las importaciones no necesitan asignaciones de rutas remotas y pueden usar enlaces duros si la biblioteca y las descargas están en el mismo volumen. Requiere StartOS 0.4.3 o posterior.',
    de_DE:
      'Radarr kann Ihre Filmbibliothek jetzt auf geteilten StartOS-Volumes ablegen. Radarr und qBittorrent nutzen dieselben Einhängepfade. Importe benötigen daher keine Zuordnung von Remote-Pfaden und können Hardlinks verwenden, wenn Bibliothek und Downloads auf demselben Volume liegen. Erfordert StartOS 0.4.3 oder neuer.',
    pl_PL:
      'Radarr może teraz przechowywać bibliotekę filmów na woluminach współdzielonych StartOS. Radarr i qBittorrent używają tych samych ścieżek montowania, więc import nie wymaga mapowania ścieżek zdalnych i może korzystać z dowiązań twardych, jeśli biblioteka i pobrane pliki są na tym samym woluminie. Wymaga StartOS 0.4.3 lub nowszego.',
    fr_FR:
      'Radarr peut désormais conserver votre bibliothèque de films sur des volumes partagés StartOS. Radarr et qBittorrent utilisent les mêmes chemins de montage : les imports ne nécessitent donc pas de correspondance de chemins distants et peuvent utiliser des liens physiques si la bibliothèque et les téléchargements se trouvent sur le même volume. Nécessite StartOS 0.4.3 ou ultérieur.',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
