> W11-C : référence historique 128 px, sources privées figées dans `docs/history/visual-reference-v1/`. Ne pas composer ces repères/profondeurs avec les sprites actifs 256 px. Recalibration requise avant la migration MORPHOS.

> W11-A : package désormais situé dans `Coupling/anatomy/`. Depuis la racine du Workspace : `npm --prefix Coupling/anatomy test`. Les exemples de chemins des lots historiques ci-dessous sont archivés ; les imports du code ont été migrés. Voir le README racine et Coupling/README.md.

# ARKHÉ W6 — RIG-001 / Historical Anatomy 0.1.0

Adaptateur externe de présentation pour HUM-001. Le profil CORPUS V1 contient exactement les 16 noms et translations de repos du générateur ARKHÉ `tools/create-human.py`. Le fichier `HUM-001.glb` n'est pas distribué dans W5 (D018/D019) ; les matrices sont reconstruites depuis le générateur, pas extraites d'un GLB. Les atlas existants ne sont ni modifiés ni régénérés. Les autres espèces et le Gardien sont hors périmètre. Aucun changement de simulation, stock ou moteur.

## Contrat

Y vertical, +Z devant, mètres, matrices 4×4 row-major. `historicalProfile()` retourne un profil CORPUS valide sans maillage corporel. Ses clips sont des marqueurs de noms, pas des animations autonomes ; utiliser `HistoricalAnatomy.frame(action,frame,equipment)` ou `frameInput` pour les rotations réelles et la translation du bassin. Les 80 poses discrètes dérivent de `poseFor` avec les mêmes temps, id=0, flags de mouvement et cooldown que `bake-human-sprites.py`. Pour la démarche `gait`, reproduire l'IK originale (cibles, pôles, longueurs, orientation -Y), puis convertir les repères globaux en rotations relatives. Vérifier les translations locales constantes. Aucun interpolant supplémentaire entre les images : le sprite et la pose partagent le même indice d'image. Les limites ball π sont des limites mathématiques et non des limites anatomiques biomécaniques.

`select({agent,moving,heading,azimuth,elevation,time})` appelle les fonctions de sélection historiques `spriteAction` et `atlasFrame`, puis la règle de cooldown d'attaque du renderer. Le temps est fourni par l'hôte ; pas d'horloge autonome. Le fallback logique vers idle est celui d'ARKHÉ. Aucun fallback de texture n'est simulé : l'hôte doit fournir l'image effectivement affichée. Les frames sont en repère local du personnage, non en coordonnées monde. `projectAtlas(p,direction,elevationIndex)` applique exactement le repère du bake, non celui de la caméra perspective. Pour le jeu actif, taille et orientation de billboard restent à adapter ; ne pas poser un objet en monde à partir des pixels.

| Socket | Joint historique | Offset local (m) |
|---|---|---|
| head | head | (0,.046,0) |
| neck | head | (0,-.10,0) |
| chest / back | chest | (0,-.06,±.15) |
| pelvis | pelvis | (0,0,0) |
| shoulder.L/R | upperArmL/R | (0,0,0) |
| forearm.L/R | forearmL/R | (0,-.1275,0) |
| hand.L/R | handL/R | (0,-.065,.004) |
| thigh.L/R | thighL/R | (0,-.1975,0) |
| shin.L/R | shinL/R | (0,-.20,0) |
| foot.L/R | footL/R | (0,-.019,.05) |

Offsets proposés, déduits des dimensions du générateur, non des sockets d'artiste. Orientation locale identité. Chaque équipement dispose de ses propres repères rigides. `HistoricalAnatomy.attach(shape,objectSocket,frame,socketId,offset)` utilise `attachRigid` ; `frame(...,equipment)` utilise la composition CORPUS et son diagnostic de prise secondaire. Transfert et détachement sont des descriptions de présentation, pas des mutations d'inventaire. Aucun nouveau contrôle de possession : l'hôte doit filtrer les équipements via l'inventaire vivant HYDROS avant composition. La sonde de démonstration a une provenance lab-fiction et un statut candidat. Aucune collision avec le corps ne peut être vérifiée puisque le profil n'a pas de maillage corporel. Les accessoires déjà peints dans les atlas (bois porté) restent présents et ne sont pas traités comme des artefacts nouveaux.

## Validation

`npm test` : 12 tests, 80 images × 16 articulations (1 280 matrices), 1 360 repères, 1 360 placements, 1 920 couples image/vue (30 720 projections d'articulations). Oracle NumPy : fonctions originales de `bake-human-sprites.py` exécutées jusqu'aux matrices de joints, sans skinning. Reconstruction de la table des nœuds depuis `create-human.py`. Écart maximal absolu des coefficients : 8.881784197001252e-16. Les tests vérifient la géométrie du rig reconstruite et l'accord des fonctions, pas l'identité de provenance binaire de chaque sprite. Le baker permet `--keep-existing-base` : les six atlas d'actions historiques de base peuvent provenir d'une exécution antérieure ; aucune preuve de synchronisation exacte pixel par pixel n'est disponible. Les 48 fichiers WebP ont été décodés et leurs dimensions/alpha vérifiés. Huit vues avec diagnostic projeté ont été produites et inspectées. ARKHÉ 50, MORPHOS 90 et Integration W5 11 tests rejoués : tous réussis. Autres suites W5 non rejouées dans ce lot ; leurs fichiers restent inchangés. Le serveur local a été contrôlé par HTTP ; pas de recette interactive navigateur ni mobile.

`npm run benchmark` : 12, 100, 500 compositions séquentielles, avec et sans une sonde. Hors rasterisation, GPU, chargement de texture, réseau et simulation ; ne mesure pas des FPS.

## Utilisation

Depuis Anatomy : `npm test`, `npm run benchmark`, `npm run serve`, ouvrir http://127.0.0.1:8084/. Aucun npm install. Pour régénérer les données de référence hors ligne, Python + NumPy nécessaires : `npm run generate`. Le script lit les sources historiques de confiance du workspace ; ne pas l'utiliser avec du code Python tiers non audité. Pour régénérer la planche : `node tools/preview.js && python3 tools/preview.py` (Pillow nécessaire). Le serveur ne publie que les modules de présentation, le laboratoire et les atlas ; aucun GLB vivant, scripts Python ou résultats privés.

## Prochaine étape

IMAGO historique : reconstruire le maillage et ses poids de skinning hors écran depuis la source originale, reproduire matériaux et éclairage, puis intégrer corps et objets dans un tampon de profondeur commun. Le diagnostic actuel dessine des lignes au-dessus d'un sprite ; ce n'est pas un rendu final équipé. Valider visuellement les points de prise, l'orientation et l'occlusion avant migration dans ARKHÉ. Reproduction exacte du style, rendu complet, cache de sprites et performance mobile restent ouverts.
