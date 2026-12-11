import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.0.3.10918:4',
  releaseNotes: {
    en_US:
      'Container maintenance update to LinuxServer build ls330 with refreshed system packages; Radarr remains at 7.0.3.10918. [Full changes](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls328...7.0.3.10918-ls330).',
    es_ES:
      'Actualización de mantenimiento del contenedor a la compilación ls330 de LinuxServer con paquetes del sistema actualizados; Radarr sigue en 7.0.3.10918. [Todos los cambios](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls328...7.0.3.10918-ls330).',
    de_DE:
      'Wartungsupdate des Containers auf LinuxServer-Build ls330 mit aktualisierten Systempaketen; Radarr bleibt bei 7.0.3.10918. [Alle Änderungen](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls328...7.0.3.10918-ls330).',
    pl_PL:
      'Aktualizacja konserwacyjna kontenera do kompilacji LinuxServer ls330 z odświeżonymi pakietami systemowymi; Radarr pozostaje w wersji 7.0.3.10918. [Wszystkie zmiany](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls328...7.0.3.10918-ls330).',
    fr_FR:
      'Mise à jour de maintenance du conteneur vers la compilation LinuxServer ls330 avec des paquets système actualisés ; Radarr reste en version 7.0.3.10918. [Tous les changements](https://github.com/linuxserver/docker-radarr/compare/7.0.3.10918-ls328...7.0.3.10918-ls330).',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
