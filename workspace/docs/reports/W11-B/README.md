# W11-B — recette du candidat OCULUS

Node 22.16.0. Commande réelle `node tools/test-workspace.mjs`, code retour 0. `workspace-tests.log` est le journal final ; `workspace-initial.log` est un contrôle intermédiaire sans les nouveaux tests. Aucun résultat visuel inventé.

| Suite | Tests réussis |
|---|---:|
| ARKHÉ | 61 |
| ZETA avec port | 207 |
| HYDROS | 268 |
| MORPHOS | 102 |
| COUPLING central | 21 |
| Fabrication | 11 |
| Anatomie | 12 |
| IMAGO | 14 |
| Émergence | 10 |
| Persistance | 15 |
| SDK | 1 |
| Total | 722 |

50 tests de ZETA également réexécutés sans port physique, inclus dans les 207 (pas de double comptage). 14 nouveaux tests : 10 ARKHÉ et 4 COUPLING. La comparaison de deux sessions sur 64 ticks vérifie les projections, les états finaux et la démographie. Le Worker réel a été exécuté dans un worker_thread Node avec adaptateur de messages navigateur, ce n'est pas un test Chromium. HTTP : 143 ressources, graphe d'import, sprites et refus des anciens chemins ; Three.js absent, pas de validation de ses fichiers. Les tests de la simulation historique sont maintenus, mais ils ne démontrent pas la présence des anciens comportements dans le jeu actif.

`npm.log` : EAI_AGAIN registre npm ; `browser.log` : Chromium ERR_BLOCKED_BY_ADMINISTRATOR. `ARKHE/tests/browser.py` contient la recette interactive actualisée (portrait, paysage, FR/EN, sélections, archives, yeux, épaule, libre) à lancer une fois Three.js installé. Aucun résultat de performance mobile ou de souris/tactile réel. Le jeu est candidat, la porte de recette interactive R6 demeure ouverte.

Le port HYDROS reste externe, aucune modification aux trois frameworks ZETA, HYDROS, MORPHOS. Seul GLB : ARK-001.glb. Les anciennes commandes de pouvoir et la faune ne sont pas raccordées et ne sont pas exécutées en parallèle. Le mode yeux est une projection optique estimée, non un modèle sensoriel.

Comparaison avec W11-A (SHA-256 de chaque fichier) :
- ZETA : 257 fichiers inchangés.
- HYDROS : 204 fichiers inchangés.
- MORPHOS : 228 fichiers inchangés.
