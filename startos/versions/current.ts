import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.0.3.10918:6',
  releaseNotes: {
    en_US:
      'Updated the instructions: NZBGet can download to a shared volume that Radarr imports from.',
    es_ES:
      'Instrucciones actualizadas: NZBGet puede descargar en un volumen compartido desde el que importa Radarr.',
    de_DE:
      'Anleitung aktualisiert: NZBGet kann auf ein freigegebenes Volume herunterladen, aus dem Radarr importiert.',
    pl_PL:
      'Zaktualizowano instrukcje: NZBGet może pobierać na wolumin współdzielony, z którego importuje Radarr.',
    fr_FR:
      'Instructions mises à jour : NZBGet peut télécharger vers un volume partagé depuis lequel Radarr importe.',
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
