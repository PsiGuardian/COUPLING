# CONFLUENTIA v2 — transport fictif balayé et réceptions groupées

Ce contrat supersède `confluentia-v1.md` pour les nouveaux mondes. La commande joueur RESONANCE v3 garde sa grammaire ; le DTO du front porte `transportVersion: 2`. Les ciblages directs v1/v2 conservent leurs lois. Aucun phénomène mental réel ni énergie physique (joules) n'est revendiqué.

## Autorités
- HYDROS : `sweptRadialContact` et `segmentBoxLength`, fonctions géométriques autonomes ; empreintes statiques fournies par `worldObstacles`.
- COUPLING : politique de transport fictive, quota, coût, état et journal des fronts ; aucun solveur géométrique dupliqué. ARKHÉ ne fait que commander et projeter.
- ZETA : banque HARMONIA native, décisions autonomes, validation atomique d'un lot de réceptions. `capabilities().limits.maxScheduleBatch = 768`. API v1 inchangée, limite élargie ; banque de 16 influences par humain, registre de 10 000 événements inchangés.
- MORPHOS : inchangé.

## Géométrie
Origine fixe à l'émission, propagation radiale/sectorielle, vitesse 1–10 m/tick, portée 1–40 m. À chaque tick natif, les positions de début et de fin sont lues ; HYDROS cherche le premier contact valide avec le front en mouvement sur la trajectoire linéaire entre ces positions. Si la portée est atteinte avant la fin du tick, limiter la recherche à cette fraction du tick. Angle évalué au point de contact. Un individu qui n'était pas présent au début du tick n'a pas de trajet reconstruit : contact possible uniquement à sa position finale sur le front s'il existe encore à cet instant. Les individus absents en fin de tick ne reçoivent pas. Le mode historique de l'utilitaire `frontCandidates` sans vue précédente reste un échantillonnage, jamais utilisé par la boucle native v2.

Le calcul est analytique sous interpolation linéaire, en virgule flottante ; il ne reconstitue pas le chemin A* détaillé ni ne certifie une collision physique réelle. Il ne modifie pas les positions. Les événements HARMONIA sont appliqués à la frontière native de tick, et non à un sous-tick cognitif.

## Transmission fictive
Atténuation géométrique `max(0, 1-d/(2R))` multipliée par `exp(-sum(mu_i L_i))`, où `L_i` est la longueur traversée dans l'empreinte plane statique native. Coefficients provisoires de gameplay : Arche 1/m, roche 0.7/m, arbre 0.2/m ; identités inconnues transparentes. Les chevauchements additionnent leurs profondeurs. Pas de calibration physique, pas de diffraction ni de réflexion, pas d'occlusion verticale, pas de nouvelle réserve d'énergie. Le journal de réception contient `fraction`, `distance`, `attenuation`, `transmission`, `media` (identifiants et longueurs), `status`, `eventIds`. Aucun effet si toutes les intensités signées arrondies au centième deviennent nulles.

## Ordonnancement et énergie
Budget PSYCHÉ unique, formule v1 inchangée : `ceil(R/v)+quota*(2+duration*sum(ceil(amplitude/20)))`. Débit intégral à l'émission, même pendant le délai ; aucune restitution. Huit fronts actifs maximum, quota 1–24, quatre composantes maximum. Une seule réception par individu et front, durée locale 1–16 ticks. Le lot rassemble les contacts de tous les fronts au même tick, triés par fraction croissante, puis ordre d'émission, distance et identifiant. Les admissions réservent progressivement les slots natifs ; une cible liée ou saturée est refusée, et un front épuisé refuse les contacts suivants. Tous les événements admis (au plus 8×24×4 = 768) sont envoyés en une transaction ZETA ; l'état des fronts est publié après validation de ce lot. Les réceptions opposées se composent dans HARMONIA. Pas de création gratuite d'onde.

Atomicité limitée à la transaction de réceptions : le tick natif et la régénération PSYCHÉ précèdent le lot. Un échec imprévu invalide la session ; revenir à une sauvegarde validée. Pas de transaction durable globale multi-moteur.

## Reprise et limites
La sauvegarde reste vérifiée par rejeu complet. Les fronts v1 antérieurs, qui n'ont pas `transportVersion: 2`, ne doivent pas être convertis en inventant des contacts : le rejeu sous v2 peut les refuser (et le DTO différent est détecté). Nouvelle partie recommandée ; garder l'archive précédente pour restaurer ces sauvegardes. Les versions historiques sans fronts ne sont pas promises universellement migrables.

19 presets partiels, 101 indisponibles ; 226 exigences et 15 combinaisons inter-familles toujours ouvertes selon leur registre. Aucune propagation animale, réflexion, diffraction, onde secondaire ou transmission sociale. Le rendu reste une projection du front radial, ne visualise pas encore les ombres d'atténuation. Aucun assaut manuel.
