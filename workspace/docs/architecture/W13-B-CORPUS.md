# W13-B CORPUS — candidat partiel

## Architecture
ARKHÉ 0.0.13 ; COUPLING 0.2.4 ; les trois frameworks restent octet pour octet ceux de W13-A. Le port de pas est `Coupling/adapters/hydros/corpus-movement.js`. Le profil nominal `Coupling/anatomy/src/corpus-body.js` partage les dimensions entre admission physique, caméra et proxy graphique. `DominiumSession` coordonne les commandes et les témoins, sans créer de population. Le contrat `Coupling/contracts/corpus-port-v1.md` précise les deux échelles de temps provisoires.

## Projection
Le bake régénère temporairement le rig procédural, produit les cartes de profondeur et vérifie l’égalité exacte des pixels visibles/alpha avec les atlas W11-C. Le modèle intermédiaire n’est pas distribué. Dix-sept sockets sont extraits des transformations finales et normalisés par le minimum vertical de la pose. `Coupling/imago/src/depth-compositor.js` est le raster partagé avec le laboratoire historique, paramétré à la résolution de l’actif. `corpus-frame.js` valide le cadrage, assemble les pièces rigides compilées MORPHOS et effectue la composition avec profondeur. `corpus-textures.js` charge au plus deux travaux simultanés et borne le cache de profondeurs à 32 Mio, le cache de textures composées à 96 images (24 Mio de pixels RGBA8). Pendant une génération, le corps de base peut s’afficher temporairement sans l’objet. La géométrie est tirée du stock HYDROS déclaré, sans modifier la masse ni la propriété. La taille de l’objet est compensée pour l’échelle de l’individu. Les sockets d’équipement sont des repères graphiques, pas une preuve de contact anatomique.

## Génération reproductible hors ligne
Depuis le Workspace, avec Python/numpy/trimesh/Pillow/numba et Node :
```bash
python ARKHE/tools/create-human.py
python ARKHE/tools/bake-human-sprites.py --corpus-depth
rm -f ARKHE/tools/source-models/HUM-001.glb
```
Le mode corpus-depth ne modifie aucun WebP existant ; il échoue si la reconstruction ne concorde pas. Aucun GLB de personnage dans la livraison. L’unique GLB actif est ARK-001.

## Reliquat et décisions
- Les pas sont cardinaux, 60 cm, interpolation visuelle à 1,55 m/s. Pas de navigation libre arbitraire, de contrôle de chaque articulation, ni de solveur de contacts entre deux agents en mouvement. Un tick de franchissement peut déplacer d’autres agents ; les contacts sont revalidés au prochain pas. Les mouvements autonomes de ZETA restent projetés, et le suivi de cellule fine est réinitialisé lors d’un changement autonome. Pas de temps physiologique pour chaque pas avant VITA.
- Les six actions actives sont couvertes par les profondeurs haute résolution. Les autres poses historiques ne sont pas encore raccordées à la composition active. Seule la pierre du stock initial est actuellement portée ; les nouveaux vêtements/objets doivent provenir d’un contrat de fabrication et de matériaux, non d’un catalogue d’images. Les vêtements souples, collisions corporelles et déformations de maille restent ouverts. Les anciens shorts restent les surfaces articulées de W11-C. Le corps est caché en première personne ; le port est visible en filature/épaule.
- La réserve native et MATTER ne sont pas fusionnés. Aucun assaut manuel, aucune naissance créée par possession. VITA (deux parents adultes, gestation, besoins vitaux, faune) et W14–W17 restent à réaliser.
- La validation WebGL/tactile n’est pas acquise ; le registre npm est inaccessible dans cet environnement (EAI_AGAIN, cache Three.js absent). Les tests Node et la recette HTTP sont distincts de la recette interactive. Les aperçus éventuels sont des rendus CPU des ressources réellement composées.
