> W11-A : package désormais situé dans `Coupling/persistence/`. Depuis la racine du Workspace : `npm --prefix Coupling/persistence test`. Les exemples de chemins des lots historiques ci-dessous sont archivés ; les imports du code ont été migrés. Voir le README racine et Coupling/README.md.

# W9 — PERSISTENCE 0.1.0

Node >=22.13, SQLite intégré (`node:sqlite`, expérimental sous 22.16). Aucun paquet externe. Laboratoire W8 uniquement : le jeu ARKHÉ actif conserve sa sauvegarde historique. Ne pas superposer les workspaces.

## Utilisation
```sh
npm test
npm run demo
npm run benchmark
node cli.js create world.sqlite '{"seed":27,"population":12}'
node cli.js step world.sqlite '{"id":"step:0","expectedRevision":0}'
node cli.js inspect world.sqlite
node cli.js audit world.sqlite
node cli.js export world.sqlite world.json
node cli.js import restored.sqlite world.json
node cli.js import-w8 legacy.sqlite ../Emergence/results/example-checkpoint.json
```
`execute` accepte un objet `{id,expectedRevision,kind,args}`. Commandes: `step` ({}), `select` ({agentId, null pour désélection}), `camera` ({yaw,pitch,distance}), `equip` ({agentId,itemId,socket}), `unequip` ({agentId}). Les objets doivent être effectivement détenus et issus d'une fabrication. Les équipements devenus invalides sont retirés après chaque tick. Un identifiant déjà utilisé retourne le reçu initial si la requête est identique; sinon conflit. Une révision obsolète est rejetée. Les lectures ne modifient pas le journal durable.

## Protocole
1. BEGIN IMMEDIATE; vérification de la révision, du contenu et des droits; enregistrement durable de l'intention; COMMIT.
2. BEGIN IMMEDIATE; exécution dans les moteurs **en mémoire exclusivement**, capture des états, hash SHA-256 du JSON canonique, insertion du reçu et de la chaîne de journal, remplacement du head, suppression de l'intention; COMMIT.
3. Après un incident, reconstruire le monde depuis la configuration et rejouer le journal complet, vérifier chaque empreinte et le head. Une intention restante est rejouée une seule fois. Un reçu déjà enregistré n'est jamais réexécuté.

SQLite WAL + synchronous FULL, écritures sérialisées, contention signalée sans attente. Il faut conserver les fichiers WAL/SHM avec la base tant qu'elle est ouverte; utiliser l'export logique pour une copie portable. Un échec d'écriture invalide l'état en mémoire; la prochaine opération recharge le journal. Ce protocole ne couvre pas les effets externes irréversibles, ni les autorités distantes. Utiliser un répertoire privé local. SHA-256 détecte les incohérences, ne constitue pas une signature ni une protection contre la réécriture complète du journal. Pas d'authentification réseau.

## État commun
ZETA: exportSave; HYDROS: checkpoint SDK natif; EMERGENCE: politique, essais, références et filiation; MORPHOS: registre visuel et associations d'équipement avec empreinte de pièce et reçu; ARKHÉ: projection W4, sélection, caméra. Les sprites sont régénérables, pas conservés en base. Aucun GLB de personnage. La sauvegarde du jeu actif, la migration mobile, la sauvegarde distribuée et le rendu live restent hors périmètre.

## Migration
Le checkpoint W8 fourni est rejoué depuis sa configuration; tous les états et commandes sont comparés sauf les IDs de transport ZETA, renumérotés par les lectures supplémentaires W9. La source W8 n'est pas modifiée. Les imports sont construits dans un répertoire temporaire, audités, puis publiés sans écraser un fichier existant. Le format portable W9 exige une égalité intégrale après rejeu. Aucun import de checkpoint W8 en cours de transaction.

## Limites
2048 révisions, 512 ticks (W8), 32 Mio par snapshot. Rejeu intégral au démarrage, coût croissant; pas de compaction. Les tests SIGKILL couvrent un arrêt processus, pas une panne électrique ou un disque défaillant. Les paramètres physiques restent synthétiques. Pas de certification Lean. Ne pas exposer les imports à des entrées réseau non fiables. Tests et mesures dans results/.

### Correctif W10
Le rejeu reproduit la validation avant application, et les lectures `inventory`/`appearance` abandonnent le monde transitoire après réponse. Ceci évite que les identifiants de transport ZETA influencent un checkpoint ultérieur. Contrat W9 V1 inchangé ; les anciennes sauvegardes incohérentes restent refusées. Voir le test témoin/rendu/reprise dans `../IntegrationSDK`.
