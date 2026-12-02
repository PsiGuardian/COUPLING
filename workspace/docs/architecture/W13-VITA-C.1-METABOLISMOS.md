# W13-VITA-C.1 — METABOLISMOS (premier port physique)

Le lot conserve les trois moteurs indépendants. HYDROS 1.0.2 ajoute `metabolism.js`, ZETA 1.8.3 ajoute `src/metabolismos.js`, COUPLING 0.2.10 injecte le port et ARKHÉ 0.0.19 affiche eau, nourriture, oxygène et température locaux dans VITA (FR/EN). MORPHOS 1.1.0, les modèles GLB et les atlas restent inchangés.

Le contrat normatif est `Coupling/contracts/metabolism-v1.md`. Les nouvelles parties activent le profil ; les anciennes gardent leurs versions et leurs paramètres. Les actions forage utilisent le stock physique, puis le lavage peut utiliser le reliquat. L'effort détermine une demande d'oxygène et une puissance métabolique selon l'âge. Le déficit d'oxygène et la valeur absolue de la charge thermique modifient les indices physiologiques. Le repos ne produit pas d'eau, nourriture ou oxygène. Les transactions sont déterministes et le rejeu recalcule les états au lieu de les accepter sans vérification.

## Reliquat obligatoire
1. Unifier les ressources de la faune et de l'humain, MATTER et les réserves du monde, avec provenance, récolte et transferts vérifiables ; inventaire d'aliments et d'eau transportables.
2. Remplacer les réserves de scénario par cycles hydrologique, végétal, atmosphérique et trophique couplés ; intégrer respiration dans l'eau, concentration/pression et ventilation.
3. Coupler THERMOS, FLUIDS et propriétés de matériaux à la température corporelle, métabolisme énergétique et nutrition physique. Retour des produits respiratoires, excrétions, pertes thermiques et flux de naissance/soin ; bilan fermé explicitement testé.
4. Fabrication émergente et vêtement isolant attesté par HYDROS/MORPHOS (pas de recette fermée ni vêtement magique). Détection et apprentissage de l'effet de protection, échange de savoir, décision autonome ZETA.
5. Recette WebGL/IndexedDB, locomotion continue, besoins sociaux, soins avancés et incarnation animale. Les 226 exigences V–XV restent en suivi ; aucune vague d'assaut déclenchée par le joueur.

Voir le rapport d'essais. Les 600 secondes sont une durée conventionnelle du calcul d'échange, pas une équivalence avec l'âge biologique. Paramètres provisoires, non validés biologiquement.
