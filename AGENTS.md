# Consignes pour les agents (Codex, ChatGPT, Claude…)

Lis d'abord [README.md](README.md) : il explique la structure du site, le serveur Apps Script, les données et la publication. Réponds et écris en **français**.

## Règles absolues

1. **Le dépôt est public.** N'écris jamais dans un fichier, un commit ou un message de commit :
   - un jeton, une clé d'accès, une clé d'administration, un code (guelte, mail, accès) ;
   - un identifiant ou mot de passe (Swappy, Eurecia, Google, GitHub) ;
   - une adresse mail ;
   - un chiffre du magasin (CA, budgets, objectifs, marge, panier moyen, tickets, planning).
2. **Aucune donnée en dur dans `v2/index.html`.** Les constantes `DEF` et `PLAN` restent vides : tout vient du serveur après connexion.
3. **Ne pas affaiblir la sécurité** : ne pas retirer la connexion (clé + code mail), le contrôle des rôles, le verrou des primes ni la protection contre l'intégration dans un autre site.
4. **Swappy et Eurecia** ne s'utilisent que depuis le Chrome de James (sa session à lui). Ne jamais demander, stocker ou coder ses identifiants. La collecte passe par `collecte-quetigny.user.js`, qui lit sa clé dans le `localStorage` de Swappy.
5. **Joséphine a été retirée du site** à la demande de James : ne pas la remettre sans qu'il le demande.

## Comment travailler

- Le site est **`v2/index.html`** (adresse `/objectifs-quetigny/v2/`). Depuis le 22/12, l'`index.html` de la racine est une simple page « Ce site n'est plus disponible », à la demande de James : ne pas y remettre le site. Garde-la autonome (un seul fichier, pas de framework, pas d'étape de build).
- Le code serveur `Code.gs` n'est pas dans ce dépôt. Si une modification demande un changement côté serveur, décris-le à James au lieu de l'inventer.
- Chaque document `jours/<date>` doit garder son champ `d: 'AAAA-MM-JJ'`.
- Garde la charte : noir, bois/chêne, rouge, néon rose ; accessibilité (contraste, clavier, `prefers-reduced-motion`), affichage mobile d'abord.
- Ne touche pas au comportement de `collecte-quetigny.user.js` (fréquences, onglet leader, filtre sur le journal du magasin 267) sans demande explicite. S'il change, augmente `@version`.
- Teste dans un navigateur avant de pousser : la page doit s'ouvrir sans erreur dans la console, même sans connexion.

## Publication

- Commit et push sur `main` : GitHub Pages publie automatiquement (environ 10 minutes de cache).
- Rappelle à James de recoller `v2/index.html` dans `Index.html` de l'appli Apps Script puis de déployer une **nouvelle version**, sinon le lien Google reste sur l'ancienne page.
- Avant chaque push, relis le diff en entier pour vérifier les règles absolues ci-dessus.
