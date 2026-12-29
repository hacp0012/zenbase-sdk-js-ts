# SDK Node.js & Web (`@hacp0012/zenbase-sdk`)

Bienvenue dans la documentation officielle du package **`@hacp0012/zenbase-sdk`** — le client universel **Node.js**, **TypeScript** et **Web** pour la plateforme Backend-as-a-Service **Zenbase**.

Ce SDK est conçu sans dépendance externe lourde (basé sur l'API standard `fetch`) afin d'offrir une compatibilité native sur :
- **Environnements Serveurs & Runtimes JS** : Node.js (18+), Bun, Deno, Edge Workers
- **Frameworks Web Frontend & Fullstack** : React, Next.js, Vue, Nuxt, SvelteKit, Vite, Astro

---

## ⚡ Installation & Démarrage Rapide

### 1. Installation du package

Installez le package `@hacp0012/zenbase-sdk` dans votre projet :

```bash
# Avec npm
npm install @hacp0012/zenbase-sdk

# Avec pnpm
pnpm add @hacp0012/zenbase-sdk
```

### 2. Initialisation du client

```typescript
import { Zenbase } from '@hacp0012/zenbase-sdk';

const zb = new Zenbase({
  endpoint: process.env.ZENBASE_ENDPOINT ?? 'https://api.votre-domaine.com', // URL de votre instance Zenbase (via .env)
  apiKey: process.env.ZENBASE_API_KEY ?? 'zb_pub_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', // ou zb_sec_... côté serveur Node.js
});
```

### 3. Premier appel en 30 secondes

```typescript
// 1. Insérer un document JSON dans une collection NoSQL (créée à la volée)
const { data: todo, error } = await zb.collection('todos').create({
  title: 'Déployer mon application avec Zenbase',
  completed: false,
  priority: 'high',
});

// 2. Filtrer les documents avec SQLite JSON1
const highPriorityTodos = await zb
  .collection('todos')
  .where('completed', '==', false)
  .where('priority', '==', 'high')
  .orderBy('created_at', 'desc')
  .limit(10)
  .get();
```

---

## 🧭 Architecture du SDK

Le client `Zenbase` regroupe les **7 piliers** de votre backend au sein d'une interface fluide et intégralement typée en TypeScript :

| Module | Accès SDK | Rôle principal |
| :--- | :--- | :--- |
| **Database NoSQL, Relations & Transactions** | `zb.collection(name)` / `zb.database` / `zb.blob` | Collections JSON1 sans migration, schémas typés avec relations **`reference`** (dont `_users`) et **index SQLite (`indexed: true`)**, hydratation relationnelle **`.expand()`** (profondeur 2, respect RLS), agrégations serveur **`.groupBy().aggregate()`** (`count`, `sum`, `avg`, `min`, `max`), transactions atomiques multi-collections **`batch()` / `transaction()`**, filtres avancés, pagination et champs binaires `ZenbaseBlob`. |
| **Authentication** | `zb.auth` | Inscription/connexion Email & Mot de passe, **Email OTP** 6 chiffres, **SMS OTP** (téléphone E.164), récupération de mot de passe oublié (`forgotPassword`, `verifyPasswordReset`, `resetPassword`), changement de mot de passe (`updatePassword`), écouteurs temps réel (`onAuthStateChange`) et gestion de session. |
| **Cloud Storage & Images** | `zb.storage` | Téléversement (`File`, `Blob`, `Buffer`, `Uint8Array`) avec optimisation d'images optionnelle à l'upload, transformations à la volée (`getImageUrl`, `getImageSrcSet`, `downloadImage` WebP/JPEG/PNG/DPR), URLs publiques/téléchargement, suppression par lot (`deleteMany`) et suivi du quota (`getUsage`). |
| **Serverless Functions** | `zb.functions` | Découverte (`list` avec `runtime: 'js' | 'php'`) et exécution à la demande (`invoke` avec en-têtes personnalisés) de vos Web Functions JavaScript (Node.js) et PHP isolées avec mesure du temps d'exécution (`meta.duration_ms`). |
| **Realtime (WebSocket & SSE)** | `zb.realtime` / `zb.collection(name).subscribe(...)` | Événements DB temps réel filtrés (WebSocket multiplexé ou SSE lecture seule), salons **Presence** (`track`, `untrack`, `onPresence`) et messages éphémères **Broadcast** (`send`, `onBroadcast`, `broadcast`) avec reconnexion automatique. |
| **Notifications Push** | `zb.push` | Service push 100 % souverain et autonome : enregistrement d'appareil (`getToken` Web Push VAPID ou WS/SSE), gestion des topics (`subscribeToTopic`, `unsubscribeFromTopic`), écoute live & rejeu hors-ligne Store & Forward (`onMessage`, `getPendingMessages`, `ack`) et envoi serveur via clé dédiée `pushKey` (`zb_push_key_...`). |
| **SMS Push & Campagnes** | `zb.sms` | Envoi de SMS transactionnels et marketing, campagnes en masse asynchrones (`createCampaign`, `listCampaigns`, `cancelCampaign`) et gestion de la liste STOP/opt-out (`listSuppressions`, `addSuppression`, `removeSuppression`) côté serveur (`zb_sec_...`). |

---

## 🔗 Relations (`expand`), Agrégations & Transactions Atomiques

```typescript
// 1. Hydrater des relations `reference` jusqu'à 2 niveaux (zéro N+1, RLS appliqué)
const { data: orders } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .expand('customer_id', 'customer_id.company_id', 'owner_id')
  .orderBy('created_at', 'desc')
  .limit(20)
  .get();

// 2. Agrégations SQLite JSON1 côté serveur (count, sum, avg, min, max, groupBy)
const { data: revenueByCategory } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .groupBy('category')
  .orderBy('revenue', 'desc')
  .aggregate({
    orders: 'count',
    revenue: 'sum:total',
    avg_ticket: 'avg:total',
  });

// 3. Transaction atomique multi-collections (jusqu'à 100 opérations, rollback intégral)
const { data: tx } = await zb.database.transaction([
  { op: 'create', collection: 'orders', id: 'ord_42', data: { customer_id: 'cust_1', total: 199.9 } },
  { op: 'update', collection: 'products', id: 'prod_9', data: { stock: 12 } },
  { op: 'delete', collection: 'cart_items', id: 'cart_item_1' },
]);
```

---

## ⚡ Temps Réel & Notifications Push

### Realtime (`zb.realtime`)

```typescript
// 1. Écouter les mutations d'une collection en temps réel (avec filtre optionnel)
const unsubscribe = await zb
  .collection('todos')
  .where('completed', '==', false)
  .subscribe((event) => {
    console.log(event.event, event.record);
  });

// 2. Salons Presence & Broadcast
const room = zb.realtime.channel('presence:lobby');
room.onPresence('sync', (members) => console.log('En ligne :', members));
await room.subscribe({ state: { name: 'Alice', status: 'online' } });
```

### Notifications Push (`zb.push`)

```typescript
// Côté client : enregistrer l'appareil, s'abonner à un topic et écouter (live + hors-ligne)
const { data: device } = await zb.push.getToken({
  serviceWorkerPath: '/zenbase-sw.js',
  deviceName: 'Chrome Web',
});

await zb.push.subscribeToTopic('orders');

const stop = await zb.push.onMessage((msg) => {
  console.log(`[#${msg.seq}] ${msg.notification.title}`, msg.data);
});

// Côté serveur : envoyer une notification avec la clé Push dédiée (`zb_push_key_...`)
const pushClient = new Zenbase({
  endpoint: process.env.ZENBASE_ENDPOINT ?? 'https://api.votre-domaine.com',
  pushKey: process.env.ZENBASE_PUSH_KEY ?? 'zb_push_key_xxxxxxxxxxxxxxxxxxxx',
});

await pushClient.push.send({
  to: { topic: 'orders' },
  notification: {
    title: 'Commande confirmée',
    body: 'Votre commande #42 est prête.',
    click_action: '/orders/42',
  },
  data: { orderId: '42' },
  priority: 'high',
});
```

---

## 📚 Explorer la Documentation du SDK

La documentation détaillée est organisée par fonctionnalité dans le dossier `sdks/js-ts/docs/` de ce SDK :

1. **[Démarrage & Initialisation](./docs/getting-started.md)** : Installation, configuration navigateur (`zb_pub_...`) vs serveur Node.js (`zb_sec_...`), en-têtes dynamiques et gestion `{ data, error }`.
2. **[Base de données NoSQL](./docs/database.md)** : CRUD JSON1, filtres avancés, pagination, gestion de collections, schémas optionnels et champs binaires `ZenbaseBlob`.
3. **[Authentification](./docs/auth.md)** : Inscription/connexion Email & Mot de passe, OTP à 6 chiffres, changement de mot de passe et écouteurs `onAuthStateChange`.
4. **[Stockage de fichiers](./docs/storage.md)** : Upload navigateur & Node.js, dossiers logiques, téléchargement binaire, quotas et suppression par lot.
5. **[Web Functions PHP](./docs/functions.md)** : Découverte et invocation de vos fonctions PHP serverless isolées.
6. **[Notifications Push](./docs/push.md)** : Enregistrement Web Push VAPID & WS/SSE (`getToken`), topics, écoute live & Store & Forward (`onMessage`, `ack`) et envoi serveur via `pushKey`.
7. **[Référence API](./docs/reference.md)** : Dictionnaire technique exhaustif de toutes les classes, signatures de méthodes, options de configuration et interfaces TypeScript exportées.
