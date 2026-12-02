# W14-C — SPECTRUM / ARKHÉ 0.0.23

## Livraison
Versions canoniques : ARKHÉ 0.0.23, ZETA 1.9.1, HYDROS 1.0.3, MORPHOS 1.1.0, COUPLING 0.2.14, Three.js 0.180.0. Profil biologique courant BIOSPHERA 1.8.4, distinct de la version logicielle. Le catalogue original 120 entrées et les 226 obligations V–XV sont conservés. Douze presets partiels exécutables, dont huit nouveaux. Les 108 autres restent indisponibles dans l'éditeur.

## Validation finale — Node 22.16.0
`node tools/test-workspace.mjs` terminé avec code 0.

| Ensemble | Tests distincts réussis |
|---|---:|
| ZETA avec port physique injecté | 250 |
| HYDROS | 276 |
| MORPHOS | 108 |
| ARKHÉ | 93 |
| Coupling | 89 |
| Fabrication | 11 |
| Anatomie | 12 |
| Imago | 18 |
| Emergence | 10 |
| Persistance | 15 |
| SDK | 1 |
| Total | 883 |

91 tests ZETA autonomes réussis en plus (déjà couverts par la recette injectée), soit 974 exécutions. 13 nouveaux tests distincts (8 ZETA, 5 Coupling). Les journaux détaillés figurent dans ce dossier. Une assertion préliminaire appelait un nom de méthode inexistant pour le contrôle des invariants ; elle a été corrigée en `assertInvariants` et les suites finales sont toutes passées.

## Résultats ciblés
- Masquage complet des indices locaux à intensité native -1 : l'individu #2 choisit effectivement l'exploration, ne reçoit aucun token erroné, le masque matériel physique reste inchangé et les invariants passent. L'effet utilisateur reste atténué par la résistance fictive.
- Rappel réduit : les trois tokens préexistants sont inaccessibles temporairement, demeurent stockés et redeviennent accessibles après expiration. Ce test n'établit pas le filtrage des souvenirs épisodiques.
- Bruit borné des priorités : comparaison avec contrôle à même graine ; les scores finis varient exactement selon les offsets, le score reproductif n'est pas directement affecté.
- Choix relationnel : expérience contrôlée à graine 13, trois pairs dans la même cellule (dont le sujet), action de communication identique ; partenaire #1 sans canal social, #3 avec canal social. Aucun lien fabriqué par le canal lui-même.
- Neutralité : exemple natif à +0,50, action à +0,80 et rappel à -0,80 ; résultantes +0,40 et -0,40, retour à l'intensité initiale après expiration. La composition est indépendante de l'ordre des slots pour les valeurs obtenues.
- Les huit presets nouveaux sont émis par le chemin public, coût débité et expiration vérifiée. Le ciblage collectif, l'annulation, la restauration avec pierre/réserve inchangée, le Worker ZETA réel sous Node et les refus atomiques sont vérifiés.
- Les sauvegardes réelles 23, 38 et 45 se restaurent (24 humains à chaque tick, énergie 845, 410 et 1). Aucun export utilisateur n'est inclus dans l'archive.

## Versions, ressources, graphismes
Les cinq serveurs 8480–8484 ont été démarrés avec le lanceur et renvoient le manifeste courant. Huit ressources ciblées (index, main, locales, modules SPECTRUM et RESONANCE, deux GLB humains) répondent HTTP 200. 434 fichiers runtime verrouillés. Comparaison binaire avec HARMONIA : HYDROS (212 fichiers), MORPHOS (233 fichiers), ARKHE/web/assets (79 fichiers), ARKHE/web/vendor (6 fichiers) strictement inchangés. Le manifeste ne remplace pas une signature éditeur indépendante.

## Limites et décisions
Premier noyau SPECTRUM seulement. Ψ02 masque des indices matériels abstraits de la cellule et non des objets du champ visuel ; Ψ14 ne filtre que le rappel des tokens abstraits, ni MATTER expérimental ni LOGOS ne sont masqués. Χ17 modifie les priorités, pas une démarche insolite. Φ01 ne garantit pas la simultanéité. Λ09 est un modèle provisoire de choix parmi les pairs locaux, hors priorités parentales/institutionnelles, et non une théorie de la confiance ; Θ16 atténue les autres schedules sur la même cible, pas la liaison Ω. Les canaux unipolaires ne sont pas alternés. Les coefficients sont des conventions de simulation fictive, pas un modèle psychologique réel. La propagation dynamique, les hallucinations et les nouvelles poses motrices, la mémoire épisodique et les conséquences sociales restent ouvertes, ainsi que les travaux écologiques. Aucun assaut manuel, aucune reproduction imposée, aucune nouvelle population ou réserve énergétique. La recette interactive WebGL/IndexedDB et une mesure FPS n'ont pas été réalisées. Ne pas promouvoir les presets partiels en ondes complètes.
