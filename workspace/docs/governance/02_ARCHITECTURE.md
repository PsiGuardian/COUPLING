# Architecture cible : quatre moteurs, un orchestrateur
| Domaine | Autorité | Exemples |
|---|---|---|
| ZETA | Agents cognitifs, décisions, apprentissage, relations, culture, démographie | intentions, hypothèses, mémoire, transmission, provenance |
| HYDROS | État physique, stocks, transformations, contraintes et transactions | masse, chaleur, position/collision lorsqu'implémentées, propriété et intégrité matérielle |
| MORPHOS | Représentation géométrique et graphique, anatomies, poses, attaches, cache | formes et sprites des artefacts confirmés |
| ARKHÉ | Règles des ondes fictives, énergie de l'Arche, caméra, interface et conditions de partie | requêtes de possession, sélection, observation |
| Orchestrateur | Ordonnancement, corrélation des événements, sauvegardes coordonnées | session, tick, idempotence, ports, projection |

Chaque moteur définit ses interfaces publiques et reste exécutable seul. Les adaptateurs du couplage sont les seuls à connaître simultanément plusieurs SDK. Les données transportées sont des DTO versionnés, non des références mutables vers les noyaux. Aucune dépendance ARKHÉ dans les trois frameworks. Les animaux et leur autorité décisionnelle doivent être contractualisés avant d'intégrer la possession animale : ZETA actuel ne garantit pas une cognition animale universelle. Les projections historiques ne constituent pas une résolution physique complète.

## Enveloppes proposées (à versionner après audit)
Command `{schema, sessionId, commandId, expectedTick, actorId, type, payload}` ; résultat `{commandId, status, tick, reason, receiptId, events}`. Statuts acceptée/refusée/en attente/transport incertain ; un timeout n'est pas un refus. Événement `{eventId,tick,origin,causes,subjectId,visibility,payload}` ; provenance d'une perception distincte de celle d'un fait physique.

## Cycle logique proposé
1. Collecte et validation des commandes joueur et intentions arrivées ; ordre stable.
2. Évaluation des perceptions disponibles et effets psychiques ; résolution des influences concurrentes selon les règles de l'Arche.
3. ZETA propose des intentions (ou reçoit une commande motrice autorisée par la possession).
4. HYDROS vérifie et commet les opérations autorisées ; aucun résultat présumé en cas d'échec.
5. Livraison des observations et résultats réellement disponibles à ZETA ; mise à jour des traces culturelles.
6. Commit coordonné du tick, événements et empreintes. En cas d'incertitude, suspendre et réconcilier avant de poursuivre.
7. Projection en lecture seule vers MORPHOS puis ARKHÉ, indépendante des FPS.

L'ordre exact doit respecter les SDK existants ; si ZETA reste synchrone, l'adaptateur doit utiliser une interface synchrone locale ou un protocole de phases explicite. Ne jamais bloquer artificiellement une Promise ni remplacer une expérience par une valeur inventée. Une transaction HYDROS ne rend pas à elle seule une transaction inter-moteurs atomique : définir journal d'intention, receipts, reprises et compensation avant la persistance du jeu.
