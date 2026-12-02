# Publication GitHub — RESILIENTIA

Les cinq dépôts publics existent avec les fichiers LICENSE et DIRECTION.md. MIT couvre les apports originaux, pas les droits de tiers. L'archive locale conserve tous les actifs historiques et les journaux. **Vérifier la provenance et le droit de redistribution de chaque actif avant le push public**, en particulier les ressources historiques/GLB et les images de recette. Les notices tierces (dont Three.js) sont conservées. Aucun audit juridique complet n'a été réalisé. Ne pas publier de secrets ni de référence privée. Le script ne pousse jamais automatiquement.

## Importer sans écraser les historiques distants

Depuis le workspace livré (Node 22.13+, Python 3, Git) :

```bash
sha256sum -c SHA256SUMS
node tools/versions.mjs --check
python3 tools/prepare-github.py ../ARKHE-Git
```

Configurer son identité Git au préalable. Le script clone les cinq dépôts, vérifie que seuls LICENSE et DIRECTION.md sont présents, conserve ces fichiers distants et ajoute les sources dans cinq commits locaux. Il conserve `Coupling` comme nom de dossier malgré le nom du dépôt `COUPLING`, car les imports JS sont sensibles à la casse. Les workflows de tests natifs et les tests d'intégration épinglés sont préparés. Le script n'accepte pas un répertoire non vide et ne force aucun push. Si un autre contributeur a déjà ajouté des sources, réconcilier manuellement les changements.

Vérifier les cinq commits et leurs ressources (`git show --stat`, `git ls-files`, `git show`, audit des actifs et des secrets). **Après vérification**, publier COUPLING en dernier, car son manifeste référence les quatre autres commits :

```bash
cd ../ARKHE-Git
for repo in ZETA HYDROS MORPHOS ARKHE Coupling; do
  git -C "$repo" push origin main || break
done
```

Aucun historique n'est réécrit. Un refus de push doit être résolu manuellement ; ne pas utiliser `--force`.

## Reconstituer une version intégrée publiée

```bash
mkdir ARKHE-dev && cd ARKHE-dev
git clone https://github.com/PsiGuardian/COUPLING.git Coupling
python3 Coupling/workspace/assemble.py
node tools/versions.mjs --check
node tools/test-workspace.mjs
./lancer.sh --port 8080 --profile all
```

Le commit COUPLING contient le manifeste des quatre SHA consommateurs, le référentiel global, les laboratoires et la machinerie de lancement. Ce choix transitoire maintient les imports relatifs existants et évite un sixième dépôt. Les tests natifs sont exécutables depuis ZETA/HYDROS/MORPHOS ; les tests ARKHÉ/COUPLING et certains tests ZETA exigent les dossiers frères. L'autonomie de distribution par paquets indépendants reste à développer. Les workflows GitHub Actions sont préparés mais non exécutés sur GitHub avant publication des sources.

## Travail collaboratif

Protéger main dans Settings > Rulesets : pull request, revue et checks requis (après premiers runs), pas de force push. Les développeurs travaillent chacun dans leur dépôt ; les changements incompatibles sont publiés par version et PR coordonnées. Le référentiel R6/VITA AETERNA reste dans `Coupling/workspace/docs/governance/`. Le manifeste de compatibilité est mis à jour dans une PR d'intégration, jamais en modifiant à la volée les révisions d'une livraison stable.
