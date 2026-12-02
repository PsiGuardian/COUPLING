# W14-C.2 — PHANTASIA — validation

Versions : ARKHÉ 0.0.26, ZETA 1.9.4, HYDROS 1.0.5, MORPHOS 1.1.3, COUPLING 0.2.17, Three.js 0.180.0. Le profil de simulation reste NATURA v2 (1.9.3), distinct de la version de livraison du moteur. Node.js 22.16.0.

## Résultats exécutés

`node tools/test-workspace.mjs` : code de retour 0, 912 tests distincts (261 ZETA couplés, 284 HYDROS, 110 MORPHOS, 94 ARKHÉ, 163 COUPLING et sous-modules), 1 006 exécutions en comptant la recette ZETA autonome également présente dans la suite couplée. Journaux inclus. La recette NATURA précédente contient 902 tests distincts dans son rapport, malgré le nombre 903 annoncé précédemment. Le présent total est recompté depuis les sorties TAP.

Tests en isolation hors du Workspace : ZETA 94/94, MORPHOS 110/110. HYDROS n'a pas changé (221 fichiers strictement identiques à NATURA ; sa suite de 284 tests réussit dans la recette générale). Les 79 fichiers d'assets et 6 fichiers vendor d'ARKHÉ sont strictement identiques à NATURA. Le verrou de livraison vérifie 448 fichiers runtime. Les tests de release couvrent les cinq services ; contrôle HTTP 200 complémentaire pour le module ZETA, le descripteur MORPHOS, le contrôleur audio, l'index et le module RESONANCE (port 9780).

## Contrôles PHANTASIA

- Ψ01 et Ψ03 : stimuli localisés par sujet, ancrage déterministe, expiration, aucun ajout aux sites physiques ni à l'inventaire ; émission, coût, annulation et restauration via SDK/DOMINIUM.
- Ψ13 : rappel de la dernière action effectivement enregistrée, aucun souvenir créé lorsque la mémoire est vide ; le stockage des actions reste distinct de la perception.
- Les signaux alternés et intensités négatives sont refusés pour ces trois canaux unipolaires. Délai, pulsation et atténuation par Θ16 testés ; les canaux spatiaux exigent NATURA.
- Une intention exploratoire admissible peut être redirigée vers un stimulus : le test contrôlé retrouve exactement la position issue de HYDROS, sans objectif de ressource ni reçu de prélèvement. Les restrictions physiologiques et motrices demeurent actives.
- Le descripteur visuel MORPHOS est une fonction pure sans masse ni collision. Le contrôleur audio ARKHÉ est testé avec un contexte simulé : activation explicite, un son bref par sujet/tick, arrêt en absence de perception. Le son reste désactivé par défaut.
- Les 120 identifiants originaux et 226 exigences restent dans le registre. Quinze presets sont partiellement exécutables, 105 restent indisponibles dans l'éditeur. La possession historique reste distincte. Aucun statut « validé en jeu » ajouté.

## Décisions et limites

Mirage générique sous forme de sphère translucide, position initiale déterministe à 3–6 mètres (repli possible dans la carte), pas de choix d'objet, ni champ visuel, ni occultation physique, ni perception animale. Le son est une sonification synthétique courte avec panoramique stéréo indicatif, pas une simulation acoustique. La réminiscence mobilise au plus un épisode parmi les huit actions mémorisées, pas une mémoire autobiographique complète. Aucun effet durable sur les croyances ni transmission de souvenirs n'est revendiqué. La priorité donnée aux besoins vitaux et le seuil de disponibilité pour l'investigation sont des conventions provisoires de simulation. Une phase silencieuse peut réinitialiser l'ancrage lors de la reprise.

Le lancement Chromium a été effectué sur un premier port déjà occupé (8080), puis sur le serveur PHANTASIA vérifié au port 9780. La navigation locale est refusée par Chromium avec ERR_BLOCKED_BY_ADMINISTRATOR. Aucun rendu WebGL, son Web Audio natif, FPS ou IndexedDB validé dans ce tour. Les tests de restauration et rejeu PHANTASIA sont exécutés ; pas de garantie générale de compatibilité de toutes les anciennes sauvegardes. La calibration écologique et les autres limites de NATURA restent ouvertes. KINESIS demeure le prochain lot prévu.
