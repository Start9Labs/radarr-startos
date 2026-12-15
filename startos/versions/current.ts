import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.0.3.10918:5',
  releaseNotes: {
    en_US:
      'Container maintenance update to LinuxServer build ls331 with refreshed system packages; Radarr remains at 7.0.3.10918. [Full changes](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls330...7.0.3.10918-ls331).',
    es_ES:
      'Actualización de mantenimiento del contenedor a la compilación ls331 de LinuxServer con paquetes del sistema actualizados; Radarr sigue en 7.0.3.10918. [Todos los cambios](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls330...7.0.3.10918-ls331).',
    de_DE:
      'Wartungsupdate des Containers auf LinuxServer-Build ls331 mit aktualisierten Systempaketen; Radarr bleibt bei 7.0.3.10918. [Alle Änderungen](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls330...7.0.3.10918-ls331).',
    pl_PL:
      'Aktualizacja konserwacyjna kontenera do kompilacji LinuxServer ls331 z odświeżonymi pakietami systemowymi; Radarr pozostaje w wersji 7.0.3.10918. [Wszystkie zmiany](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls330...7.0.3.10918-ls331).',
    fr_FR:
      'Mise à jour de maintenance du conteneur vers la compilation LinuxServer ls331 avec des paquets système actualisés ; Radarr reste en version 7.0.3.10918. [Tous les changements](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls330...7.0.3.10918-ls331).',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
