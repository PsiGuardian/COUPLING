# RESONANCE v1 — W14-A

Fiction exclusivement ludique. Le catalogue normatif est `docs/history/ONDES-V-XV-source.md` ; les 120 lignes sont exposées par `Coupling/src/resonance-catalog.js`. Une entrée n'autorise pas son exécution. Seules Ω02, Φ12, Θ02, Θ10 sont raccordées à la primitive publique de suggestion ZETA ; elles ne garantissent pas la décision. Les anciennes commandes Ω restent disponibles à part.

## Contrat
`DominiumSession.command({kind:'wave',spec})`, délégué à PSYCHE. Exemple exact :
```js
{kind:'wave',spec:{version:1,components:[{id:'Ω02',amplitude:80,action:'communicate'},{id:'Θ10',amplitude:30,action:null}],target:{mode:'individual',agentId:2,radius:0},duration:1,signal:'continuous',propagation:'direct'}}
```
- 1–4 composantes, amplitude entière 1–100, durée entière 1–16 ticks ; Ω02 est une impulsion d'un tick ; `action` est exigée pour Ω02 (six actions ordinaires, jamais reproduction), `null` pour les trois autres.
- Cible humaine vivante, individuelle ou rayon entier 1–40 m, 24 cibles maximum. Centre = humain sélectionné, positions projetées depuis les cellules ZETA (pas des contacts HYDROS, ni des coordonnées fines DOMINIUM). Instantané à l'émission ; pas de recrutement ultérieur, de propagation par voisinage, de champ ou de direction.
- Φ12 = biais positif coopération ; Θ02 = biais positif repos (pas un état de sommeil) ; Θ10 = biais négatif communication (pas un silence garanti). Ω02 = biais positif sur action choisie. Le ZETA SDK v1 n'accepte qu'une influence par cible ; composition sur une même action uniquement. Somme signée bornée à [-100,100], amortissement par résistance PSYCHE `(200-r)/200`, arrondi au centième après remise à l'échelle. Somme nulle : refus ; canaux distincts : refus. Le résultat est indépendant de l'ordre des composantes pour le biais et le coût ; le journal conserve l'ordre saisi.
- Coût prépayé `nombreCibles * (2 + durée * somme(ceil(amplitude/20)))` sur le budget PSYCHE existant, même pour les composantes opposées. Pas de seconde réserve. Aucun remboursement, même si une cible meurt ; expiration native à la borne de tick ; la régénération PSYCHE historique continue en l'absence de liaison.
- Prévalidation des identités, budget, horizon, occupation des cibles, capacité du registre et identifiants avant émission. Refus de chevauchement avec une liaison Ω ou une influence native active. En cas d'échec inattendu après début de la série SDK, session PSYCHE marquée défaillante : pas de promesse d'atomicité multicommande ni de rollback distant ; restaurer une sauvegarde saine.
- Retour `receipt` = plan réellement accepté, `view.resonanceActive` = reçus natifs actifs. Énergie et commandes sont incluses dans le journal PSYCHE/DOMINIUM ; rejeu par SDK, comparaison existante. Pas de changement du format de profil biologique. Anciennes versions non capables de rejouer une commande `wave`.

## Non pris en charge
Pulsations, alternance, direction, déclenchement différé, sélectivité avancée, affinité autre que résistance, propagation sociale/artificielle dynamique, persistance culturelle, perception Ψ, actions absurdes Χ, relations Λ, contrôle de plusieurs corps, possession animale, éditeur libre de primitives arbitraires. Les quinze combinaisons inter-familles du référentiel ne sont pas déclarées réalisées ; l'arbitrage testé est uniquement celui des biais sur une même action. Aucune commande d'assaut, aucun effet physique inventé, aucune création de fait ou de connaissance par une onde.
