# Lumo
Références → SVG → studio → accueil → salon → validation et livraison.
- 0 · Audit des écrans

- 1 · Avatar vectoriel et catalogue

- 2 · Studio guidé et brouillons

- 3 · Accueil responsive et couvertures

- 4 · Salons, présence et invitations

- 5 · Fiches des 13 jeux, tutoriels, salon et file rapide. Gameplay différé.
- Vérification locale : npm run dev -- -p 3088 puis npm run verify. Deux comptes Chrome, captures dans .lumo/proofs (référence, avant si existant, après).
- En attente : connexion Supabase, migration docs/social.sql, variables côté serveur, validation multi-appareil. Sans configuration, profil local sur Vercel. Développement en mémoire, présence par interrogation et expiration après 30 s. Le stockage partagé JSON avec contrôle de version vise un prototype, pas une forte charge.
- Finitions graphiques détaillées dans docs/ASSETS_MANQUANTS.md. Les coupes utilisent des silhouettes communes. Pas de mesure de cadence sur iPhone.
- Sources de règles : [WPA](https://www.wpapool.com/wp-content/uploads/2026/01/2026.01.02-WPA-Rules.pdf), [FIDE](https://handbook.fide.com/chapter/e012023), [ITF](https://www.itftennis.com/media/15607/wta-2026-rulebook.pdf), [USBC](https://ohsaaweb.blob.core.windows.net/files/Sports/Bowling/USBCPlayingRules.pdf), [DRA](https://australiandartsassociation.com.au/wp-content/uploads/2025/01/DRA-Rules-Final-Apr-1-2024.pdf). Durées et formats courts propres à Lumo.
