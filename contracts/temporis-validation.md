# TEMPORIS 0.4.0 — validation de livraison

Commit de promotion : 049c0cc87729b7857d8b76542e264b38ac0d3f69.
[CI post-promotion](https://github.com/PsiGuardian/COUPLING/actions/runs/46836890071) : 1266 exécutions réussies dans le job integration (avec recouvrements des suites ZETA), 3/3 dans provider-recipe, aucun échec ; 493 fichiers runtime vérifiés.

Planificateur entier multifréquence, phases, sous-pas, ordre explicite, budget et accélération rationnelle. Rejet des observations futures, périmées et désalignées ; vérification des horloges natives avant et après le pas. La recette associe ZetaGameBridge et HydrosThermos, périodes 4:1 et quantum 125 ms pour ce test, avec reprise coordonnée des checkpoints et divergence refusée. Le calendrier n'est pas une transaction distribuée : un échec peut avoir laissé des fournisseurs avancés, l'instance est alors invalidée. Les tolérances, périodes et conversions de l'horloge réelle sont explicites ; aucun changement de loi physique ni de profil de simulation. Le parcours opt-in n'est pas activé dans ARKHÉ. AETAS inchangé. Prochaine cible indépendante : TRANSACTIO 0.5.0.
