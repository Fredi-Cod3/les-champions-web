# LES CHAMPIONS (projet interne : BATOME-GROUND)

Site de réservation du terrain synthétique 5x5 de Lomé (Togo).
Next.js + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, RLS) + Vercel.

## Comment ça marche (en bref)

1. Le client choisit un créneau sur le site et envoie sa demande.
2. Le serveur appelle la fonction SQL `create_booking` : elle vérifie tout (jour, horaires, minuit, téléphone, limite du jour, disponibilité), **calcule le prix** et enregistre la demande en `PENDING`.
3. Le site affiche « Demande enregistrée, en attente de validation », puis redirige vers WhatsApp avec le message prérempli.
4. L'administrateur voit la demande dans son panel et la **confirme** ou la **refuse** à la main.

Une demande `PENDING` ou `CONFIRMED` occupe ses heures. `REJECTED` et `CANCELLED` les libèrent. `AVAILABLE` et `BLOCKED` ne sont pas stockés dans `bookings` : le planning les calcule (créneau libre / créneau bloqué dans `blocked_slots`).

## Installation (première fois)

### 1. Créer le projet Supabase

1. Compte gratuit sur <https://supabase.com> → **New project** (garde le mot de passe de la base).
2. **SQL Editor** → colle le contenu de `supabase/migrations/001_init.sql` → **Run**.
3. Même chose avec `supabase/migrations/002_seed.sql` (paramètres et règlement de départ).
4. Même chose avec `supabase/migrations/003_les_champions.sql` (**version LES CHAMPIONS** : ouvert 7j/7 de 06h à minuit, nouveaux règlements en 4 catégories).

> **Base déjà en service ?** Exécute seulement `003_les_champions.sql`. Elle ne supprime rien : les réservations,
> les créneaux bloqués et l'historique restent intacts, et elle peut être relancée sans créer de doublons.
> Attention : elle remet les horaires à 06h00–00h00 et les jours à lundi–dimanche. Les tarifs ne changent pas.
> Tu peux ensuite tout ajuster dans l'admin → Paramètres.

### 2. Créer le compte administrateur (un seul)

1. **Authentication → Users → Add user → Create new user** : ton email + un mot de passe solide. Coche « Auto Confirm User ».
2. **SQL Editor** → exécute (avec TON email) :

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'ton-email@exemple.com';
```

Sans cette ligne, personne n'a accès au panel (même avec le bon mot de passe).
Si tu étais déjà connecté avant, déconnecte-toi et reconnecte-toi.

3. **Authentication → Providers → Email** : désactive « Allow new users to sign up » (personne d'autre ne doit pouvoir créer de compte).

### 3. Variables d'environnement

Copie `.env.example` en `.env.local` et remplis (Supabase → **Project Settings → API**) :

- `NEXT_PUBLIC_SUPABASE_URL` : Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` : clé `anon` / publishable
- `SUPABASE_SERVICE_ROLE_KEY` : clé `service_role` / secret. **Secrète. Jamais dans le navigateur, jamais dans Git.**

### 4. Lancer

```bash
npm install
npm run dev
```

- Site : <http://localhost:3000>
- Admin : <http://localhost:3000/admin>

### 5. Déployer sur Vercel

1. Mets le projet sur GitHub (le `.gitignore` exclut `.env.local`).
2. <https://vercel.com> → **Add New → Project** → choisis le dépôt.
3. Ajoute les 3 variables d'environnement ci-dessus → **Deploy**.

### 6. Empêcher la mise en pause de Supabase (plan gratuit)

Supabase met en pause un projet gratuit sans activité pendant ~7 jours. Le fichier
`.github/workflows/keep-supabase-alive.yml` fait une petite requête de lecture tous les 3 jours.

1. Mets le projet sur GitHub (dépôt **privé** conseillé).
2. Sur GitHub : **Settings → Secrets and variables → Actions → New repository secret**. Crée :
   - `SUPABASE_URL` : l'URL du projet (la même que `NEXT_PUBLIC_SUPABASE_URL`)
   - `SUPABASE_ANON_KEY` : la clé `anon` (la même que `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   N'utilise **jamais** la clé `service_role` ici.
3. Onglet **Actions** → « Keep Supabase alive » → **Run workflow** pour tester. Une coche verte = OK.
4. Vérifie de temps en temps que le workflow tourne : GitHub peut désactiver les tâches
   planifiées d'un dépôt resté sans aucune activité pendant longtemps. Si c'est le cas, un clic
   sur « Enable workflow » suffit.

## Thème (style « tableau de stade », mode sombre / clair)

- Mode **sombre par défaut**. Le bouton soleil / lune (en-tête du site et de l'admin) passe en mode clair ; le choix est mémorisé dans le navigateur.
- Les couleurs sont des variables dans `src/app/globals.css` (`:root` = sombre, `html[data-theme="light"]` = clair).
- Le style du site public est dans `src/app/site.css` (limité au conteneur `.site`, l'admin n'est pas touchée).
- Les polices (Anton, Space Grotesk, JetBrains Mono) sont chargées par `next/font` dans `src/app/layout.tsx` : il faut une connexion internet au premier `npm run dev` / `npm run build`.

## Organisation du code

```
supabase/migrations/    SQL : tables, contrainte anti double réservation, fonctions, RLS
src/app/                pages (site public à la racine, /admin pour le panel)
src/app/actions.ts      actions serveur publiques (disponibilités, envoi de la demande)
src/app/admin/actions.ts actions serveur admin (confirmer, bloquer, paramètres...)
src/components/         composants (public/ et admin/)
src/lib/                logique : prix, créneaux, téléphone, WhatsApp, clients Supabase
src/middleware.ts       bloque /admin si personne n'est connecté
```

## Sécurité : ce qui protège quoi

- **Double réservation** : contrainte `EXCLUDE` PostgreSQL (`bookings_no_overlap`) + verrou par date. Impossible à contourner depuis le code.
- **Prix** : calculé par la base (`compute_price`). Le navigateur affiche seulement une estimation.
- **Données clients** : la RLS interdit au public de lire `bookings`. Le planning public ne reçoit que « heure + statut ».
- **Panel** : middleware + `requireAdmin()` dans chaque page et action + fonctions SQL qui revérifient `is_admin()`.
- **Clé secrète** : utilisée seulement dans `src/lib/supabase/service.ts`, côté serveur.

## Hypothèses choisies (modifiables)

- Fuseau horaire : Lomé = UTC (pas d'heure d'été).
- Tableau de bord : « demandes du jour » = demandes **reçues** aujourd'hui ; « confirmées » et « créneaux libres » = pour la date d'aujourd'hui.
- Heures déjà passées aujourd'hui : non réservables (l'heure en cours est exclue).
- Limite : 3 demandes par téléphone et par jour (réglable dans Paramètres).
- Alerte sur demande PENDING ancienne : après 24 h (réglable). Elle n'est **jamais** libérée automatiquement.
- Images : le fond de la page d'accueil est un dessin temporaire (`public/images/terrain-placeholder.svg`). Pour une vraie photo : ajoute `public/images/hero.jpg` et change l'URL dans `src/components/public/Hero.tsx`.
- Textes du règlement : exemples génériques, à adapter dans Admin → Paramètres.
