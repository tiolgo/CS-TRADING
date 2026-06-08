# CONTEXT.md — « TradingView pour skins CS2 »

> Document de référence du projet. À relire en début de chaque session.
> Dernière mise à jour : **2026-06-06**.

---

## 1. Vision

Une plateforme qui traite les skins **Counter-Strike 2** comme des **actifs financiers**.
L'expérience cible est volontairement calquée sur **TradingView**, mais au lieu de browser
des actions/cryptos, on browse des **skins** par **collection, rareté, arme ou nom**.

Pour chaque skin :
- une **chart** (chandeliers) construite à partir des prix de marché passés, mise à jour en continu ;
- des **indicateurs techniques** : SMA, Stochastique, RSI, Bollinger Bands ;
- des **alertes de prix** (franchissement de seuil).

C'est une plateforme **d'analyse / data** (comme TradingView), **PAS** une marketplace :
on n'achète/ne vend rien on-platform (au moins au MVP). Ça simplifie énormément le juridique.

### Le pitch produit
- **Landing page tape-à-l'œil** : héro 3D (AK-47 doré généré par IA) avec scroll-scrub, font spéciale,
  on scrolle → on tombe sur les abonnements.
- **Header (ligne rouge non négociable)** : logo à gauche, **barre de recherche centrée**, exactement comme TradingView.
- **Modèle d'abonnement** :
  - **Gratuit** : charts accessibles sous réserve d'inscription.
  - **Tier 1 (payant)** : charts avancées / plus d'historique / plus d'indicateurs.
  - **Tier 2 (payant)** : alertes + options avancées.

---

## 2. Décisions actées (lock)

| Décision | Choix | Statut |
|---|---|---|
| Stack | **Next.js 16.2 (App Router, TS) + Tailwind v4 + Supabase + TradingView Lightweight Charts v5** | ✅ acté (Next 16, pas 15 !) |
| 3D / anim landing | React Three Fiber + GSAP (ScrollTrigger) | ✅ acté |
| Paiements | Stripe (Checkout + webhooks) | ✅ acté (phase tardive) |
| Premier jalon | **Tranche verticale : 1 skin de bout en bout** | ✅ acté |
| Stratégie data | **Sources gratuites officielles + on construit/possède notre propre OHLC** | ✅ acté |
| Temps réel | **Polling 5 min** (le « tick instantané » n'existe pas pour les skins) | ✅ acté |

---

## 3. Stratégie de données (le cœur du projet)

Contrainte du fondateur : **à la source, gratuit ou très peu cher, ne PAS dépendre d'un agrégateur.**

### Sources retenues (toutes gratuites)
1. **Skinport `GET /v1/items`** — *source primaire*
   - Officiel, **sans auth**, **gratuit**. Renvoie **tout le catalogue CS2 en un seul appel**.
   - Champs : `market_hash_name, currency, suggested_price, min_price, max_price, mean_price, median_price, quantity, created_at, updated_at`.
   - Cache 5 min côté Skinport, **compression Brotli requise**, params `app_id=730` + `currency`.
   - Doc : https://docs.skinport.com/ et https://docs.skinport.com/items
2. **CSFloat API** — *enrichissement*
   - **Clé gratuite sans CB**. Listings + **float / usure** + prix. Header `Authorization: <API-KEY>`.
   - Rate-limit par endpoint (lisible dans les headers de réponse).
   - Doc : https://docs.csfloat.com/ — repo : https://github.com/csfloat/docs
3. **Steam Community Market** — *prix de référence (« le » prix)*
   - `priceoverview` : **gratuit, sans login**, renvoie `lowest_price / median_price / volume` (snapshot).
     ⚠️ throttle agressif → **cacher ≥10 min**, l'appeler **seulement pour les skins suivis/populaires**, jamais tout le catalogue.
   - `pricehistory` : vrai historique `[date, médian, volume]` mais **cookie de session requis** (zone grise ToS) → réservé à un **backfill best-effort**, pas au runtime.

### Ce qu'on construit nous-mêmes (le moat)
- On **snapshot** les sources toutes les **5 min** → table `price_snapshots`.
- On **agrège** ces snapshots en **chandeliers OHLC** (5m → 1h → 1d) → table `candles`.
- **Conséquence assumée** : l'historique démarre vide au lancement et se remplit avec le temps.
  Backfill optionnel via Steam `pricehistory` pour amorcer les bougies journalières des skins phares.

### Anti-dépendance (exigence fondateur)
- **Couche d'abstraction `DataSource`** : chaque marketplace = un *adapter* qui implémente la même interface
  (`fetchCatalog()`, `fetchItem(name)`). Ajouter/retirer une source = ajouter/retirer un adapter.
  → aucun verrouillage fournisseur, on peut multiplier les sources gratuites.

### À éviter (volontairement)
Agrégateurs payants : cs2.sh, Pricempire, SteamApis, SteamWebAPI, CSGOSKINS.GG, Montuga.
Pratiques (OHLC 3 ans déjà prêt) mais **payants + lock-in** = contraire à l'exigence.

---

## 4. Architecture

```
Next.js 16 (App Router, TS, Tailwind)  ──────────────┐
  ├─ / (landing 3D R3F + GSAP)                        │
  ├─ /markets (catalogue + filtres + recherche)       │  Frontend
  ├─ /skin/[slug] (page chart + indicateurs + alertes)│
  ├─ /pricing (abonnements)                           │
  └─ /app/api/* (route handlers)            ──────────┘

Supabase (Postgres + Auth + Realtime + Storage)
  ├─ Auth (free / tier1 / tier2)
  ├─ Tables: skins, price_snapshots, candles, users_profile, watchlists, alerts, subscriptions
  ├─ Realtime: push des nouvelles bougies vers les charts ouvertes
  └─ Cron (pg_cron / Edge Functions) OU Vercel Cron : jobs d'ingestion 5 min

Ingestion (jobs planifiés, toutes les 5 min)
  ├─ DataSource adapters: SkinportAdapter, CSFloatAdapter, SteamAdapter
  ├─ Normalisation → price_snapshots
  └─ Aggregation → candles (5m/1h/1d)

Stripe (Checkout + webhooks) → met à jour subscriptions dans Supabase
```

### Modèle de données (esquisse)
- `skins` : `id, market_hash_name, slug, weapon, collection, rarity, wear, exterior, image_url, stattrak(bool)`
- `price_snapshots` : `id, skin_id, source, currency, min_price, median_price, mean_price, volume, captured_at`
- `candles` : `id, skin_id, source, timeframe(5m|1h|1d), open, high, low, close, volume, ts`
- `users_profile` : `id (fk auth), tier(free|tier1|tier2), created_at`
- `watchlists` : `id, user_id, skin_id`
- `alerts` : `id, user_id, skin_id, condition(>|<), threshold, currency, active, last_triggered_at`
- `subscriptions` : `id, user_id, stripe_customer_id, stripe_sub_id, tier, status, current_period_end`

### Calcul des indicateurs
Côté serveur (cohérence) ou util TS partagée. SMA, RSI, Stochastique, Bollinger Bands.
Lightweight Charts **n'embarque pas** les indicateurs → on les calcule et on les ajoute en séries.

---

## 5. Roadmap par phases

> Ordre choisi : **tranche verticale d'abord** (prouver tout le tuyau sur 1 skin), puis élargir.

### Phase 0 — Fondations
- Init Next.js 15 (TS, App Router, Tailwind, ESLint). Projet Supabase + `.env`.
- Schéma DB (tables ci-dessus). Couche d'abstraction `DataSource`.

### Phase 1 — TRANCHE VERTICALE (premier jalon) 🎯 — ✅ FAIT (2026-06-06)
- Skin témoin : **AK-47 | Redline (Field-Tested)**.
- Job ingestion 5 min → Skinport `/v1/items` → extrait le skin → `price_snapshots`.
- Agrégation → `candles` (5m).
- Route `GET /api/skins/[slug]/candles`.
- Page chart (Lightweight Charts) + **1 indicateur (SMA)**.
- ✅ Objectif : une chart réelle, qui s'auto-met à jour, avec un indicateur.

### Phase 2 — Catalogue & recherche — ✅ FAIT (2026-06-06)
- Ingestion catalogue Skinport → **11 288 skins d'arme** parsés (arme, skin, usure, catégorie StatTrak/Souvenir, ★).
- `/markets` : browse + filtres (arme, usure, catégorie), tri (liquidité/prix/nom), pagination, recherche.
- **Barre de recherche globale centrée dans le header** → `/markets?q=` (la ligne rouge).
- Page détail skin généralisée à tout le catalogue (résolveur catalogue → repli skins suivis).
- ✅ Enrichi (image + rareté + collection) via dataset **ByMykel/CSGO-API** (joint par market_hash_name / skin_id, stocké chez nous → pas de dépendance runtime). 100% des skins ont une image.

### Phase 3 — Indicateurs complets + timeframes — ✅ FAIT (2026-06-06)
- SMA + Bollinger en overlay (pane prix) ; RSI (niveaux 30/70) et Stochastique %K/%D (niveaux 20/80) en sous-graphes (panes lightweight-charts v5).
- Réglages par indicateur (périodes, multiplicateur BB). Switch timeframe 5m / 1h / 1d. Math dans `lib/indicators.ts`.

### Phase 4 — Auth & comptes — ✅ FAIT & VALIDÉ LIVE (2026-06-06)
- Projet Supabase actif (ref `livwavwusszeudhfcykm`). Validé via `npm run check:supabase` (connexion, schéma, RPC, auth, RLS, trigger profil) puis routes réelles.
- Supabase Auth (email/password). Charts **gated derrière l'inscription** (vérifié : la gate s'affiche sans session).
- **Store interchangeable** : `getRepository()` bascule sur **SupabaseRepository** (Postgres) si env présent, sinon **JSON local**. Postgres peuplé (catalogue + bougies).
- Watchlists par utilisateur (table + RLS + API + bouton ☆ + page `/watchlist`). Table `alerts` prête (Phase 5).
- Schéma : `web/supabase/schema.sql`. Validation : `npm run check:supabase`.
- Piège Next 16 : `middleware` est renommé **`proxy`** (`src/proxy.ts`, fonction `proxy`).
- 🔐 TODO sécu : régénérer la `service_role` (elle a transité en clair pendant le setup).

### Phase 5 — Alertes — ✅ FAIT & VALIDÉ LIVE (2026-06-06)
- Alertes de franchissement de seuil (above/below), **one-shot** (se désarment au déclenchement, réarmables).
- API `/api/alerts` (GET/POST/PATCH/DELETE, RLS), panneau sur `/skin/[slug]`, page `/alerts`.
- Worker `npm run check:alerts` (logique dans `lib/alerts.ts`) : prix courant via adapters vs seuils → désarme + horodate.
- Test e2e `npm run test:alerts` (validé : déclenché sur prix Steam réel). Notifs email/push = plus tard ; in-app via statut "déclenchée".
- ⏳ À planifier : lancer `check:alerts` après chaque `ingest` (Phase 8 / scheduler).

### Phase 6 — Abonnements (Stripe) — ✅ CODÉ (2026-06-06) · à activer avec un compte Stripe
- Checkout (subscription) `/api/checkout` → Stripe ; webhook `/api/stripe/webhook` → `profiles.tier` (migration `04_stripe.sql`).
- Page `/pricing` (Free / Tier 1 Pro 9€ / Tier 2 Trader 19€), boutons checkout, badge « Plan actuel ».
- **Gating** : création d'alertes réservée au **Tier 2** (serveur 403 + UI). Inactif sans config Stripe (dégradation propre).
- Setup à faire (compte Stripe) : cf. §Activer Stripe ci-dessous.

### Phase 7 — Landing page tape-à-l'œil — ✅ FAIT (2026-06-06)
- Héro 3D **AK-47 doré (placeholder de primitives)** en R3F, rotation idle + **scrub au scroll** ; canvas en **sticky** dans une section 200vh (effet épinglé natif, sans GSAP pin).
- **GSAP** (useGSAP + ScrollTrigger + matchMedia reduced-motion) : reveal hero, fondu scrub, apparition features/pricing.
- Font d'affichage **Orbitron** (`--font-display`) sur hero/titres/logo.
- Sections **abonnements** : Gratuit / Tier 1 Pro (9€) / Tier 2 Trader (19€) — prix placeholders.
- 👉 Pour le vrai AK : déposer `web/public/ak47.glb` et remplacer `<Rifle/>` par `useGLTF` (cf. commentaire dans `GoldModel.tsx`).
- Deps ajoutées : `three`, `@react-three/fiber` v9, `@react-three/drei`, `gsap`, `@gsap/react`.

### Phase 8 — Temps réel & polish — ✅ TEMPS RÉEL FAIT (2026-06-06)
- ✅ Supabase Realtime → push des nouvelles bougies vers charts ouvertes (badge ● live). Migration `supabase/03_realtime.sql`. Validé via `npm run test:realtime`.
  ⚠️ Filtre serveur `postgres_changes` KO avec PK composite → on s'abonne sans filtre et on filtre **côté client** (skin_slug/source/tf).
- **Abonnements Stripe (Phase 6)** : `/pricing`, `/api/checkout`, `/api/stripe/webhook`, `lib/{stripe,tier}.ts`, gating alertes=Tier 2. Migration `04_stripe.sql`.
- ✅ Adapter **CSFloat** (3e source, `lib/data/csfloat.ts`) : bouton source sur le chart + alertes. Inerte sans `CSFLOAT_API_KEY` (clé gratuite : profil CSFloat → Developer). Prix en cents → listing buy-now le moins cher. ⚠️ Ingéré par le worker local (per-item, comme Steam), pas par le cron Vercel (Skinport-only).
- ⏳ Reste (polish) : caching, toggle de source enrichi.

---

## 6. Risques & points ouverts

- **Juridique** : analytics only (pas de transaction) = simple. Ajouter un disclaimer
  « non affilié à Valve / Steam ; les prix sont des données de marché tierces ».
- **Historique vide au départ** : assumé ; communiquer « l'historique se construit depuis le lancement ».
  Décider si on tente un backfill Steam `pricehistory` pour les skins phares.
- **Rate-limits Steam** : ne jamais balayer tout le catalogue via Steam ; Skinport est la source de masse.
- **Multi-devise** : choisir devise de référence (probable USD) + conversion d'affichage.
- **Volume « vrai »** : Skinport/CSFloat donnent leur propre liquidité, pas le volume Steam global.
  Décider quelle source affiche le « volume » de référence.
- **Nom du produit / logo / font** : à définir.

---

## 6 bis. UI & page d'accueil (refonte — à jour 2026-06-07)
- **Marque** : cschart.com (logo détouré `web/public/logo.png`). **Thème** : noir / blanc / **violet** (PAS de doré).
  Tokens dans `globals.css` (ink/surface/line/muted/purple/purple-soft, classes `.glass`, `.glow-purple`, `.text-gradient`, `.text-accent`).
  Fonts : **Bricolage Grotesque** (display) + **Inter** (texte). **Lenis** smooth scroll (`SmoothScroll.tsx`).
- ⚠️ **Pas de scrubbing / pas de 3D / pas de curseur custom** (retirés). Règles d'écriture : **pas d'em-dash « — »** dans les copies (ça fait IA).
- **Page d'accueil = 5 sections** (`app/page.tsx`, dynamic, auto-refresh 60s via `HomeAutoRefresh`) :
  1. **Hero** titre simple ("La meilleure plateforme de charting pour les skins CS2").
  2. **Les plus échangés** : top 5 par liquidité (`getTop("liquidity")`), ligne `SkinRow` (image + infos + **sparkline violette** + prix + variation).
  3. **Les plus chers** : top 5 par prix (`getTop("price_desc")`).
  4. **Le buzz** : posts Reddit (`BuzzCard`), voir sources ci-dessous.
  5. **Tarifs** (`PricingPlans`).
- **Sparkline** (`components/Sparkline.tsx`) : vraie série si skin suivi, sinon aperçu synthétique déterministe (`lib/spark.ts`).

### Sources de données GRATUITES (rappel + nouveautés)
- Prix : Skinport `/v1/items` (primaire), Steam priceoverview, CSFloat (clé gratuite, en attente côté user).
- **Enrichissement catalogue** (image/rareté/collection) : dataset **ByMykel/CSGO-API** (gratuit, GitHub raw).
  👉 Piste « nouveaux skins / nouveaux cases » : **diff de ce dataset** dans le temps (apparition de nouvelles entrées) — gratuit, à faire.
- **Buzz / drops / patterns spéciaux** : **flux RSS Reddit** `https://www.reddit.com/r/<sub>/top.rss?t=week` (GRATUIT, sans clé).
  ⚠️ Le `.json` de Reddit est bloqué (403) ; le **.rss fonctionne (200)** et est déjà trié par upvotes. Subs : `csgomarketforum`, `GlobalOffensiveTrade`.
  Implémenté dans `lib/reddit.ts` (parse Atom au regex, cache mémoire 10 min). Pas d'API X (payante) → abandonnée.

### Stratégie data / moat (décidée 2026-06-08)
- On **bâtit notre propre base de prix** = le moat (l'historique ne se rachète pas rétroactivement à bas prix).
- **Timeframes : 1h + 1d uniquement** (5 min abandonné : trop de skins sans transaction = doublons inutiles).
- **Maintien GRATUIT** : `lib/market.ts runMarketIngest()` = **1 appel Skinport** (tout le catalogue) → bougies 1h+1d
  de chaque skin, en **changes-only** (table `price_state` : on n'écrit que si le prix bouge ; 1 bougie 1d/jour pour la continuité).
- Lancement : `npm run market` (manuel) ou **cron horaire** `/api/cron/market` (protégé `CRON_SECRET`). Migration `supabase/05_market_state.sql`.
- **Coût** : 1h+1d pour ~25k skins remplit le free tier en ~semaines → **Supabase Pro ~25 $/mois** (accepté). `getTop` lit les vraies bougies dès qu'elles existent.
- **Passé (optionnel, payant)** : [csmarketapi](https://csmarketapi.com/) a ~11 ans d'historique (journalier). 1M req/mois = largement assez pour **seeder une fois** (~50k requêtes), puis résilier. Prix par item (pas de bulk) → uniquement pour le seed, pas le maintien.
- Steam/CSFloat = 5 min sur les skins « chauds » uniquement (par item, rate-limités).

## 7. Glossaire rapide
- **OHLC** : Open/High/Low/Close — les 4 valeurs d'une bougie.
- **Float / usure** : valeur 0–1 qui détermine l'exterior (Factory New → Battle-Scarred).
- **market_hash_name** : identifiant texte canonique d'un skin sur Steam (clé de jointure entre sources).
- **Adapter / DataSource** : module qui parle à une source de prix derrière une interface commune.

---

## 8. État d'avancement & démarrage

### Constats empiriques sur les sources (testés le 2026-06-06)
- ✅ **Skinport `/v1/items`** : ~20 900 items CS2 en 1 appel (~750 ms). Node/undici décompresse le Brotli tout seul.
  AK Redline FT : `median 34.46, min 29.24, mean 50.58, quantity 84` (USD).
- ✅ **Steam `priceoverview`** : marche **sans login** → `{lowest_price, median_price, volume}`. AK Redline FT : médian ~42.72 USD.
- ❌ **Steam `pricehistory`** : **400 sans cookie de session** → pas de backfill historique gratuit (confirmé).
- 👉 Conséquence : on **construit notre propre historique** ; un script de backfill génère un historique
  journalier **synthétique étiqueté** (`synthetic: true`) ancré sur le prix réel, pour ne pas avoir une chart vide.

### Ce qui est codé (Phases 1-2)
- App Next.js dans **`web/`** (le dossier racine « CS TRADING » a un espace/majuscules, interdit par npm).
- Couche `DataSource` + adapters **Skinport** (primaire) et **Steam** (prix de référence) — API réelles, gratuites.
- Stockage **JSON local** (`web/.data/`, gitignoré) derrière une interface `Repository` (cache mtime-aware ; Supabase prendra le relais).
- Agrégation **streaming** snapshots → bougies OHLC **5m / 1h / 1d**.
- Page chart `/skin/[slug]` (lightweight-charts v5) : bougies + **SMA, Bollinger, RSI, Stochastique** (réglables), sélecteurs source/timeframe, auto-refresh 60 s.
- **Catalogue** : `npm run catalog` parse ~11 300 skins d'arme (`lib/parse.ts`) → `catalog.json`.
- **`/markets`** : filtres (arme/usure/catégorie) + tri + pagination + recherche (formulaire GET serveur).
- Header global (logo gauche + recherche centrée → `/markets?q=`), accueil avec CTA + skins suivis.
- API `GET /api/skins/[slug]/candles?source=&tf=`. Résolveur de skin partagé (`lib/resolve.ts`).
- **Landing `/`** : héro 3D doré (R3F) + scroll-scrub GSAP, font Orbitron, sections features + abonnements.
- **Auth Supabase (Phase 4)** : `/login`, gating charts, watchlists `/watchlist` + `WatchButton`, store Postgres interchangeable (repli JSON local), `proxy.ts` pour la session.
- **Alertes (Phase 5)** : `/api/alerts`, `AlertPanel` (page skin), page `/alerts`, worker `lib/alerts.ts` + `npm run check:alerts` (+ test `npm run test:alerts`).
- **Automatisation** : `lib/ingest.ts` (`runIngest`), `npm run worker` (boucle ingest+alertes /5min), ~24 skins suivis, espacement Steam 3,5 s. Tâche Windows possible (cf. §Automatisation).
- **Enrichissement catalogue** : `lib/enrich.ts` (dataset ByMykel) → image + rareté (couleurs) + collection ; filtres rareté/collection sur `/markets`, vignettes partout. Migration `supabase/02_catalog_enrichment.sql`.
- **Temps réel (Phase 8)** : Supabase Realtime sur `candles` → push live vers les charts (badge ● live), filtrage client. Migration `supabase/03_realtime.sql`, test `npm run test:realtime`.

### Arborescence
```
CS TRADING/
├─ context.md                ← CE document (au-dessus du code)
└─ web/                      ← app Next.js 16
   ├─ supabase/
   │  ├─ schema.sql          # schéma Postgres (Phase 4)
   │  ├─ 02_catalog_enrichment.sql  # colonnes image/rareté/collection + RPC facettes
   │  └─ 03_realtime.sql     # active Realtime sur candles
   ├─ .env.local.example     # gabarit de config Supabase
   ├─ scripts/
   │  ├─ ingest.ts           # one-shot ingestion (appelle lib/ingest)
   │  ├─ worker.ts           # boucle ingestion + alertes /5min (npm run worker)
   │  ├─ backfill.ts         # amorçage historique synthétique étiqueté
   │  ├─ catalog.ts          # construit le catalogue browsable depuis Skinport
   │  ├─ check-supabase.ts   # valide la config Supabase (npm run check:supabase)
   │  ├─ check-alerts.ts     # worker alertes (npm run check:alerts)
   │  ├─ test-alerts.ts      # smoke test déclenchement (npm run test:alerts)
   │  └─ loadenv.ts          # charge .env.local pour les scripts CLI
   └─ src/
      ├─ proxy.ts            # ex-middleware (Next 16) : refresh session Supabase
      ├─ lib/
      │  ├─ data/{source,skinport,steam}.ts   # adapters de sources
      │  ├─ store/{repository,supabase-repository}.ts  # store JSON local ↔ Supabase
      │  ├─ supabase/{config,server,client,admin}.ts   # clients Supabase
      │  ├─ auth.ts          # getCurrentUser() serveur
      │  ├─ alerts.ts        # checkAlerts() : prix vs seuils (worker)
      │  ├─ ingest.ts        # runIngest() : capture prix → snapshots + bougies
      │  ├─ enrich.ts        # dataset CS2 → image/rareté/collection (build catalogue)
      │  ├─ parse.ts, resolve.ts, candles.ts, indicators.ts, types.ts, skins.ts, money.ts
      ├─ components/{PriceChart,SiteHeader,SkinCard,Landing,GoldModel,WatchButton,AlertPanel,AlertsManager}.tsx
      └─ app/
         ├─ page.tsx (landing), layout.tsx, login/, watchlist/, alerts/
         ├─ markets/page.tsx, skin/[slug]/page.tsx
         └─ api/{skins/[slug]/candles,watchlist,alerts}/route.ts
```

### Lancer le projet
```bash
cd web
npm install            # déjà fait
npm run catalog        # construit le catalogue browsable (~11 300 skins) — à relancer pour rafraîchir
npm run backfill       # amorce l'historique synthétique (180 jours) — à lancer une fois
npm run ingest         # capture les prix réels (one-shot)
npm run worker         # ingestion + alertes en boucle toutes les 5 min (garder ouvert)
npm run dev            # http://localhost:3000
```

### Activer Supabase (Phase 4) — optionnel, l'app marche sans
Sans config Supabase, l'app tourne en **store JSON local + sans auth** (mode actuel).
Pour passer en Postgres + auth :
1. Créer un projet sur supabase.com.
2. Dans **SQL Editor**, exécuter `web/supabase/schema.sql`.
3. (Dev) Désactiver « Confirm email » dans Auth > Providers > Email, ou valider l'email.
4. Copier `web/.env.local.example` → `web/.env.local` et remplir URL + anon key + **service role** (Project Settings > API).
5. `npm run dev` (redémarrer). Puis `npm run catalog` + `npm run backfill` + `npm run ingest` pour peupler Postgres.
6. La bascule est automatique (`getRepository()` détecte l'env). `/login` devient fonctionnel, les charts sont gated.

### Automatisation (ingestion + alertes)
- **Simple** (garder un terminal ouvert) : `npm run worker` → ingestion + alertes toutes les 5 min.
- **Hands-off (Windows Task Scheduler)**, tâche par utilisateur (sans admin) :
  ```powershell
  $action  = New-ScheduledTaskAction -Execute "cmd.exe" -Argument '/c cd /d "C:\Users\sudot\Desktop\CS TRADING\web" && npm run ingest && npm run check:alerts'
  $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 5)
  Register-ScheduledTask -TaskName "CS SkinCharts" -Action $action -Trigger $trigger
  ```
- ⚠️ **Steam rate limit** : `priceoverview` ~20 req/min. L'ingestion espace les appels Steam (3,5 s) ;
  au-delà de ~20 skins suivis, attends-toi à des 429 (gérés, simplement ignorés). Skinport = 1 appel groupé, sans souci.
- ~24 skins suivis (`lib/skins.ts`) ont un historique réel ; le reste du catalogue est browsable sans historique.

### Déploiement (Vercel) — ✅ EN LIGNE : https://cs-trading-new.vercel.app/
Repo GitHub : `tiolgo/CS-TRADING` (app dans `web/`, Root Directory=web). Branché sur Supabase, catalogue enrichi servi.
Cron Vercel = **quotidien** (`0 3 * * *`, limite plan Hobby) → pour du 5 min : cron-job.org sur `/api/cron?key=<CRON_SECRET>`.
⚠️ Hobby = non-commercial : passer Pro (~20 $/mois) au lancement payant.
1. **GitHub** : créer un repo vide, puis depuis la racine du projet :
   `git branch -M main` · `git remote add origin <url>` · `git push -u origin main`
2. **Vercel** : New Project → importer le repo → **Root Directory = `web`** (l'app est dans le sous-dossier !).
3. **Variables d'env Vercel** (Project Settings → Environment Variables) : `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` (chaîne aléatoire forte).
4. **Supabase** : Authentication → URL Configuration → mettre l'URL Vercel comme *Site URL*.
5. **Cron** : `web/vercel.json` déclenche `/api/cron` toutes les 5 min (Skinport + alertes). Vercel envoie
   `Authorization: Bearer <CRON_SECRET>`. ⚠️ Sur le plan **Hobby**, la fréquence cron peut être limitée
   (≈ quotidienne) → pour du vrai 5 min, utiliser un cron externe gratuit (cron-job.org) sur
   `https://<app>.vercel.app/api/cron?key=<CRON_SECRET>`, ou garder `npm run worker` en local.
6. **Steam en prod** : le cron fait du **Skinport-only** (rapide). L'historique Steam se construit via le
   worker local (`npm run worker`) ou un environnement à long timeout (Steam = 3,5 s/skin, dépasse le serverless).

### Activer Stripe (Phase 6) — optionnel
Sans config Stripe, les boutons d'abonnement affichent « non configuré » (le reste marche).
1. Compte sur stripe.com (reste en **mode test**).
2. **Products** → créer 2 produits avec un **prix récurrent mensuel** (Tier 1, Tier 2) → copier les **Price IDs** (`price_…`).
3. **Developers → API keys** → copier la **Secret key** (`sk_test_…`).
4. **Developers → Webhooks → Add endpoint** :
   - URL : `https://<app>.vercel.app/api/stripe/webhook`
   - Events : `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
   - copier le **Signing secret** (`whsec_…`).
   - *(Local : `stripe listen --forward-to localhost:3000/api/stripe/webhook` donne un whsec de dev.)*
5. Exécuter `web/supabase/04_stripe.sql` dans Supabase.
6. Renseigner l'env (`.env.local` **et** Vercel) : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
   `STRIPE_PRICE_TIER1`, `STRIPE_PRICE_TIER2`, `NEXT_PUBLIC_SITE_URL` (= URL Vercel en prod).
7. Redéployer (Vercel) / redémarrer (`npm run dev`). Tester avec la carte **4242 4242 4242 4242** (date future, CVC quelconque).
⚠️ Vrais paiements = passer Stripe en **live** + Vercel **Pro** (Hobby = non-commercial).

### ⚠️ Spécifique Next.js 16 (≠ ton training data)
- `web/AGENTS.md` impose de **lire `web/node_modules/next/dist/docs/` avant de coder** du Next.
- `params` (pages **et** route handlers) est une **Promise** → toujours `await`.
- Route handlers **non cachés** par défaut ; ici `export const dynamic = "force-dynamic"`.
- lightweight-charts **v5** : `chart.addSeries(CandlestickSeries, …)` (plus `addCandlestickSeries()`).
- **`middleware` → `proxy`** : fichier `src/proxy.ts`, fonction exportée `proxy` (l'ancien nom est déprécié et lève une erreur si les deux coexistent).

### Prochaines étapes (rappel)
Phase 2 (catalogue complet + recherche serveur) → Phase 3 (RSI, Stochastique, Bollinger + timeframes) →
Phase 4 (auth Supabase) → … → Phase 7 (landing 3D) → Phase 8 (temps réel + adapters CSFloat/Steam supplémentaires).
Avant la prod : remplacer le store JSON par **Supabase** et planifier `ingest` (Vercel Cron / pg_cron).
