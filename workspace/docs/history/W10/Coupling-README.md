# W3 — Laboratoire de couplage 0.1.0

Expérience externe au jeu ARKHÉ 0.0.6, utilisant le SDK public de ZETA 1.7.0, sans aucune modification de ZETA. Le Worker détient la simulation ; les représentations ne sont pas des agents simulés. Le jeu ARKHÉ classique reste disponible séparément. Le mode Ψ est une pression adaptative et ne remplace pas les pouvoirs imposés historiques.

## Usage depuis la racine du Workspace
```bash
npm --prefix Coupling test
npm --prefix Coupling run demo
# Préparer les dépendances Three.js historiques si nécessaire
npm --prefix ARKHE install
npm --prefix ARKHE run vendor
PORT=8082 npm --prefix Coupling run serve
```
Ouvrir http://127.0.0.1:8082/. Le port est configurable. Le serveur écoute uniquement en local et ne sert que les répertoires nécessaires. Ne pas le déployer tel quel en production. Le lanceur W2 continue de lancer ARKHÉ et ZETA sur leurs ports habituels. Le laboratoire n'exige pas que le serveur ZETA soit en marche : il utilise un Worker dans le navigateur, et possède sa propre session.

## Fonctions
Sélection, projection spatiale déterministe des cellules, delta des agents, lecture des actions réelles, animation visuelle idle/walk des sprites historiques, caméra, pas manuels et lecture, influence Ψ explicitement déclenchée par le joueur, observation CONFLUENCE, export et rejeu d'une session. Aucun changement d'état depuis le rendu. Le serveur est un serveur de fichiers, non une API de persistance.

## Limites
Le monde de test utilise 24 agents initiaux, 3×3 cellules, une graine 27 et un horizon 2048 ticks. La cadence 700 ms/tick est une convention de lecture, pas une équivalence physique. Les positions dans les cellules sont des proxies sans navigation ni collisions ; elles peuvent se chevaucher ou traverser des obstacles. Pas de combat, d'animaux, de fabrication, de vêtements dynamiques, de démographie jointe au jeu historique ni de couplage MORPHOS. Seules les poses idle/walk sont représentées ; les actions exactes apparaissent en texte. Les autres modules ZETA ne sont pas activés par défaut dans ce laboratoire ; les métriques liées peuvent rester nulles. La sauvegarde est ZETA uniquement. Le rendu WebGL et le Worker interactif ne sont pas certifiés par les tests Node. La recette visuelle sur appareil reste obligatoire.

## 0.1.1 / W4
Le serveur ne publie que `/models/ARK-001.glb` parmi les modèles. Le laboratoire continue d'utiliser les atlas humains d'origine et sa projection indépendante. Aucun changement de l'autorité logique ni du SDK.
