# ARKHÉ — L’Origine 0.0.7 / SPRITES

Jeu autonome de défense et de simulation, monde 3D, personnages exclusivement en sprites. Lire AGENTS.md et `docs/instructions/33_SPRITES_EXCLUSIFS_NETTOYAGE.md`.

## Démarrage
Depuis ARKHE :
```sh
npm install
npm run vendor
npm test
php -S 127.0.0.1:8080 -t web
```
Ouvrir http://127.0.0.1:8080/ et http://127.0.0.1:8080/artlab/ (visualiseur des atlas). Three.js 0.180.0 est installé localement ; GLTFLoader est conservé exclusivement pour ARK-001. Aucune dépendance MakeHuman/Blender/Python pour jouer.

## Commandes
Glisser pour orbiter, Maj+glisser ou bouton droit pour déplacer la caméra, molette/pincement pour zoomer. Sélection individuelle par clic/toucher ou liste ; Observer rapproche. Trois pouvoirs et libération ; Pause, assaut et réinitialisation conservés. Le modèle logique n'a pas changé.

## Régénération facultative
Les atlas sont fournis, ne pas exécuter les scripts pour démarrer. Les outils hors ligne nécessitent Python, numpy, trimesh, scipy, Pillow, numba et Node. Depuis ARKHE :
```sh
python tools/create-human.py
python tools/create-mammoth.py
python tools/bake-human-sprites.py
python tools/bake-mammoth-sprites.py
python tools/bake-small-sprites.py
```
Les deux premiers produisent les GLB intermédiaires dans `tools/source-models/`, jamais dans web. `--keep-existing-base` conserve les 18 atlas de base lors d'une régénération humaine. MORPHOS pourra fournir des sprites dynamiques ultérieurement.

## Limites
50 tests Node passent ; voir `docs/RECETTE_0.0.7.md`. WebGL et recette interactive non vérifiés dans l'environnement de fabrication ; échantillonnage, transitions et contacts sont à confirmer. Les sprites d'activité utilisent des poses partagées quand les anciennes animations étaient identiques (pêche/cueillette, récolte/construction). Les variantes individuelles sont actuellement limitées à la taille, les anciennes teintes GLB individuelles ne sont pas reproduites. La simulation et le laboratoire ZETA restent distincts. Pas de nouvelle intégration MORPHOS exécutable.
