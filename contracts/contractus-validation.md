# CONTRACTUS — candidat 0.3.0, rapport de validation

Code et recette validés : f60c376a0348ebc76c61d92f76f64ea05d25e661.
CI : https://github.com/PsiGuardian/COUPLING/actions/runs/46834191825.
Job integration : 1246 exécutions réussies, 0 échec (inclut les recouvrements de suites ZETA). Job provider-recipe : 1 exécution supplémentaire réussie. Manifeste : 490 fichiers runtime vérifiés.
ZETA épinglé à 97f435cabb141df872a01aec5a8d5791b83740a1 ; autres pins inchangés.

## Périmètre
I : négociation exacte de capacités, unités et repères.
II : registre des fournisseurs et refus explicites.
III : références persistantes résolues par les autorités natives via les ports ; refus des générations périmées.
IV : intentions, paramètres JSON bornés, corrélation des résultats, refus/état incertain et déduplication locale.
V : recette native de lecture avec ZetaGameBridge, HYDROS observeLandmarks et MORPHOS anatomicalCirculation au commit épinglé, paramètres contrôlés ; pas de commande de fabrication mutante.
VI : intégration épinglée et recette ciblée réussies. Promotion officielle non effectuée.

## Historique et limites
La CI initiale détectait le manifeste SHA-256 obsolète ; corrigé dans 61eb2054dbed2275845e8465131faef327698400, sans neutraliser le vérificateur. Le premier test natif utilisait TEXTURA non disponible au SHA épinglé MORPHOS ; correction vers ANATOMIA dans f60c376a0348ebc76c61d92f76f64ea05d25e661. La résolution des références est ponctuelle ; le fournisseur garantit l'autorisation, la faisabilité, la cohérence et les opérations atomiques. IntentLedger est local au processus, pas de persistance distribuée ni d'exactement-une-fois physique. Les données de résultat ne deviennent pas automatiquement des perceptions autorisées. AETAS et les autres moteurs n'ont pas été modifiés.
Le package reste 0.2.30 : le jeu ARKHÉ 0.0.48 et le générateur du workspace vérifient les versions exactes. La promotion 0.3.0/1.19.0 exige une coordination de compatibilité, pas une modification silencieuse du consommateur. Les numéros de version natifs demeurent indépendants.

## Addendum — promotion 0.3.0

Le blocage de métadonnées décrit plus haut est levé dans la composition épinglée. Version 0.3.0 publiée au commit 58e0daf27678e7c6c33126b6a7c65872c5ee5e22 ; [CI post-promotion](https://github.com/PsiGuardian/COUPLING/actions/runs/46834820439) : 1246 exécutions réussies dans le job integration, une recette ciblée supplémentaire réussie dans provider-recipe, zéro échec et 490 fichiers runtime vérifiés. ZETA 1.19.0 (682978e), ARKHE 0.0.48 (4c79358), autres pins inchangés. Voir COMPATIBILITY.md. Les limites fonctionnelles restent applicables : le registre est local au processus, l'admission et l'autorité matérielle restent aux fournisseurs, aucune fabrication ni décision cognitive nouvelle n'est activée en jeu.
