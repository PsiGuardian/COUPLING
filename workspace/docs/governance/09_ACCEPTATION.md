# Portes de validation et règles de livraison
## Socle (obligatoire avant toute nouvelle onde)
- ARCH-01 : scanner tous imports, chargements dynamiques, routes et packages ; un seul moteur physique, aucun `ZETA/src/hydros` dans la distribution active, aucun moteur embarqué dans un autre.
- ARCH-02 : chaque noyau s'importe, s'installe et se teste indépendamment ; ZETA sans port reste utilisable pour les fonctions non physiques. Les expériences physiques exigent le vrai port en intégration ; doubles réservés aux tests de contrat.
- PHYS-01 : fixtures W10 legacy, mêmes résultats et bilans après découplage, vérifier identité des états aux frontières. Si une différence est légitime, documenter sa cause, version et impact.
- PHYS-02 : échec/timeout/retry/receipt, idempotence, stocks disjoints ou unifiés explicitement, isolation inter-session.
- STRUCT-01 : manifest complet, aucun chemin cassé ni fichier source perdu, inventaire ancien/nouveau, pas d'archives inutiles ou anciens masters, pas de serveur exposant les sources privées.
- AUTO-01 : aucune commande publique/privée du joueur n'initie une vague ou un assaut civilisationnel ; aucun déclencheur temporel forcé. Test UI FR/EN, API et rejeu. Les tests anciens de startWave sont remplacés par des tests de causalité, non supprimés sans équivalent pour les contraintes physiques légitimes.
- RENDER-01 : R6.4 : humains procéduraux 3D proches et sprites distants ; GLB de l’Arche et GLB animaux explicitement autorisés ; aucun GLB humain ou gardien ; atlas et poses humains historiques conservés. Autorisation précise des routes HTTP et provenance des modèles.
- SAVE-01 : reprise et rejeu par version ; pas de migration silencieuse d'un format ambigu.

## Lots ultérieurs
OCULUS-01 suivi d'identité, caméra subjective et mort/perte de cible ; lectures et FPS sans impact sur checkpoint. PSYCHE-01 possession contestée, échec possible, rupture, coûts, commandes invalides refusées. DOM-01 contact, manipulation et attache physiquement validés ; représentation ne crée pas objet. RES-01 coût, portée, durée et composition déterministes ; aucune onde inopérante présentée comme active. ECHO-01 témoin absent ne reçoit pas le fait, illusion distincte, mémoire après expiration. CIV-01 provenance autonome, aucune attaque obligatoire, désaccord et protection valides. PERSIST-01 restauration multi-moteur et idempotence ; profils mobile/desktop, performance mesurée avec matériel et scénario indiqués.

## Processus à chaque lot
1. Vérifier les fichiers actuels et versions, lire AGENTS et contrats ; établir le périmètre et les tests de base.
2. Produire des modifications minimales et cohérentes ; ne pas modifier un moteur en dehors de son autorité sans versionner et documenter.
3. Exécuter suites isolées et croisées, migrations, tests négatifs ; noter environnement, nombre de tests, échecs et non exécutés. Ne pas recycler les résultats W10 comme résultats du nouveau code.
4. Recette réelle WebGL/souris/tactile, portrait/paysage et performance si concernée ; bloquer promotion si non vérifiable, livrer comme candidat explicite.
5. Actualiser registre, CHANGELOG, versions et manifestes, livrer archive complète lorsqu'il y a suppression/déplacement. Conserver sauvegarde et procédure de retour arrière. Pas de patch script obligatoire ; scripts fonctionnels build/tests/lancement autorisés.

La progression d'un lot est distincte du nombre de tests réussis : un laboratoire validé ne signifie pas que le jeu est migré. Un test d'intégration ne garantit pas une émergence spontanée.
