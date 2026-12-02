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
