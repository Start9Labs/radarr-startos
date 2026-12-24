import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '7.1.2.11103:0',
  releaseNotes: {
    en_US: `Updated Radarr to 7.1.2.

- New: H.266 (VVC) video is recognized in release titles and media info
- New: Encore and Redux editions are recognized
- Fix: rescans no longer fail when Delete Empty Folders removes a movie's folder
- Fix: movies no longer disappear from Discover after being added to the library
- Fix: Kodi library updates find movies scraped with TMDb

[Full release notes](https://github.com/Radarr/Radarr/releases/tag/v7.1.2.11103)`,
    es_ES: `Radarr actualizado a 7.1.2.

- Nuevo: se reconoce el vídeo H.266 (VVC) en los títulos de los lanzamientos y en la información multimedia
- Nuevo: se reconocen las ediciones Encore y Redux
- Corrección: los reescaneos ya no fallan cuando la opción de eliminar carpetas vacías borra la carpeta de una película
- Corrección: las películas ya no desaparecen de Descubrir tras añadirlas a la biblioteca
- Corrección: las actualizaciones de la biblioteca de Kodi encuentran las películas identificadas con TMDb

[Notas de la versión completas](https://github.com/Radarr/Radarr/releases/tag/v7.1.2.11103)`,
    de_DE: `Radarr auf 7.1.2 aktualisiert.

- Neu: H.266-Video (VVC) wird in Release-Titeln und Medieninformationen erkannt
- Neu: Encore- und Redux-Editionen werden erkannt
- Behoben: Erneute Scans schlagen nicht mehr fehl, wenn die Option zum Löschen leerer Ordner den Ordner eines Films entfernt
- Behoben: Filme verschwinden nach dem Hinzufügen zur Bibliothek nicht mehr aus „Entdecken“
- Behoben: Aktualisierungen der Kodi-Bibliothek finden mit TMDb erfasste Filme

[Vollständige Versionshinweise](https://github.com/Radarr/Radarr/releases/tag/v7.1.2.11103)`,
    pl_PL: `Zaktualizowano Radarr do wersji 7.1.2.

- Nowość: wideo H.266 (VVC) jest rozpoznawane w tytułach wydań i informacjach o multimediach
- Nowość: rozpoznawane są edycje Encore i Redux
- Poprawka: ponowne skanowanie nie kończy się już błędem, gdy opcja usuwania pustych folderów usunie folder filmu
- Poprawka: filmy nie znikają już z sekcji Odkrywaj po dodaniu do biblioteki
- Poprawka: aktualizacje biblioteki Kodi znajdują filmy zidentyfikowane za pomocą TMDb

[Pełne informacje o wydaniu](https://github.com/Radarr/Radarr/releases/tag/v7.1.2.11103)`,
    fr_FR: `Radarr mis à jour vers la version 7.1.2.

- Nouveau : la vidéo H.266 (VVC) est reconnue dans les titres des releases et les informations multimédias
- Nouveau : les éditions Encore et Redux sont reconnues
- Correction : les nouvelles analyses n'échouent plus lorsque l'option de suppression des dossiers vides supprime le dossier d'un film
- Correction : les films ne disparaissent plus de Découvrir après leur ajout à la bibliothèque
- Correction : les mises à jour de la bibliothèque Kodi trouvent les films identifiés avec TMDb

[Notes de version complètes](https://github.com/Radarr/Radarr/releases/tag/v7.1.2.11103)`,
  },
  migrations: { up: async () => {}, down: IMPOSSIBLE },
})
