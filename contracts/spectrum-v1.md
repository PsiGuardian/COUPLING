# SPECTRUM v1 — extension native du port HARMONIA v1

SDK `capabilities`: `spectrumPort: 1`, `scheduleChannels`: six actions HARMONIA et cinq canaux subjectifs. `emitInfluenceBatch` conserve son enveloppe `action-schedule`, son champ historique `action` désigne ici un canal (pas nécessairement une action), et ses limites : 16 événements simultanés par individu, 96 par batch, durée 1–16, délai 0–16. La grammaire RESONANCE v2 est étendue ; la v1 conserve exclusivement ses quatre presets historiques. La validation est native avant mutation ; aucune nouvelle autorité, population, énergie ou loi physique.

| Canal | Intervalle | Effet partiel |
|---|---|---|
| `material-visibility` | [-1,0) | Filtre les indices matériels abstraits du lieu réellement présent ; aucun changement des matériaux physiques, du stock ou du rendu. |
| `memory-access` | [-1,0) | Filtre les tokens de connaissances accessibles au rappel (candidat abstrait, compétence alimentaire). Ni suppression ni fabrication de connaissance. |
| `priority-noise` | [-1,1] non nul | Décalages bornés des six scores décisionnels ; reproduction exclue. |
| `social-openness` | [-1,1] non nul | Pondère le choix d'un pair local réellement présent, liens inchangés avant action ; priorités parentales/institutionnelles préservées. |
| `neutrality` | (0,1] | Atténue les autres canaux programmés, sans annulation du registre. |

Le signe et le pas de 0,01 sont contrôlés au port natif. `material-visibility`, `memory-access`, `neutrality` acceptent continu/pulsé uniquement ; autres canaux continus/pulsés/alternés. Les valeurs sont atténuées par la résistance lors de la planification. Sommes par canal en centièmes, borne [-100,100] puis multiplication des canaux autres que neutrality par (100-N)/100, N borné entre 0 et 100, arrondi au centième. Pas d'extension de portée ou d'énergie gratuite. Les tirages sont déterministes, indexés par graine, tick, identité et clé ; aucun nouvel état aléatoire mutable. Les résultats des actions, les relations réelles et les ressources restent contrôlés par les mécanismes ordinaires. La coopération parentale et institutionnelle conserve sa priorité.

`observe().spectrum` est une projection en lecture seule des résultantes natives programmées au tick courant : `[{agentId,channels:[{action,strength}]}]` ; absent en l'absence de schedules. `activeInfluences` contient les intensités individuelles avant atténuation par neutrality. `traceNext` fournit les tokens et indices disponibles/visibles, les offsets et le pair sélectionné quand un canal subjectif existe ; la trace ne constitue pas un registre de faits ni une modification de la sauvegarde. Les preuves MATTER/LOGOS ne sont pas falsifiées ni filtrées dans ce lot.

L'expiration et l'annulation retirent les effets sans effacer l'histoire. Les effets durables des véritables actes éventuellement accomplis ne sont pas annulés. Le journal et le checkpoint restent source du rejeu ; refus du mélange des versions via `workspace.json`/release-lock. Aucune compatibilité universelle promise. Pas d'hallucination visuelle ou sonore, pas de contrôle du corps animal, ni de reproduction imposée, ni d'assaut déclenché par le joueur.
