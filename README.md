# Objectifs Quetigny

Site de suivi des objectifs de la boutique Cigusto de Dijon Quetigny : chiffre d'affaires du jour, de la semaine et du mois comparé aux objectifs, objectifs par vendeur, primes (guelte IDV), avis Google, planning, routine et chronique automatique.

Pour vérifier le site de l'équipe, tester la page `v2/index.html` et ses ressources dans `v2/`. L'ancienne adresse à la racine doit continuer à afficher « Ce site n'est plus disponible ».

> ⚠️ Ce dépôt est **public**. Il ne doit contenir aucun chiffre du magasin, aucun jeton, aucun code ni identifiant. Toutes les données viennent du serveur, après connexion. Voir [AGENTS.md](AGENTS.md).

## Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `index.html` | Page « Ce site n'est plus disponible » (ancienne adresse fermée le 22/12 à la demande de James). |
| `v2/index.html` | Le site entier (HTML, CSS et JavaScript dans un seul fichier). C'est la **version unique** : la même page est publiée par GitHub Pages et collée telle quelle dans l'appli Apps Script (fichier `Index.html`). |
| `v2/boutique.js` | Décor illustré de la boutique (fond d'écran et fenêtre « décor »). Indépendant des données. |
| `v2/boutique.png` | Image utilisée par `v2/boutique.js`. |
| `collecte-quetigny.user.js` | Script Tampermonkey qui tourne dans l'onglet Swappy de James et envoie les chiffres au serveur. |

Le code serveur (`Code.gs`, Google Apps Script) **n'est pas dans ce dépôt**. Il vit uniquement dans l'éditeur Apps Script du compte Google de James.

## Comment ça marche

```
Swappy V2 (onglet ouvert dans le Chrome de James)
   └─ collecte-quetigny.user.js ── POST {token, ops} ──┐
                                                       ▼
                                      Google Apps Script (Code.gs)
                                      données rangées dans les propriétés du script
                                                       ▲
v2/index.html (GitHub Pages ou Apps Script) ── POST {api, args} ──┘
```

### Le serveur (Apps Script)

- L'adresse `/exec` de l'appli est dans la constante `API_URL` de `v2/index.html`.
- La page appelle le serveur avec `run(nom, ...args)` : dans Apps Script elle passe par `google.script.run`, sur GitHub Pages par un `fetch` POST `{api, args}`.
- Fonctions appelées par la page : `startKey`, `verifyKey` (connexion), `getAll` (lecture de toutes les données), `setDoc`, `delDoc` (écriture), `unlock` (déverrouillage des primes), `logout`, `logoutAll`, `createKey`, `listKeys`, `delKey`, `getAcces`, `setAcces`, `setCodes` (réglages réservés à James).
- Sans session valide, le serveur refuse tout.

### Connexion

1. La personne saisit sa **clé d'accès** (format `XXXX-XXXX`, créée par James dans Réglages). Un lien `?cle=XXXX-XXXX` préremplit le champ.
2. Un **code à 6 chiffres** est envoyé par mail à l'adresse liée à la clé.
3. Le serveur ouvre une session (30 jours) liée à la clé. Supprimer la clé coupe la session.

Rôles : `james` (tout), `yohann` (lecture, écritures limitées, sa propre guelte), `invite` (lecture seule). Les primes de chaque vendeur sont verrouillées par un code à 4 chiffres, vérifié côté serveur.

### Les données (collections)

Les données sont des documents `collection/id` en JSON :

| Document | Contenu |
|---|---|
| `jours/AAAA-MM-JJ` | Chiffres d'une journée : `d` (la date, **obligatoire**, sinon le jour est ignoré), `pos` (boutique : `ca`, `tk`, `mg`, `art`, `obj`, `n1`, `hh` = CA heure par heure de 9h à 20h, `idv`, `gu`…), `v` (même chose par vendeur, clé `id<numéro Swappy>`). |
| `meta/info` | `gen` (heure de la dernière collecte), `plan` (planning de la semaine). |
| `reglages/config` | Budgets et objectifs du mois, réglages. |
| `reglages/acces`, `reglages/codes` | Accès et codes hachés. Jamais renvoyés à la page. |
| `histo/AAAA-MM` | Chiffres mensuels par vendeur (onglet « Qui vend quoi »). |
| `nouveautes/*`, `avis/*`, `routine/*` | Nouveautés produits, avis Google, routine de la boutique. |
| `clients/*` | Fiches du « Suivi clients » (besoins, choix, budget, accord de relance signé, dates de relance). Données personnelles : le serveur ne renvoie à chaque vendeur que ses propres fiches (James voit tout) et n'enregistre téléphone/e-mail qu'avec l'accord du client. Ne jamais les copier ailleurs. |

### La collecte (Tampermonkey)

`collecte-quetigny.user.js` s'exécute sur `swappyv2.cigusto.com`, dans le Chrome de James :

- La version 1.2 reprend à l'identique le fonctionnement de la version 1.0. Seul le numéro de version change pour remplacer la version 1.1 lors de la mise à jour automatique.
- De 9 h à 21 h, un seul onglet vérifie le chiffre d'affaires de Quetigny toutes les deux minutes. Le script envoie les chiffres au premier relevé puis quand le CA change.
- Un rattrapage horaire complète les données du jour et de la veille (Vigie, stratégie, IDV et journal du magasin 267). Le voyant « Objectifs » en bas à gauche de Swappy indique l'état de la collecte. La clé reste dans le `localStorage` de Swappy.

Le [script de collecte](https://aldebarant-design.github.io/objectifs-quetigny/collecte-quetigny.user.js) se met à jour via Tampermonkey (`@updateURL`). Après une mise à jour, recharger Swappy. Garder la session ouverte sur le PC configuré et le PC éveillé. Chrome peut ralentir ou suspendre les onglets en arrière-plan.

Le site connecté et visible relit les données 15 secondes après la réponse précédente de 9 h à 21 h, toutes les deux minutes en dehors de cette plage et au retour sur l'onglet. La progression et le reste à faire sont recalculés à partir des budgets définis dans les réglages. L'heure indiquée correspond au dernier envoi reçu, pas à la dernière consultation de la Vigie.

## Mettre à jour et publier

1. Modifier `v2/index.html` (ou les autres fichiers), puis commit et push sur `main`.
2. GitHub Pages publie la branche `main` à la racine. Compter environ 10 minutes de cache avant de voir la nouvelle version.
3. Recopier le même `v2/index.html` dans le fichier `Index.html` de l'appli Apps Script, enregistrer, puis **Gérer les déploiements › Modifier › Nouvelle version**. Sans cette étape, le lien Google garde l'ancienne page.
4. Si `Code.gs` change (dans l'éditeur Apps Script uniquement), redéployer aussi une nouvelle version.

Avant chaque push, relire le diff : aucun chiffre, aucun jeton, aucune adresse mail, aucun code.
