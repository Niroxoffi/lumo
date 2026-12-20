# lumo

Next.js App Router, TypeScript, Tailwind, Framer Motion et Supabase. Les captures connexion.png, inscription.png et desktop.png montrent les écrans. Après connexion, choisir un personnage, puis ouvrir Accueil, Amis, Jeux ou Profil. Les statistiques concernent les dés. Le billard et les trois autres jeux sont en préparation.

## Installation

Avec Node 22 ou plus récent, lancer npm install puis npm run dev. Ouvrir http://127.0.0.1:3000. Sans variables Supabase, Next en développement utilise PostgreSQL embarqué (PGlite) dans .lumo/pg. Une seule instance à la fois. Les mots de passe sont hachés avec scrypt et les sessions durent sept jours. Ce mode local sans confirmation par e-mail est réservé au développement sur la machine. Les comptes locaux restent distincts des comptes Supabase. En production, configurer Supabase.

## Supabase hébergé (facultatif en développement)

1. Créer un projet Supabase vide. Dans SQL Editor exécuter supabase/schema.sql puis supabase/social.sql une seule fois avant la première inscription.
2. Activer Email dans Authentication et la confirmation par e-mail. Régler Site URL sur http://localhost:3000 ou l'adresse exacte du serveur local. La confirmation renvoie au site où il faut se connecter.
3. Copier .env.example en .env.local et renseigner NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY avec Project URL et Publishable key du projet. Ne jamais utiliser service_role ni une clé secrète. Redémarrer Next.
4. Le trigger crée le profil à l'inscription. Seuls les comptes authentifiés peuvent lire les profils. Chacun peut changer uniquement son pseudo. Les pseudos sont uniques sans distinction de casse.

## Vérification

npm test vérifie les types, puis exécute le schéma dans PostgreSQL embarqué (PGlite) avec deux identités de test et un visiteur anonyme. Ce test local ne contacte pas Supabase Auth. npm run build compile la production. Pour reproduire les captures avec Edge installé, lancer npm run dev -- -H 127.0.0.1 -p 3088 puis node check.mjs dans un autre terminal. Pour tester l’authentification locale, démarrer npm run dev sans variables Supabase sur le port 3000 puis npm run test:local. Ce test crée deux comptes locaux aléatoires avec Edge et Chrome.

Dans Edge et Firefox, créer deux comptes avec deux adresses accessibles et deux pseudos distincts. En mode hébergé, confirmer chaque adresse puis se connecter dans le navigateur correspondant. Recharger et contrôler les deux adresses affichées et les deux lignes dans profiles. Déconnecter A et vérifier que B reste connecté. Essayer un mot de passe erroné. Après création des personnages, rechercher B dans Amis, accepter avec B. Avec A, ouvrir Dés, puis Inviter. Ouvrir le lien avec B sur le même PC. Lancer la partie avec A et alterner les tours pendant trois manches. Les ex æquo gagnent ensemble. Le salon se rafraîchit toutes les 1,7 secondes et le statut en ligne expire en 35 secondes.

## Vercel

Après publication sur GitHub, importer le dépôt dans Vercel, choisir Next.js, ajouter les deux variables du projet dans Settings > Environment Variables et déployer. Dans Supabase Authentication > URL Configuration, définir Site URL sur l'URL HTTPS de production. Tester la confirmation avec une adresse distincte.
