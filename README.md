# Lumo

[Ouvrir Lumo](https://lumo-theta-one.vercel.app) · [Catalogue des jeux](content/games.json) · [Configuration des profils](docs/profiles.md)

Lumo permet de découvrir 13 jeux, de consulter leurs règles et de préparer une partie entre amis. Les jeux portent le badge **Bientôt** pendant le développement du gameplay.

![Billard, jeu en vedette sur Lumo](public/games/billard.webp)

## Découvrir l’application

1. Crée un compte pour accéder directement à l’accueil, sans confirmation par e-mail.
2. Ouvre **Profil → Modifier le profil** pour changer ton pseudo ou recadrer une photo JPG, PNG ou WebP de 5 Mo maximum. Sans photo, ton initiale apparaît.
3. Utilise la recherche et les filtres pour trouver un jeu. Sa fiche regroupe règles, contrôles et tutoriel.

Les comptes et photos restent par défaut dans le navigateur utilisé. Effacer les données du site supprime les profils locaux. La synchronisation distante nécessite la [configuration Supabase](docs/profiles.md). Les tests locaux de salon et de chat ne garantissent pas la connexion entre deux appareils.

## Démarrer en local

Installe Node.js 22 et npm, puis lance ces commandes.

```sh
git clone https://github.com/Niroxoffi/lumo.git
cd lumo
npm ci
npm run dev
```

Ouvre [127.0.0.1:3000](http://127.0.0.1:3000).

## Vérifier les changements

Pour les tests Playwright, installe Google Chrome et démarre le serveur de développement sur le port attendu par les tests.

```sh
npm run dev -- --port 3088
```

Dans un second terminal, exécute `npm run verify` pour lancer ESLint, TypeScript, Playwright et la compilation Next.js. Les captures aux largeurs 390, 768, 1440 et 3840 px sont enregistrées dans `.lumo/home/`.

## Publier

Vercel est relié à la branche `main`. Après chaque envoi sur GitHub, vérifie le statut Vercel du commit puis ouvre [la version publique](https://lumo-theta-one.vercel.app). Les migrations de base de données se déploient séparément.
