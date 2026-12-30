# Référence API Complète — SDK Node.js, TypeScript & Web (`@hacp0012/zenbase-sdk`)

> **Version couverte :** `@hacp0012/zenbase-sdk` (plateforme Zenbase `v1.32+`)
> **Runtimes supportés :** Node.js 18+ (WebSocket natif sur Node 22+, ou paquet `ws` sur Node 18–21), Bun, Deno, Cloudflare Workers / Edge, Navigateurs modernes (React, Next.js, Vue, Nuxt, SvelteKit, Astro, Vite).

Cette référence documente **l'intégralité des classes, méthodes, paramètres, options, types TypeScript, comportements de sécurité et exemples exécutables** exposés par `@hacp0012/zenbase-sdk`.

---

## Sommaire

1. [Installation, Initialisation & Client Racine (`Zenbase`)](#1-installation-initialisation--client-racine-zenbase)
2. [Contrat de Réponse, Erreurs & Codes HTTP](#2-contrat-de-réponse-erreurs--codes-http)
3. [Base de Données NoSQL, Relations, Agrégations & Transactions (`zb.database` / `zb.collection`)](#3-base-de-données-nosql-relations-agrégations--transactions)
   - [3.1 `DatabaseModule`](#31-databasemodule)
   - [3.2 `CollectionQueryBuilder<T>`](#32-collectionquerybuildert)
   - [3.3 Opérateurs de filtrage JSON1](#33-opérateurs-de-filtrage-json1)
   - [3.4 Relations (`reference`), Index SQLite (`indexed`) & Hydratation (`expand`)](#34-relations-reference-index-sqlite-indexed--hydratation-expand)
   - [3.5 Agrégations SQLite JSON1 (`groupBy`, `aggregate`, `sum`, `avg`, `min`, `max`)](#35-agrégations-sqlite-json1-groupby-aggregate-sum-avg-min-max)
   - [3.6 Transactions atomiques multi-collections (`batch` / `transaction`)](#36-transactions-atomiques-multi-collections-batch--transaction)
   - [3.7 Utilitaire Binaire `ZenbaseBlob` (`zb.blob`)](#37-utilitaire-binaire-zenbaseblob-zbblob)
4. [Authentification (`zb.auth`)](#4-authentification-zbauth)
   - [4.1 Email & Mot de passe](#41-email--mot-de-passe)
   - [4.2 Email OTP (sans mot de passe)](#42-email-otp-sans-mot-de-passe)
   - [4.3 SMS OTP (téléphone E.164)](#43-sms-otp-téléphone-e164)
   - [4.4 Mot de passe oublié & Réinitialisation](#44-mot-de-passe-oublié--réinitialisation)
   - [4.5 Session, Profil, État & Écouteurs](#45-session-profil-état--écouteurs)
5. [Stockage de Fichiers & Optimisation d'Images (`zb.storage`)](#5-stockage-de-fichiers--optimisation-dimages-zbstorage)
6. [Web Functions Serverless JS & PHP (`zb.functions`)](#6-web-functions-serverless-js--php-zbfunctions)
7. [Temps Réel WebSocket & SSE (`zb.realtime` & `RealtimeChannel`)](#7-temps-réel-websocket--sse-zbrealtime--realtimechannel)
8. [Notifications Push Souveraines (`zb.push`)](#8-notifications-push-souveraines-zbpush)
9. [SMS Transactionnels, Campagnes & Suppressions (`zb.sms`)](#9-sms-transactionnels-campagnes--suppressions-zbsms)
10. [Catalogue Complet des Types & Interfaces TypeScript Exportés](#10-catalogue-complet-des-types--interfaces-typescript-exportés)

---

## 1. Installation, Initialisation & Client Racine (`Zenbase`)

### Installation

```bash
npm install @hacp0012/zenbase-sdk
# ou
pnpm add @hacp0012/zenbase-sdk
```

### Exports principaux du package

```typescript
import Zenbase, {
  Zenbase as ZenbaseClient,
  BaaSClient, // Alias exact de Zenbase
  DatabaseModule,
  CollectionQueryBuilder,
  ZenbaseBlob,
  AuthModule,
  StorageModule,
  FunctionsModule,
  RealtimeModule,
  RealtimeChannel,
  PushModule,
  SmsModule,
  HttpClient,
} from '@hacp0012/zenbase-sdk';
```

### Constructeur `new Zenbase(config: ZenbaseConfig)`

| Option (`ZenbaseConfig`) | Type | Requis | Description |
| :--- | :--- | :---: | :--- |
| `endpoint` | `string` | **Oui** | URL racine de votre instance Zenbase (ex. `https://api.votre-domaine.com`). Le suffixe `/api/v1` est ajouté automatiquement s'il est absent. |
| `apiKey` | `string` | Requis* | Clé d'API de l'application (`zb_pub_...` côté navigateur/client, ou `zb_sec_...` exclusivement côté serveur Node.js). *Optionnelle uniquement si `pushKey` est fourni pour un client d'envoi Push dédié.* |
| `pushKey` | `string` | Non | Clé serveur Push dédiée (`zb_push_key_...`) pour envoyer des notifications Push depuis un backend sans exposer `zb_sec_...`. |
| `headers` | `Record<string, string>` | Non | En-têtes HTTP supplémentaires ajoutés à chaque requête sortante. |
| `fetch` | `typeof fetch` | Non | Implémentation personnalisée de `fetch` (tests unitaires, proxy Node.js, instrumentation). |
| `timeoutMs` | `number` | Non | Délai maximal en millisecondes avant annulation automatique de la requête (`AbortController`). |
| `webSocket` | `typeof WebSocket` | Non | Constructeur WebSocket personnalisé (utile sur Node.js 18–21 avec le paquet `ws`, ou en tests). |

### Sécurité des clés : Navigateur vs Serveur Node.js

| Type de clé | Préfixe | Où l'utiliser ? | Permissions |
| :--- | :--- | :--- | :--- |
| **Clé Publique** | `zb_pub_...` | Navigateur (React, Vue, Next.js client), apps mobiles | Soumise aux **règles de sécurité RLS** des collections et aux origines **CORS** configurées. |
| **Clé Secrète** | `zb_sec_...` | **Serveur Node.js / Bun / Deno uniquement** (jamais dans un bundle frontend !) | Accès administrateur complet : contourne les RLS, autorise `createCollection`, `setSchema`, `deleteCollection`, `zb.sms.*`, etc. |
| **Clé Push** | `zb_push_key_...` | **Serveur uniquement** | Restreinte exclusivement à l'envoi de notifications via `zb.push.send(...)`. |

### Exemples d'initialisation

```typescript
// 1. Navigateur / Frontend (clé publique)
import { Zenbase } from '@hacp0012/zenbase-sdk';

export const zb = new Zenbase({
  endpoint: import.meta.env.VITE_ZENBASE_ENDPOINT,
  apiKey: import.meta.env.VITE_ZENBASE_PUBLIC_KEY, // zb_pub_...
  timeoutMs: 15_000,
});
```

```typescript
// 2. Serveur Node.js (clé secrète + WebSocket sur Node < 22)
import { Zenbase } from '@hacp0012/zenbase-sdk';
import WebSocket from 'ws'; // Inutile sur Node.js 22+ où globalThis.WebSocket est natif

export const zbAdmin = new Zenbase({
  endpoint: process.env.ZENBASE_ENDPOINT!,
  apiKey: process.env.ZENBASE_SECRET_KEY!, // zb_sec_...
  timeoutMs: 10_000,
  webSocket: WebSocket as unknown as typeof globalThis.WebSocket,
});
```

```typescript
// 3. Micro-service d'envoi Push dédié (clé Push uniquement)
export const zbPush = new Zenbase({
  endpoint: process.env.ZENBASE_ENDPOINT!,
  pushKey: process.env.ZENBASE_PUSH_KEY!, // zb_push_key_...
});
```

### Propriétés et méthodes de l'instance `Zenbase`

| Membre | Type / Signature | Description |
| :--- | :--- | :--- |
| `zb.database` | `DatabaseModule` | Accès complet à la base de données NoSQL, collections, schémas et transactions `batch`/`transaction`. |
| `zb.auth` | `AuthModule` | Authentification (Password, Email OTP, SMS OTP, Password Reset, session, écouteurs). |
| `zb.storage` | `StorageModule` | Stockage de fichiers isolé, optimisation d'images à la volée et à l'upload, quotas. |
| `zb.functions` | `FunctionsModule` | Découverte et invocation de vos Web Functions JavaScript & PHP. |
| `zb.realtime` | `RealtimeModule` | Connexion WebSocket/SSE multiplexée, Presence et Broadcast. |
| `zb.push` | `PushModule` | Notifications Push souveraines (Web Push VAPID, WS/SSE, Store & Forward, Topics). |
| `zb.sms` | `SmsModule` | Envoi SMS transactionnels, campagnes asynchrones et liste STOP (serveur `zb_sec_...`). |
| `zb.blob` | `typeof ZenbaseBlob` | Utilitaire statique d'encodage/décodage de champs binaires `BLOB`. |
| `zb.collection<T>(name)` | `CollectionQueryBuilder<T>` | Raccourci direct pour `zb.database.collection<T>(name)`. |
| `zb.setHeader(key, value)` | `void` | Ajoute ou remplace un en-tête HTTP envoyé avec toutes les requêtes suivantes. |
| `zb.removeHeader(key)` | `void` | Supprime un en-tête HTTP personnalisé précédemment ajouté. |
| `zb.getEndpoint()` | `string` | Retourne l'URL complète de la passerelle API normalisée (se terminant par `/api/v1`). |

---

## 2. Contrat de Réponse, Erreurs & Codes HTTP

Toutes les méthodes HTTP du SDK suivent le contrat uniforme **`ZenbaseResponse<T>`** et ne lèvent pas d'exception sur erreur HTTP/métier (à l'exception de `realtime.connect()` / `subscribe()` / `push.onMessage()` qui ouvrent un transport persistant) :

```typescript
interface ZenbaseResponse<T> {
  data: T | null;
  error: string | null;
  meta?: Record<string, unknown>;
}
```

### Formes hybrides pratiques sur `get()` et `create()`

- `collection.get()` / `collection.select()` retourne `ZenbaseQueryResult<T>` : un véritable tableau `ZenbaseDocument<T>[]` enrichi des propriétés `.data` et `.error`. Vous pouvez donc écrire **au choix** :
  ```typescript
  const { data: orders, error } = await zb.collection<Order>('orders').get();
  // ou directement comme tableau :
  const ordersArray = await zb.collection<Order>('orders').get();
  console.log(ordersArray.length, ordersArray.error);
  ```
- `collection.create(doc)` retourne `ZenbaseDocument<T> & ZenbaseResponse<ZenbaseDocument<T>>` :
  ```typescript
  const { data, error } = await zb.collection<Order>('orders').create({ total: 49.9 });
  // ou accès direct à `created.id` :
  const created = await zb.collection<Order>('orders').create({ total: 49.9 });
  ```

### Codes HTTP courants retournés par la passerelle `/api/v1`

| Code HTTP | Signification typique |
| :---: | :--- |
| `200` / `201` | Succès (`error: null`). |
| `400` | Paramètres JSON ou filtres invalides (ex. champ `groupBy` manquant, opérateur non supporté). |
| `401` | Clé d'API invalide/absente ou jeton de session utilisateur expiré/révoqué. |
| `403` | Refus par une **règle de sécurité RLS** de collection, opération réservée à `zb_sec_...`, compte utilisateur bloqué, ou Web Function désactivée. |
| `404` | Document, collection, fichier ou Web Function introuvable. |
| `413` | Quota de stockage ou taille maximale de fichier/payload dépassé. |
| `422` | Erreur de validation (schéma de collection strict/champs requis, violation d'intégrité référentielle `reference`, mot de passe trop court, code OTP invalide). |
| `429` | Limite de débit (Rate Limiting) ou concurrence Web Function atteinte. |
| `500` / `504` | Erreur interne ou timeout d'exécution d'une Web Function. |

---

## 3. Base de Données NoSQL, Relations, Agrégations & Transactions

Zenbase isole chaque application dans sa propre base **SQLite JSON1**. Les collections sont schémas-libres par défaut, mais peuvent déclarer un **schéma typé**, des **relations `reference`** (vérifiées en base à chaque écriture), des **index d'expression partiels SQLite (`indexed: true`)**, et des **règles de sécurité RLS** par opération (`read`, `create`, `update`, `delete`).

### 3.1 `DatabaseModule`

Accessible via `zb.database`.

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `collection<T>` | `collection<T = Record<string, unknown>>(name: string)` | `CollectionQueryBuilder<T>` | Ouvre un constructeur de requêtes pour la collection `name`. |
| `from<T>` | `from<T = Record<string, unknown>>(name: string)` | `CollectionQueryBuilder<T>` | Alias de `collection<T>(name)`. |
| `listCollections` | `listCollections()` | `Promise<ZenbaseResponse<ZenbaseCollectionSummary[]>>` | Liste toutes les collections de l'app avec leur nombre de documents et leur schéma. |
| `createCollection` | `createCollection(name: string, schema?: ZenbaseCollectionSchema \| null)` | `Promise<ZenbaseResponse<{ name: string; schema: ZenbaseCollectionSchema \| null }>>` | Crée explicitement une collection avec un schéma optionnel (index SQLite créés automatiquement). |
| `deleteCollection` | `deleteCollection(name: string)` | `Promise<ZenbaseResponse<{ deleted: boolean; collection: string }>>` | Supprime définitivement la collection, ses documents et ses index associés. |
| `batch` | `batch(operations: ZenbaseBatchOperation[])` | `Promise<ZenbaseResponse<ZenbaseBatchResult>>` | Exécute jusqu'à **100 opérations** (`create`, `update`, `upsert`, `delete`) dans une **transaction SQLite atomique**. |
| `transaction` | `transaction(operations: ZenbaseBatchOperation[])` | `Promise<ZenbaseResponse<ZenbaseBatchResult>>` | Alias explicite de `batch(operations)`. |
| `blob` | `DatabaseModule.blob` (`typeof ZenbaseBlob`) | `typeof ZenbaseBlob` | Référence vers la classe utilitaire `ZenbaseBlob`. |

---

### 3.2 `CollectionQueryBuilder<T>`

Instancié via `zb.collection<T>('orders')` ou `zb.database.from<T>('orders')`. Les méthodes de construction retournent `this` (chaînage fluide).

#### Construction de requête (chaînables)

| Méthode | Signature | Description |
| :--- | :--- | :--- |
| `where` | `where(field: string, operator: FilterOperator, value?: unknown): this` | Ajoute un filtre JSON1. Accepte la forme courte à 2 arguments `where('active', true)` (équivalent à `'=='`). Supporte les chemins imbriqués (`'customer.country'`). |
| `whereIn` | `whereIn(field: string, values: unknown[]): this` | Raccourci pour `.where(field, 'in', values)`. |
| `whereContains` | `whereContains(field: string, value: string): this` | Raccourci pour `.where(field, 'contains', value)` (recherche de sous-chaîne). |
| `orderBy` | `orderBy(field: string, direction?: 'asc' \| 'desc'): this` | Trie sur un champ JSON ou une colonne système (`id`, `created_at`, `updated_at`). Défaut : `'asc'`. |
| `limit` | `limit(count: number): this` | Limite le nombre de résultats retournés (jusqu'à `1000`). |
| `offset` | `offset(count: number): this` | Ignore les `count` premiers résultats. |
| `expand` | `expand(...fields: Array<string \| string[]>): this` | Demande l'hydratation relationnelle de champs `reference` jusqu'à **2 niveaux de profondeur** (ex. `.expand('customer_id', 'customer_id.company_id')`). |
| `groupBy` | `groupBy(...fields: Array<string \| string[]>): this` | Définit jusqu'à **3 champs JSON de regroupement** pour `.aggregate(...)`. |

#### Lecture & Pagination (terminales)

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `get` | `get()` | `Promise<ZenbaseQueryResult<T>>` | Exécute la requête (`GET /collections/{name}/records`) avec filtres, tri, `limit`, `offset` et `expand`. |
| `select` | `select()` | `Promise<ZenbaseQueryResult<T>>` | Alias exact de `get()`. |
| `first` | `first()` | `Promise<ZenbaseResponse<ZenbaseDocument<T> \| null>>` | Retourne uniquement le premier document correspondant aux filtres/tri (force `limit=1`), ou `null`. |
| `count` | `count()` | `Promise<ZenbaseResponse<number>>` | Compte le nombre de documents correspondant aux `.where(...)` sans transférer le contenu des documents. |
| `exists` | `exists(id?: string)` | `Promise<ZenbaseResponse<boolean>>` | Si `id` est passé, vérifie l'existence de ce document ; sinon vérifie si au moins 1 document correspond aux `.where(...)`. |
| `paginate` | `paginate(options?: ZenbasePaginateOptions)` | `Promise<ZenbaseResponse<ZenbasePaginatedResult<T>>>` | Pagination serveur (`page`, `perPage`, `search`, `orderBy`, `direction`, `expand`). Retourne `{ items, total, page, per_page, last_page }`. |
| `find` | `find(id: string, options?: { expand?: string \| string[] })` | `Promise<ZenbaseResponse<ZenbaseDocument<T>>>` | Récupère un document unique par son UUID, avec hydratation `expand` optionnelle (cumule `.expand(...)` et `options.expand`). |

#### Agrégations SQLite JSON1 (terminales)

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `aggregate` | `aggregate(metrics: Record<string, ZenbaseAggregateMetricSpec>)` | `Promise<ZenbaseResponse<ZenbaseAggregateResult>>` | Exécute plusieurs métriques (`count`, `sum`, `avg`, `min`, `max`) côté SQLite, avec `.where(...)`, `.groupBy(...)`, `.orderBy(...)` et `.limit(...)`. |
| `sum` | `sum(field: string)` | `Promise<ZenbaseResponse<number>>` | Calcule la somme (`SUM`) d'un champ numérique (retourne `0` si aucun document ne correspond). |
| `avg` | `avg(field: string)` | `Promise<ZenbaseResponse<number \| null>>` | Calcule la moyenne (`AVG`) d'un champ numérique (`null` si aucun document). |
| `min` | `min<V = unknown>(field: string)` | `Promise<ZenbaseResponse<V \| null>>` | Retourne la valeur minimale (`MIN`) du champ sur les documents filtrés. |
| `max` | `max<V = unknown>(field: string)` | `Promise<ZenbaseResponse<V \| null>>` | Retourne la valeur maximale (`MAX`) du champ sur les documents filtrés. |

#### Écriture & Gestion de Collection (terminales)

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `create` | `create(document: T)` | `Promise<ZenbaseDocument<T> & ZenbaseResponse<ZenbaseDocument<T>>>` | Insère un nouveau document JSON (valide le schéma + références `reference` + RLS `create`). |
| `update` | `update(id: string, partialDocument: Partial<T>, replace?: boolean)` | `Promise<ZenbaseResponse<ZenbaseDocument<T>>>` | Fusionne (`PATCH`) `partialDocument` dans le document existant. Si `replace = true`, remplace intégralement le JSON. |
| `replace` | `replace(id: string, document: T)` | `Promise<ZenbaseResponse<ZenbaseDocument<T>>>` | Remplace intégralement le contenu JSON du document (équivalent à `update(id, document, true)`). |
| `upsert` | `upsert(id: string, document: T, replace?: boolean)` | `Promise<ZenbaseResponse<ZenbaseDocument<T>>>` | Met à jour le document `id` s'il existe, ou le crée avec cet identifiant sinon (`PUT` avec `_upsert: true`). |
| `delete` | `delete(id: string)` | `Promise<ZenbaseResponse<{ deleted: boolean; id: string }>>` | Supprime définitivement le document `id`. |
| `getSchema` | `getSchema()` | `Promise<ZenbaseResponse<{ collection: string; schema: ZenbaseCollectionSchema \| null }>>` | Lit le schéma optionnel de la collection (`null` si schema-less). |
| `setSchema` | `setSchema(schema: ZenbaseCollectionSchema \| null)` | `Promise<ZenbaseResponse<{ collection: string; schema: ZenbaseCollectionSchema \| null }>>` | Définit ou retire (`null`) le schéma de la collection et synchronise automatiquement les index SQLite `indexed: true`. |
| `subscribe` | `subscribe(callback, options?)` | `Promise<() => void>` | S'abonne en temps réel aux mutations de la collection en transmettant automatiquement les `.where(...)` déjà chaînés. Retourne la fonction `unsubscribe()`. |
| `deleteCollection` | `deleteCollection()` | `Promise<ZenbaseResponse<{ deleted: boolean; collection: string }>>` | Supprime la collection entière et tous ses documents. |

---

### 3.3 Opérateurs de filtrage JSON1

| Opérateur | Exemple | Comportement SQLite JSON1 |
| :---: | :--- | :--- |
| `'=='` / `'='` | `.where('status', '==', 'paid')` | Égalité exacte (chaîne, nombre, booléen, `null`). |
| `'!='` / `'<>'` | `.where('status', '!=', 'cancelled')` | Différence stricte. |
| `'>'` / `'>='` | `.where('total', '>=', 100)` | Comparaison numérique ou lexicographique (ISO-8601). |
| `'<'` / `'<='` | `.where('stock', '<', 5)` | Comparaison numérique ou lexicographique. |
| `'contains'` | `.whereContains('title', 'urgent')` | Sous-chaîne insensible à la casse (`LIKE '%val%'`). |
| `'like'` | `.where('sku', 'like', 'PRO-%')` | Motif SQL `LIKE` explicite (`%`, `_`). |
| `'in'` | `.whereIn('status', ['paid', 'shipped'])` | Appartenance à une liste de valeurs. |

> **Chemins imbriqués :** vous pouvez filtrer et trier sur des clés profondes avec la notation pointée : `.where('shipping.country', '==', 'CD')`.

---

### 3.4 Relations (`reference`), Index SQLite (`indexed`) & Hydratation (`expand`)

#### Déclarer un schéma relationnel, des index SQLite & des valeurs par défaut

- **Nommage des champs** : uniquement lettres (`a-z`, `A-Z`), chiffres (`0-9`) et `_` (`^[a-zA-Z0-9_]+$`, max 64 car.). Les noms système `id`, `collection`, `created_at` et `updated_at` sont réservés.
- **Relations (`type: 'reference'`)** : pointent vers une autre collection (ex. `'customers'`) ou vers la table spéciale **`'_users'`** (les utilisateurs authentifiés `auth_users` de l'application).
- **Index SQLite (`indexed: true`)** : crée automatiquement un **index d'expression partiel SQLite** (`CREATE INDEX ... ON documents (json_extract(data, '$.champ')) WHERE collection = '...'`) sur `string`, `number`, `boolean` et `reference` pour accélérer `.where()`, `.orderBy()`, `.expand()` et `.groupBy()`.
- **Valeurs par défaut optionnelles (`default`)** : supportées sur les champs de type **`string`**, **`number`** (y compris `0`), **`boolean`** (`true` / `false`), **`array`** et **`object`** (rejetées sur `blob` et `reference` ; le type de `default` est validé strictement lors de l'enregistrement du schéma). Lors d'un `create()`, toute valeur par défaut est appliquée automatiquement si le champ est omis ou vaut `null`.

```typescript
// Côté serveur Node.js (clé zb_sec_...)
await zbAdmin.database.createCollection('orders', {
  strict: true,
  fields: [
    {
      name: 'customer_id',
      type: 'reference',
      target_collection: 'customers',
      required: true,
      indexed: true, // Index SQLite JSON1 automatique
    },
    {
      name: 'owner_id',
      type: 'reference',
      target_collection: '_users', // Table des utilisateurs Auth de l'app
      required: true,
      indexed: true,
    },
    { name: 'status', type: 'string', required: true, indexed: true, default: 'pending' },
    { name: 'total', type: 'number', required: true },
    { name: 'items', type: 'array', required: false },
  ],
});
```

#### Garanties serveur & sécurité

1. **Intégrité référentielle stricte :** à chaque `create`, `update`, `upsert` ou `batch`, Zenbase vérifie que chaque UUID dans un champ `reference` existe réellement dans `target_collection` (ou dans `auth_users` pour `_users`). En cas d'UUID inexistant, le serveur renvoie **HTTP `422`**.
2. **Hydratation `expand` sans requête N+1 :** Zenbase regroupe tous les UUID référencés et charge les documents liés en une seule requête SQL par niveau (jusqu'à **2 niveaux** : `'customer_id'`, `'customer_id.company_id'`).
3. **Sécurité RLS sur les relations :** avec une clé publique `zb_pub_...`, si l'utilisateur courant n'est pas autorisé par la règle RLS `read` de la collection cible, la relation est résolue à `null` (aucune fuite de données).
4. **Projection sécurisée `_users` :** l'expansion d'une référence vers `_users` retourne uniquement les champs publics sûrs (`id`, `name`, `email`, `phone`, `auth_method`, `is_blocked`, `created_at`) — jamais `password_hash` ni les jetons de session.

```typescript
interface Order {
  customer_id: string;
  owner_id: string;
  status: string;
  total: number;
}

// Requête avec hydratation multi-niveaux (profondeur 2)
const { data: orders, error } = await zb
  .collection<Order>('orders')
  .where('status', '==', 'paid')
  .expand('customer_id', 'customer_id.company_id', 'owner_id')
  .orderBy('created_at', 'desc')
  .limit(20)
  .get();

for (const order of orders ?? []) {
  const customer = order.expand?.customer_id as Record<string, any> | null;
  const company = customer?.expand?.company_id as Record<string, any> | null;
  const owner = order.expand?.owner_id as Record<string, any> | null;
  console.log(order.id, customer?.name, company?.name, owner?.email);
}

// Expansion sur find() et paginate()
const { data: single } = await zb
  .collection<Order>('orders')
  .find('ord_uuid', { expand: ['customer_id', 'owner_id'] });

const { data: page } = await zb.collection<Order>('orders').paginate({
  page: 1,
  perPage: 25,
  expand: 'customer_id',
});
```

---

### 3.5 Agrégations SQLite JSON1 (`groupBy`, `aggregate`, `sum`, `avg`, `min`, `max`)

Exécutées directement par le moteur SQLite JSON1 côté serveur (en respectant les règles RLS `read` et les `.where(...)` chaînés).

#### Syntaxes des métriques (`ZenbaseAggregateMetricSpec`)

| Forme courte (`string`) | Forme objet (`{ fn, field }`) | Fonction SQL |
| :--- | :--- | :--- |
| `'count'` ou `'count:*'` | `{ fn: 'count' }` | `COUNT(*)` |
| `'count:field'` | `{ fn: 'count', field: 'field' }` | `COUNT(json_extract(...))` |
| `'sum:total'` | `{ fn: 'sum', field: 'total' }` | `SUM(CAST(json_extract(...) AS REAL))` |
| `'avg:rating'` | `{ fn: 'avg', field: 'rating' }` | `AVG(CAST(json_extract(...) AS REAL))` |
| `'min:price'` | `{ fn: 'min', field: 'price' }` | `MIN(json_extract(...))` |
| `'max:price'` | `{ fn: 'max', field: 'price' }` | `MAX(json_extract(...))` |

#### Exemples complets

```typescript
// 1. Raccourcis scalaires simples
const { data: totalRevenue } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .sum('total');

const { data: averageBasket } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .avg('total');

const { data: lowestOrder } = await zb.collection('orders').min<number>('total');
const { data: highestOrder } = await zb.collection('orders').max<number>('total');

// 2. Agrégation globale multi-métriques (sans groupBy)
const { data: kpis } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .aggregate({
    orders_count: 'count',
    revenue: 'sum:total',
    avg_ticket: { fn: 'avg', field: 'total' },
    max_order: 'max:total',
  });
// kpis = { collection: 'orders', grouped: false, result: { orders_count: 142, revenue: 18450.5, ... }, groups: [] }

// 3. Agrégation groupée par un ou plusieurs champs (max 3 champs groupBy)
const { data: byCategory } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .groupBy('category', 'currency')
  .orderBy('revenue', 'desc') // Tri possible sur le nom d'une métrique ou d'un champ groupBy
  .limit(10)
  .aggregate({
    count: 'count',
    revenue: 'sum:total',
    avg_price: 'avg:total',
  });

for (const row of byCategory?.groups ?? []) {
  console.log(row.group.category, row.group.currency, row.metrics.revenue, row.metrics.count);
}
```

---

### 3.6 Transactions atomiques multi-collections (`batch` / `transaction`)

Permet d'exécuter de **1 à 100 opérations** (`create`, `update`, `upsert`, `delete`) à travers **une ou plusieurs collections** dans une unique transaction SQLite `BEGIN ... COMMIT`.

- **Atomicité totale :** si la 15ᵉ opération échoue (règle RLS refusée, champ requis manquant, référence `reference` inexistante, document introuvable sur `update`/`delete`), **les 14 premières sont annulées (`ROLLBACK`)**.
- **RLS par opération :** avec `zb_pub_...`, chaque opération est évaluée contre la règle RLS correspondante (`create`, `update`, `delete`) de sa collection cible.
- **Événements Realtime post-commit :** les événements `record.created` / `record.updated` / `record.deleted` ne sont diffusés sur WebSocket/SSE qu'après le `COMMIT` réussi.

```typescript
const { data, error } = await zb.database.transaction([
  {
    op: 'create',
    collection: 'orders',
    id: 'ord_2026_0001', // Optionnel : permet de référencer cet ID dans les opérations suivantes du même batch !
    data: {
      customer_id: 'cust_42',
      total: 250,
      status: 'confirmed',
    },
  },
  {
    op: 'create',
    collection: 'order_items',
    data: {
      order_id: 'ord_2026_0001', // Intégrité référentielle validée dans la transaction !
      product_id: 'prod_99',
      qty: 2,
      unit_price: 125,
    },
  },
  {
    op: 'update',
    collection: 'products',
    id: 'prod_99',
    data: { stock: 18 },
    replace: false, // false = fusion partielle (défaut), true = remplacement complet
  },
  {
    op: 'upsert',
    collection: 'customer_stats',
    id: 'cust_42',
    data: { last_order_id: 'ord_2026_0001' },
  },
  {
    op: 'delete',
    collection: 'cart_items',
    id: 'cart_item_7',
  },
]);

if (!error && data?.committed) {
  console.log(`${data.count} opérations validées atomiquement.`);
  console.log(data.results[0].record);
}
```

---

### 3.7 Utilitaire Binaire `ZenbaseBlob` (`zb.blob`)

Permet d'embarquer des petits contenus binaires (signatures, miniatures, certificats, petits JSON compressés) directement dans un champ de type `'blob'` d'un document JSON. Pour les fichiers volumineux (> 256 Ko), utilisez `zb.storage`.

| Méthode statique | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `fromBase64` | `fromBase64(base64OrDataUrl: string, mimeType?: string, name?: string \| null)` | `ZenbaseBlobValue` | Construit un `ZenbaseBlobValue` depuis du Base64 brut ou une Data URL. |
| `fromUint8Array` | `fromUint8Array(bytes: Uint8Array \| ArrayBuffer, mimeType?: string, name?: string \| null)` | `ZenbaseBlobValue` | Encode des octets (`Uint8Array`, `ArrayBuffer` ou `Buffer` Node.js). |
| `fromText` | `fromText(text: string, mimeType?: string, name?: string \| null)` | `ZenbaseBlobValue` | Encode une chaîne UTF-8 en BLOB. |
| `fromBlob` | `fromBlob(blob: Blob, name?: string \| null)` | `Promise<ZenbaseBlobValue>` | Convertit un objet `File` ou `Blob` Web/Node en `ZenbaseBlobValue`. |
| `isBlob` | `isBlob(value: unknown)` | `value is ZenbaseBlobValue` | Type guard TypeScript vérifiant si une valeur est un champ BLOB Zenbase. |
| `toUint8Array` | `toUint8Array(blob: ZenbaseBlobValue)` | `Uint8Array` | Décode le BLOB en tableau d'octets. |
| `toText` | `toText(blob: ZenbaseBlobValue)` | `string` | Décode le BLOB en chaîne UTF-8. |
| `toDataUrl` | `toDataUrl(blob: ZenbaseBlobValue)` | `string` | Génère une Data URL (`data:<mime>;base64,...`) prête pour `<img src="...">`. |

---

## 4. Authentification (`zb.auth`)

Accessible via `zb.auth`. Lorsqu'une authentification réussit (`signUp`, `signInWithPassword`, `verifyOtp`, `verifySmsOtp`, `resetPassword` avec `signIn: true`), le SDK stocke automatiquement le jeton Bearer en mémoire et l'injecte dans l'en-tête `X-Zenbase-User-Token` de toutes les requêtes suivantes (Database, Storage, Functions, Realtime, Push).

### 4.1 Email & Mot de passe

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `signUp` | `signUp(credentials: { email: string; password: string; name?: string })` | `Promise<ZenbaseAuthSession>` | Crée un utilisateur dans `auth_users` et ouvre immédiatement une session (`SIGNED_UP`). |
| `signInWithPassword` | `signInWithPassword(credentials: { email: string; password: string })` | `Promise<ZenbaseAuthSession>` | Authentifie par email + mot de passe (`SIGNED_IN`). |
| `signIn` | `signIn(credentials: { email: string; password: string })` | `Promise<ZenbaseAuthSession>` | Alias de `signInWithPassword`. |

### 4.2 Email OTP (sans mot de passe)

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `sendOtp` | `sendOtp(params: { email: string })` | `Promise<ZenbaseOtpDispatchResult>` | Envoie un code OTP à 6 chiffres par e-mail (valide 10 min). Crée le compte au besoin lors de la vérification. |
| `verifyOtp` | `verifyOtp(params: { email: string; code: string })` | `Promise<ZenbaseAuthSession>` | Valide le code 6 chiffres et ouvre une session (`SIGNED_IN`). |

### 4.3 SMS OTP (téléphone E.164)

Requiert l'activation d'Auth SMS OTP et un Sender ID SMS approuvé sur l'application.

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `sendSmsOtp` | `sendSmsOtp(params: { phone: string })` | `Promise<ZenbaseSmsOtpDispatchResult>` | Envoie un code OTP numérique par SMS au numéro E.164 (ex. `'+243823783066'`). Retourne `expires_at`, `code_length`, `resend_after_seconds`, `sender_id`, `encoding`, `segments`, `credits_charged`. |
| `verifySmsOtp` | `verifySmsOtp(params: { phone: string; code: string; name?: string })` | `Promise<ZenbaseAuthSession>` | Vérifie le code SMS, marque `phone_verified_at` et ouvre une session (`SIGNED_IN`). |

### 4.4 Mot de passe oublié & Réinitialisation

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `forgotPassword` | `forgotPassword(email: string, options?: ZenbaseForgotPasswordOptions)` | `Promise<ZenbaseForgotPasswordResult>` | Déclenche l'envoi d'un e-mail contenant un code 6 chiffres (valide 15 min) et, si `redirectUrl` est passé (et autorisé en CORS), un lien cliquable `?token=...&email=...`. Réponse neutre anti-énumération (`sent: true`). |
| `verifyPasswordReset` | `verifyPasswordReset(params: ZenbaseVerifyPasswordResetParams)` | `Promise<ZenbaseVerifyPasswordResetResult>` | Vérifie sans consommer qu'un couple `{ email, code }` ou un `{ token }` de lien est valide. |
| `resetPassword` | `resetPassword(params: ZenbaseResetPasswordParams)` | `Promise<ZenbaseResetPasswordResult>` | Applique `newPassword`, révoque toutes les anciennes sessions et, si `signIn !== false` (défaut `true`), ouvre automatiquement une nouvelle session (`SIGNED_IN`). |

### 4.5 Session, Profil, État & Écouteurs

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `getUser` | `getUser()` | `Promise<ZenbaseResponse<ZenbaseUser>>` | Récupère le profil à jour de l'utilisateur connecté depuis le serveur (`GET /auth/me`) et émet `USER_UPDATED`. |
| `updatePassword` | `updatePassword(params: { currentPassword?: string; newPassword: string })` | `Promise<ZenbaseResponse<ZenbaseUser>>` | Modifie le mot de passe du compte connecté (`POST /auth/password`). `currentPassword` est requis si le compte a déjà un mot de passe. |
| `signOut` | `signOut()` | `Promise<ZenbaseResponse<{ signed_out: boolean }>>` | Révoque le jeton actif côté serveur (`POST /auth/signout`), nettoie la session locale et émet `SIGNED_OUT`. |
| `clearSession` | `clearSession()` | `void` | Efface le jeton et l'utilisateur en mémoire **sans appel réseau**, et émet `SIGNED_OUT`. |
| `isAuthenticated` | `isAuthenticated()` | `boolean` | Indique si un jeton de session utilisateur est présent en mémoire. |
| `getToken` | `getToken()` | `string \| null` | Retourne le jeton Bearer utilisateur actif en mémoire (utile pour le persister dans `localStorage` ou un cookie `HttpOnly`). |
| `setToken` | `setToken(token: string \| null)` | `void` | Restaure manuellement un jeton persisté (ou efface avec `null`) et émet `TOKEN_CHANGED`. |
| `getCachedUser` | `getCachedUser()` | `ZenbaseUser \| null` | Retourne le dernier profil `ZenbaseUser` mis en cache sans appel réseau. |
| `onAuthStateChange` | `onAuthStateChange(callback: ZenbaseAuthStateChangeCallback)` | `() => void` | S'abonne aux événements `'SIGNED_UP'`, `'SIGNED_IN'`, `'SIGNED_OUT'`, `'TOKEN_CHANGED'`, `'USER_UPDATED'`. Retourne la fonction de désabonnement. |

```typescript
// Persistance de session côté navigateur + réinitialisation de mot de passe
const unsubscribe = zb.auth.onAuthStateChange((event, { token, user }) => {
  if (token) {
    localStorage.setItem('zb_token', token);
  } else {
    localStorage.removeItem('zb_token');
  }
  console.log('[Auth]', event, user?.email);
});

// Restauration au démarrage de l'app
const saved = localStorage.getItem('zb_token');
if (saved) {
  zb.auth.setToken(saved);
  const { error } = await zb.auth.getUser();
  if (error) {
    zb.auth.clearSession();
  }
}

// Flux Mot de passe oublié par code 6 chiffres
await zb.auth.forgotPassword('alice@exemple.com');
const check = await zb.auth.verifyPasswordReset({ email: 'alice@exemple.com', code: '482910' });
if (check.valid) {
  const res = await zb.auth.resetPassword({
    email: 'alice@exemple.com',
    code: '482910',
    newPassword: 'NouveauMotDePasse#2026',
    signIn: true,
  });
  console.log('Réinitialisé et connecté :', res.user?.email);
}
```

---

## 5. Stockage de Fichiers & Optimisation d'Images (`zb.storage`)

Accessible via `zb.storage`. Stockage isolé par application avec contrôle de quota (`HTTP 413` si dépassé) et moteur intégré de transformation/compression d'images (WebP/JPEG/PNG, redimensionnement, recadrage `cover`/`inside`/`contain`/`fill`, `dpr` Retina et mise en cache disque côté serveur).

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `upload` | `upload(file: File \| Blob \| ArrayBuffer \| Uint8Array, options?: { folder?: string; filename?: string; mimeType?: string; optimize?: boolean \| ZenbaseUploadOptimizeOptions })` | `Promise<ZenbaseUploadResult>` | Téléverse un fichier (navigateur ou Node.js). Si `optimize` est défini (`true` ou options `{ maxWidth, maxHeight, quality, format, fit, scale }`), le serveur optimise l'image avant enregistrement. |
| `list` | `list(options?: { folder?: string })` | `Promise<ZenbaseResponse<ZenbaseStoredFile[]>>` | Liste les fichiers de l'application, optionnellement filtrés par dossier logique (ex. `'/avatars'`). |
| `getUsage` | `getUsage()` | `Promise<ZenbaseResponse<ZenbaseStorageUsage>>` | Retourne l'espace utilisé par l'app, l'espace global du propriétaire et le quota restant. |
| `getPublicUrl` | `getPublicUrl(fileId: string)` | `string` | Construit l'URL publique directe `/api/v1/storage/files/{fileId}`. |
| `getImageUrl` | `getImageUrl(fileIdOrUrl: string, options?: ZenbaseImageTransformOptions)` | `string` | Construit l'URL d'une image optimisée à la volée (`w`, `h`, `scale`, `dpr`, `fit`, `q`, `format`, `download`). Accepte un `fileId` ou une URL Zenbase existante. |
| `getImageSrcSet` | `getImageSrcSet(fileIdOrUrl: string, widths: number[], options?: Omit<ZenbaseImageTransformOptions, 'width'>)` | `string` | Génère automatiquement un attribut HTML `srcSet` responsive (ex. `"...?w=400 400w, ...?w=800 800w"`). |
| `downloadImage` | `downloadImage(fileIdOrUrl: string, options?: ZenbaseImageTransformOptions)` | `Promise<ZenbaseResponse<{ blob: Blob; contentType: string; url: string }>>` | Télécharge le binaire d'une image transformée côté serveur. |
| `getDownloadUrl` | `getDownloadUrl(fileId: string)` | `string` | Construit l'URL de téléchargement forcé (`?download=1`, en-tête `Content-Disposition: attachment`). |
| `download` | `download(fileId: string)` | `Promise<ZenbaseResponse<{ blob: Blob; contentType: string }>>` | Télécharge le fichier brut en tant que `Blob`. |
| `delete` | `delete(fileIdOrPath: string)` | `Promise<ZenbaseResponse<{ deleted: boolean }>>` | Supprime un fichier par UUID, chemin relatif ou nom original. |
| `deleteMany` | `deleteMany(files: string[])` | `Promise<ZenbaseResponse<ZenbaseBatchDeleteResult>>` | Supprime une liste de fichiers et retourne `{ deleted: string[], failed: Array<{ file, error }> }`. |

```typescript
// Upload Node.js avec optimisation WebP automatique à l'écriture
import { readFile } from 'node:fs/promises';

const buffer = await readFile('./hero.png');
const uploaded = await zbAdmin.storage.upload(buffer, {
  folder: '/covers',
  filename: 'hero.png',
  mimeType: 'image/png',
  optimize: { maxWidth: 1600, quality: 82, format: 'webp' },
});

if (uploaded.data) {
  // URL miniature carrée 200x200 Retina 2x
  const avatarUrl = zb.storage.getImageUrl(uploaded.data.id, {
    width: 200,
    height: 200,
    fit: 'cover',
    dpr: 2,
    quality: 80,
    format: 'auto',
  });

  // Attribut srcSet responsive pour <img>
  const srcSet = zb.storage.getImageSrcSet(uploaded.data.id, [400, 800, 1200], {
    format: 'auto',
    quality: 80,
  });
  console.log(avatarUrl, srcSet);
}
```

---

## 6. Web Functions Serverless JS & PHP (`zb.functions`)

Accessible via `zb.functions`. Invoque vos fonctions métier JavaScript (`node:worker_threads`) ou PHP 8.5 déployées sur votre application. Si un utilisateur est connecté via `zb.auth`, son jeton de session est automatiquement transmis afin d'alimenter `context.auth` dans la fonction.

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `list` | `list()` | `Promise<ZenbaseResponse<ZenbaseFunctionSummary[]>>` | Liste les Web Functions actives (`name`, `runtime: 'js' \| 'php'`, `description`, `is_active`, `created_at`, `updated_at`). |
| `invoke` | `invoke<TResponse = unknown, TPayload = Record<string, unknown>>(functionName: string, payload?: TPayload, options?: ZenbaseInvokeOptions)` | `Promise<ZenbaseResponse<TResponse>>` | Exécute la fonction (`POST /functions/{name}/invoke`) avec `payload` JSON et `options.headers`. `meta.duration_ms` contient le temps d'exécution serveur. |

```typescript
interface CheckoutResponse {
  order_id: string;
  payment_url: string;
}

const { data, error, meta } = await zb.functions.invoke<CheckoutResponse>(
  'create-checkout',
  { cart_id: 'cart_42', coupon: 'WELCOME10' },
  { headers: { 'X-Idempotency-Key': 'idem-98765' } },
);

if (!error && data) {
  console.log(`Commande ${data.order_id} créée en ${meta?.duration_ms} ms`);
}
```

---

## 7. Temps Réel WebSocket & SSE (`zb.realtime` & `RealtimeChannel`)

Accessible via `zb.realtime` (ou via le raccourci `zb.collection(name).subscribe(...)`).
Le module obtient automatiquement un **ticket signé HMAC-SHA256 court terme** auprès de Laravel (`POST /api/v1/realtime/token`), ouvre une connexion WebSocket multiplexée vers le sidecar Realtime Node.js, et gère la **reconnexion automatique avec backoff exponentiel** (1 s → 30 s) et la ré-inscription transparente à tous les canaux actifs.

### Types de canaux

- **`db:<collection>`** ou **`db:<collection>:<record_id>`** : mutations SQLite (`record.created`, `record.updated`, `record.deleted`, `collection.deleted`) avec filtrage serveur compatible `.where(...)` et respect des règles RLS.
- **`presence:<room>`** : suivi en temps réel des membres connectés dans un salon (`presence.sync`, `presence.join`, `presence.update`, `presence.leave`).
- **`broadcast:<room>`** : messagerie éphémère à très faible latence entre clients (curseurs, indicateurs "est en train d'écrire", signaux WebRTC, etc.).

### Méthodes de `RealtimeModule` (`zb.realtime`)

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `getStatus` | `getStatus()` | `ZenbaseRealtimeStatus` | Retourne l'état courant (`'disconnected'`, `'connecting'`, `'connected'`, `'reconnecting'`, `'error'`). |
| `onStatusChange` | `onStatusChange(callback: (status: ZenbaseRealtimeStatus) => void)` | `() => void` | Écoute les transitions d'état de la connexion WebSocket. Retourne `unsubscribe()`. |
| `requestToken` | `requestToken(pushToken?: string \| null)` | `Promise<ZenbaseResponse<ZenbaseRealtimeTokenResponse>>` | Demande un ticket Realtime court terme (`token`, `ws_url`, `sse_url`, `expires_at`, `capabilities`). |
| `connect` | `connect()` | `Promise<void>` | Ouvre (ou réutilise) la connexion WebSocket multiplexée. |
| `disconnect` | `disconnect()` | `void` | Ferme proprement la connexion WebSocket, vide les canaux et stoppe la reconnexion automatique. |
| `channel` | `channel(name: string)` | `RealtimeChannel` | Crée ou récupère une instance de canal multiplexé (`db:...`, `presence:...`, `broadcast:...`). |
| `subscribeCollection` | `subscribeCollection<T>(collection: string, callback: (event: ZenbaseRealtimeDbEvent<T>) => void, options?: ZenbaseRealtimeSubscribeOptions)` | `Promise<() => void>` | S'abonne aux mutations d'une collection via WebSocket (défaut) ou SSE (`transport: 'sse'`), avec filtres, `recordId` et `events` optionnels. |
| `subscribeSse` | `subscribeSse<T>(channels: string[], callback: (event: ZenbaseRealtimeDbEvent<T>) => void, filters?: QueryFilter[])` | `Promise<() => void>` | Ouvre un flux SSE lecture seule (utilise `EventSource` dans le navigateur ou `fetch` streaming en Node.js/Edge). |
| `broadcast` | `broadcast(channel: string, event: string, payload?: Record<string, unknown>)` | `Promise<ZenbaseResponse<{ published: boolean; channel: string; event: string }>>` | Publie un événement Broadcast via la passerelle REST Laravel **sans ouvrir de WebSocket** (idéal depuis un script Node.js ponctuel ou un webhook). |
| `setPushToken` | `setPushToken(token: string \| null)` | `void` | Associe un token Push `zb_push_...` aux prochains tickets Realtime (appelé automatiquement par `zb.push`). |

### Méthodes de `RealtimeChannel`

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `onDb<T>` | `onDb<T>(event: ZenbaseRealtimeDbEventName \| '*', callback: (payload: ZenbaseRealtimeDbEvent<T>) => void)` | `this` | Enregistre un écouteur DB sur un événement spécifique ou `'*'`. |
| `onBroadcast<T>` | `onBroadcast<T>(event: string \| '*', callback: (payload: ZenbaseRealtimeBroadcastEvent<T>) => void)` | `this` | Enregistre un écouteur Broadcast sur un nom d'événement ou `'*'`. |
| `onPresence<S>` | `onPresence<S>(event: 'sync' \| 'join' \| 'update' \| 'leave' \| '*', callback: (payload: ZenbaseRealtimePresenceEvent<S>) => void)` | `this` | Enregistre un écouteur Presence (`sync`, `join`, `update`, `leave` ou `'*'`). |
| `subscribe` | `subscribe(options?: { recordId?: string \| null; filters?: QueryFilter[]; state?: Record<string, unknown> })` | `Promise<this>` | Ouvre la connexion WebSocket si besoin et souscrit au canal (`state` définit l'état Presence initial). |
| `unsubscribe` | `unsubscribe()` | `void` | Désabonne le canal côté serveur et libère ses écouteurs locaux. |
| `track` | `track(state: Record<string, unknown>)` | `this` | Met à jour l'état Presence de ce client dans `presence:<room>`. |
| `untrack` | `untrack()` | `this` | Retire ce client du salon Presence sans fermer le WebSocket. |
| `send` | `send(event: string, payload?: Record<string, unknown>, options?: { self?: boolean })` | `this` | Envoie un message Broadcast aux membres du salon (`self: true` pour recevoir aussi son propre événement). |

```typescript
// 1. Écoute DB filtrée (hérite automatiquement des .where())
const stopOrders = await zb
  .collection('orders')
  .where('status', '==', 'pending')
  .subscribe(
    (ev) => {
      console.log(ev.event, ev.record_id, ev.record);
    },
    { events: ['record.created', 'record.updated'] },
  );

// 2. Salon Presence + Broadcast
const presence = zb.realtime.channel('presence:doc-42');
presence
  .onPresence('sync', (e) => console.log('Membres :', e.members))
  .onPresence('join', (e) => console.log('Rejoint :', e.member?.state));
await presence.subscribe({ state: { name: 'Alice', cursor: { x: 0, y: 0 } } });

// Mise à jour d'état Presence
presence.track({ name: 'Alice', cursor: { x: 120, y: 340 } });

// Broadcast éphémère
const chat = zb.realtime.channel('broadcast:room-1');
chat.onBroadcast('typing', (e) => console.log(`${e.payload.user} écrit...`));
await chat.subscribe();
chat.send('typing', { user: 'Alice' });

// Nettoyage
stopOrders();
presence.unsubscribe();
chat.unsubscribe();
```

---

## 8. Notifications Push Souveraines (`zb.push`)

Accessible via `zb.push`. Service de notifications Push **100 % autonome** (aucune dépendance obligatoire à Firebase/FCM) supportant Web Push VAPID (navigateurs + Service Worker), WebSocket/SSE live, UnifiedPush et **Store & Forward** hors-ligne avec numéros de séquence (`seq`) et accusés de réception (`ack`).

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `getConfig` | `getConfig()` | `Promise<ZenbaseResponse<ZenbasePushConfigResponse>>` | Lit la configuration publique Push de l'app (`enabled`, `vapid_public_key`, `capabilities`). |
| `getToken` | `getToken(options?: ZenbasePushGetTokenOptions)` | `Promise<ZenbaseResponse<ZenbasePushDevice>>` | Enregistre (ou rafraîchit) l'appareil et retourne son jeton souverain `zb_push_...`. Sur navigateur en mode `'auto'` ou `'web'`, souscrit automatiquement au Service Worker VAPID (et bascule sur `'ws'` si indisponible). |
| `getCurrentToken` | `getCurrentToken()` | `string \| null` | Retourne le jeton appareil `zb_push_...` actif en mémoire. |
| `setCurrentToken` | `setCurrentToken(token: string \| null)` | `void` | Restaure manuellement un jeton `zb_push_...` persisté et le lie à `zb.realtime`. |
| `subscribeToTopic` | `subscribeToTopic(topic: string, deviceToken?: string)` | `Promise<ZenbaseResponse<{ token: string; topics: string[] }>>` | Abonne l'appareil à un topic (ex. `'orders'`, `'promotions'`). |
| `unsubscribeFromTopic` | `unsubscribeFromTopic(topic: string, deviceToken?: string)` | `Promise<ZenbaseResponse<{ token: string; topics: string[] }>>` | Désabonne l'appareil d'un topic. |
| `getPendingMessages` | `getPendingMessages(options?: { token?: string; sinceSeq?: number; limit?: number })` | `Promise<ZenbaseResponse<ZenbasePushMessage[]>>` | Récupère manuellement les notifications en attente (Store & Forward) reçues hors-ligne. |
| `ack` | `ack(params: { messageIds?: string[]; upToSeq?: number; token?: string })` | `Promise<ZenbaseResponse<{ acked: number; last_seq_acked: number }>>` | Acquitte les notifications reçues pour faire avancer `last_seq_acked`. |
| `onMessage` | `onMessage(callback: (msg: ZenbasePushMessage) => void, options?: { token?: string; autoAck?: boolean; replayPending?: boolean })` | `Promise<() => void>` | Ouvre le canal `push:<token>`, écoute aussi les messages du Service Worker (`ZENBASE_PUSH_RECEIVED`), rejoue les messages manqués (`replayPending: true` par défaut) et acquitte automatiquement (`autoAck: true` par défaut). Retourne `unsubscribe()`. |
| `send` | `send(options: ZenbasePushSendOptions)` | `Promise<ZenbaseResponse<ZenbasePushSendReport>>` | **Côté serveur uniquement** (requiert `pushKey: 'zb_push_key_...'` ou `apiKey: 'zb_sec_...'`). Envoie une notification à un `token`, `tokens[]`, `topic`, `user_id` ou `{ all: true }`. |
| `unregister` | `unregister(deviceToken?: string)` | `Promise<ZenbaseResponse<{ deleted: boolean; token: string }>>` | Supprime l'appareil côté serveur et réinitialise le jeton local. |

```typescript
// Côté serveur Node.js : cibler un utilisateur, un topic ou une liste de tokens
const { data: report, error } = await zbPush.push.send({
  to: { user_id: 'usr_uuid_42' },
  notification: {
    title: 'Paiement confirmé',
    body: 'Votre facture #2026-88 est disponible.',
    icon: '/icons/receipt.png',
    click_action: '/invoices/2026-88',
  },
  data: { invoice_id: '2026-88', amount: 149.9 },
  ttl: 86_400, // Durée de rétention Store & Forward en secondes
  priority: 'high',
});
```

---

## 9. SMS Transactionnels, Campagnes & Suppressions (`zb.sms`)

Accessible via `zb.sms`. **Réservé strictement aux environnements serveurs Node.js avec une clé secrète (`zb_sec_...`)** et un **Sender ID approuvé** sur votre application Zenbase.

| Méthode | Signature | Retour | Description |
| :--- | :--- | :--- | :--- |
| `send` | `send(options: ZenbaseSmsSendOptions)` | `Promise<ZenbaseResponse<ZenbaseSmsSendReport>>` | Envoie un SMS transactionnel ou marketing à un numéro (`phone`), une liste (`phones`), un utilisateur (`user_id`), plusieurs (`user_ids`) ou tous (`all_users: true`). |
| `createCampaign` | `createCampaign(options: ZenbaseSmsCampaignOptions)` | `Promise<ZenbaseResponse<ZenbaseSmsCampaign \| Record<string, unknown>>>` | Crée (ou simule avec `dry_run: true`) une campagne SMS en masse asynchrone, avec planification `scheduled_at` optionnelle. |
| `listCampaigns` | `listCampaigns()` | `Promise<ZenbaseResponse<ZenbaseSmsCampaign[]>>` | Liste les campagnes SMS de l'application. |
| `getCampaign` | `getCampaign(campaignId: string)` | `Promise<ZenbaseResponse<ZenbaseSmsCampaign>>` | Consulte le détail et les compteurs d'avancement d'une campagne. |
| `cancelCampaign` | `cancelCampaign(campaignId: string)` | `Promise<ZenbaseResponse<ZenbaseSmsCampaign>>` | Annule une campagne planifiée ou en cours (les crédits non consommés sont remboursés). |
| `listSuppressions` | `listSuppressions()` | `Promise<ZenbaseResponse<ZenbaseSmsSuppression[]>>` | Liste les numéros présents dans la liste STOP / opt-out de l'application. |
| `addSuppression` | `addSuppression(phone: string, reason?: string)` | `Promise<ZenbaseResponse<ZenbaseSmsSuppression>>` | Ajoute un numéro à la liste d'exclusion STOP. |
| `removeSuppression` | `removeSuppression(phone: string)` | `Promise<ZenbaseResponse<{ deleted: boolean; phone: string }>>` | Retire un numéro de la liste d'exclusion STOP. |

```typescript
// Côté serveur Node.js (zb_sec_...)
const { data: sent, error } = await zbAdmin.sms.send({
  to: { phone: '+243823783066' },
  message: 'Votre colis #ZEN-402 est en cours de livraison.',
  purpose: 'transactional',
  auto_sanitize_gsm: true,
});

// Estimation de coût sans envoi réel (dry_run: true)
const { data: estimate } = await zbAdmin.sms.createCampaign({
  name: 'Promo Rentrée',
  to: { all_users: true },
  message: 'Profitez de -20% cette semaine sur notre boutique !',
  purpose: 'marketing',
  dry_run: true,
});
```

---

## 10. Catalogue Complet des Types & Interfaces TypeScript Exportés

Toutes les interfaces et unions suivantes sont directement importables depuis `@hacp0012/zenbase-sdk`.

### Configuration & Réponses

```typescript
export interface ZenbaseConfig {
  endpoint: string;
  apiKey?: string;
  pushKey?: string;
  headers?: Record<string, string>;
  fetch?: typeof fetch;
  timeoutMs?: number;
  webSocket?: typeof WebSocket;
}

export interface ZenbaseResponse<T> {
  data: T | null;
  error: string | null;
  meta?: Record<string, unknown>;
}
```

### Base de données, Schémas, Relations, Agrégations & Batch

```typescript
export type FilterOperator =
  | '==' | '=' | '!=' | '<>' | '>' | '>=' | '<' | '<=' | 'contains' | 'like' | 'in';

export interface QueryFilter {
  field: string;
  operator: FilterOperator;
  value: unknown;
}

export type ZenbaseDocument<T = Record<string, unknown>> = T & {
  id: string;
  collection: string;
  data: T;
  expand?: Record<string, ZenbaseDocument | Record<string, unknown> | null>;
  created_at: string;
  updated_at: string;
};

export type ZenbaseQueryResult<T = Record<string, unknown>> = Array<ZenbaseDocument<T>> & {
  data: Array<ZenbaseDocument<T>>;
  error: string | null;
};

export interface ZenbasePaginatedResult<T = Record<string, unknown>> {
  items: Array<ZenbaseDocument<T>>;
  total: number;
  page: number;
  per_page: number;
  last_page: number;
}

export interface ZenbasePaginateOptions {
  page?: number;
  perPage?: number;
  search?: string;
  orderBy?: string;
  direction?: 'asc' | 'desc';
  expand?: string | string[];
}

export type ZenbaseFieldType =
  | 'string' | 'number' | 'boolean' | 'object' | 'array' | 'blob' | 'reference';

export interface ZenbaseSchemaField {
  name: string;
  type: ZenbaseFieldType;
  required?: boolean;
  indexed?: boolean;
  target_collection?: string | null;
  default?: unknown;
  description?: string | null;
}

export interface ZenbaseCollectionSchema {
  strict?: boolean;
  fields: ZenbaseSchemaField[];
}

export interface ZenbaseCollectionSummary {
  name: string;
  count: number;
  schema: ZenbaseCollectionSchema | null;
  created_at: string | null;
}

export type ZenbaseAggregateFunction = 'count' | 'sum' | 'avg' | 'min' | 'max';

export type ZenbaseAggregateMetricSpec =
  | string
  | { fn: ZenbaseAggregateFunction; field?: string | null };

export interface ZenbaseAggregateGroup {
  group: Record<string, unknown>;
  metrics: Record<string, unknown>;
}

export interface ZenbaseAggregateResult {
  collection: string;
  grouped: boolean;
  result: Record<string, unknown> | null;
  groups: ZenbaseAggregateGroup[];
}

export type ZenbaseBatchOperation =
  | { op: 'create'; collection: string; data: Record<string, unknown>; id?: string }
  | { op: 'update'; collection: string; id: string; data: Record<string, unknown>; replace?: boolean }
  | { op: 'upsert'; collection: string; id: string; data: Record<string, unknown>; replace?: boolean }
  | { op: 'delete'; collection: string; id: string };

export interface ZenbaseBatchItemResult {
  index: number;
  op: 'create' | 'update' | 'upsert' | 'delete';
  collection: string;
  id: string;
  record: ZenbaseDocument | null;
  deleted?: boolean;
}

export interface ZenbaseBatchResult {
  committed: boolean;
  count: number;
  results: ZenbaseBatchItemResult[];
}

export interface ZenbaseBlobValue {
  __type: 'blob';
  mime_type: string;
  name?: string | null;
  size: number;
  data: string;
}
```

### Authentification

```typescript
export interface ZenbaseUser {
  id: string;
  name?: string | null;
  email: string | null;
  phone?: string | null;
  phone_verified_at?: string | null;
  auth_method: 'password' | 'otp' | 'otp_sms' | string;
  is_blocked: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ZenbaseAuthSession {
  user: ZenbaseUser | null;
  token: string | null;
  data: { user: ZenbaseUser; token: string } | null;
  error: string | null;
}

export type ZenbaseAuthEvent =
  | 'SIGNED_UP' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_CHANGED' | 'USER_UPDATED';

export type ZenbaseAuthStateChangeCallback = (
  event: ZenbaseAuthEvent,
  session: { user: ZenbaseUser | null; token: string | null },
) => void;

export interface ZenbaseOtpDispatchResult {
  email: string | null;
  expires_at: string | null;
  data: { email: string; expires_at: string } | null;
  error: string | null;
}

export interface ZenbaseSmsOtpDispatchResult {
  phone: string | null;
  expires_at: string | null;
  code_length: number | null;
  resend_after_seconds: number | null;
  sender_id: string | null;
  encoding: 'GSM-7' | 'UCS-2' | null;
  segments: number | null;
  credits_charged: number | null;
  data: {
    phone: string;
    expires_at: string;
    code_length: number;
    resend_after_seconds: number;
    sender_id: string;
    encoding: 'GSM-7' | 'UCS-2';
    segments: number;
    credits_charged: number;
  } | null;
  error: string | null;
}

export interface ZenbaseForgotPasswordOptions {
  redirectUrl?: string;
}

export interface ZenbaseForgotPasswordResult {
  sent: boolean;
  expires_in_minutes: number | null;
  data: { sent: boolean; expires_in_minutes: number } | null;
  error: string | null;
}

export interface ZenbaseVerifyPasswordResetParams {
  email?: string;
  code?: string;
  token?: string;
}

export interface ZenbaseVerifyPasswordResetResult {
  valid: boolean;
  email: string | null;
  expires_at: string | null;
  data: { valid: boolean; email: string; expires_at: string | null } | null;
  error: string | null;
}

export interface ZenbaseResetPasswordParams {
  email?: string;
  code?: string;
  token?: string;
  newPassword: string;
  signIn?: boolean;
}

export interface ZenbaseResetPasswordResult {
  reset: boolean;
  user: ZenbaseUser | null;
  token: string | null;
  data: { reset: boolean; user: ZenbaseUser; token: string | null } | null;
  error: string | null;
}
```

### Stockage, Optimisation d'Images & Web Functions

```typescript
export interface ZenbaseStoredFile {
  id: string;
  url: string;
  fileUrl: string;
  path: string;
  folder: string;
  original_name: string;
  size: number;
  mime_type: string;
  created_at: string;
}

export interface ZenbaseUploadResult {
  url: string | null;
  fileUrl: string | null;
  data: ZenbaseStoredFile | null;
  error: string | null;
}

export interface ZenbaseStorageUsage {
  app_bytes: number;
  app_files_count: number;
  user_used_bytes: number;
  max_storage_mb: number | null;
  max_storage_bytes: number | null;
  remaining_bytes: number | null;
}

export interface ZenbaseBatchDeleteResult {
  deleted: string[];
  failed: Array<{ file: string; error: string }>;
}

export type ZenbaseImageFit = 'inside' | 'cover' | 'contain' | 'fill';
export type ZenbaseImageFormat = 'auto' | 'webp' | 'jpeg' | 'png' | 'original';

export interface ZenbaseImageTransformOptions {
  width?: number;
  height?: number;
  scale?: number;
  dpr?: number;
  fit?: ZenbaseImageFit;
  quality?: number;
  format?: ZenbaseImageFormat;
  download?: boolean;
}

export interface ZenbaseUploadOptimizeOptions {
  width?: number;
  maxWidth?: number;
  height?: number;
  maxHeight?: number;
  scale?: number;
  fit?: ZenbaseImageFit;
  quality?: number;
  format?: ZenbaseImageFormat;
}

export type ZenbaseFunctionRuntime = 'js' | 'php';

export interface ZenbaseFunctionSummary {
  name: string;
  runtime?: ZenbaseFunctionRuntime;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface ZenbaseInvokeOptions {
  headers?: Record<string, string>;
}
```

### Realtime, Push & SMS

```typescript
export type ZenbaseRealtimeStatus =
  | 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export type ZenbaseRealtimeDbEventName =
  | 'record.created' | 'record.updated' | 'record.deleted' | 'collection.deleted';

export interface ZenbaseRealtimeTokenResponse {
  token: string;
  ws_url: string;
  sse_url: string;
  expires_at: string;
  ttl_seconds: number;
  capabilities: { db: boolean; presence: boolean; broadcast: boolean };
}

export interface ZenbaseRealtimeDbEvent<T = Record<string, unknown>> {
  type: 'db';
  channel: string;
  event: ZenbaseRealtimeDbEventName;
  collection: string;
  record_id: string | null;
  record: ZenbaseDocument<T> | null;
  timestamp: string;
}

export interface ZenbaseRealtimeBroadcastEvent<T = Record<string, unknown>> {
  type: 'broadcast';
  channel: string;
  event: string;
  payload: T;
  sender: { connection_id: string; user_id: string | null };
  timestamp: string;
}

export interface ZenbaseRealtimePresenceMember<S = Record<string, unknown>> {
  key: string;
  connection_id: string;
  user: { id: string; email: string; name: string | null } | null;
  state: S;
  joined_at: string;
}

export interface ZenbaseRealtimePresenceEvent<S = Record<string, unknown>> {
  type: 'presence.sync' | 'presence.join' | 'presence.update' | 'presence.leave';
  channel: string;
  members?: Array<ZenbaseRealtimePresenceMember<S>>;
  member?: ZenbaseRealtimePresenceMember<S>;
  timestamp?: string;
}

export interface ZenbaseRealtimeSubscribeOptions {
  recordId?: string | null;
  filters?: QueryFilter[];
  events?: ZenbaseRealtimeDbEventName[];
  transport?: 'ws' | 'sse';
}

export interface ZenbasePushConfigResponse {
  enabled: boolean;
  vapid_public_key: string | null;
  require_auth_to_register?: boolean;
  capabilities: { web_push: boolean; ws_push: boolean; unifiedpush: boolean };
}

export interface ZenbasePushDevice {
  device_id: string;
  token: string;
  platform: 'web' | 'ws' | 'sse' | 'android' | 'desktop' | 'unifiedpush' | string;
  device_name: string | null;
  user_id: string | null;
  topics: string[];
  last_seq_acked: number;
  unifiedpush_endpoint: string | null;
}

export interface ZenbasePushNotificationPayload {
  title?: string | null;
  body?: string | null;
  icon?: string | null;
  click_action?: string | null;
}

export interface ZenbasePushMessage {
  id: string;
  seq: number;
  notification: ZenbasePushNotificationPayload;
  data: Record<string, unknown>;
  priority?: 'normal' | 'high' | string;
  timestamp?: string;
}

export interface ZenbasePushGetTokenOptions {
  transport?: 'auto' | 'web' | 'ws' | 'sse' | 'desktop' | 'unifiedpush';
  serviceWorkerPath?: string;
  deviceName?: string;
  existingToken?: string;
  metadata?: Record<string, unknown>;
}

export interface ZenbasePushSendOptions {
  to:
    | { token: string }
    | { tokens: string[] }
    | { topic: string }
    | { user_id: string }
    | { all: true };
  notification?: ZenbasePushNotificationPayload;
  data?: Record<string, unknown>;
  ttl?: number;
  priority?: 'normal' | 'high';
}

export interface ZenbasePushSendReport {
  batch_id: string;
  targeted: number;
  delivered_live: number;
  dispatched_webpush: number;
  queued: number;
  failed: number;
  pruned_devices: number;
}

export interface ZenbaseSmsTarget {
  phone?: string;
  phones?: string[];
  user_id?: string;
  user_ids?: string[];
  all_users?: boolean;
}

export interface ZenbaseSmsSendOptions {
  to: ZenbaseSmsTarget;
  message: string;
  purpose?: 'transactional' | 'marketing';
  auto_sanitize_gsm?: boolean;
  allow_multi_segment?: boolean;
  campaign_name?: string;
  scheduled_at?: string;
}

export interface ZenbaseSmsSendReport {
  queued: boolean;
  sender_id?: string;
  purpose?: 'transactional' | 'marketing' | string;
  sms_type?: string;
  targeted?: number;
  sent?: number;
  failed?: number;
  skipped?: number;
  credits_charged?: number;
  results?: Array<{
    phone: string;
    status: string;
    encoding: string;
    segments: number;
    credits_charged: number;
    error: string | null;
  }>;
  campaign?: ZenbaseSmsCampaign;
}

export interface ZenbaseSmsCampaignOptions {
  name: string;
  to: ZenbaseSmsTarget;
  message: string;
  purpose?: 'transactional' | 'marketing';
  auto_sanitize_gsm?: boolean;
  allow_multi_segment?: boolean;
  scheduled_at?: string;
  dry_run?: boolean;
}

export interface ZenbaseSmsCampaign {
  id: string;
  app_id: string;
  name: string;
  purpose: 'transactional' | 'marketing' | string;
  sms_type: string;
  sender_id: string;
  message_template: string;
  auto_sanitize_gsm: boolean;
  allow_multi_segment: boolean;
  status: string;
  recipients_count: number;
  sent_count: number;
  failed_count: number;
  skipped_count: number;
  credits_charged: number;
  credits_refunded: number;
  scheduled_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  error_message: string | null;
  created_at: string | null;
}

export interface ZenbaseSmsSuppression {
  id: string;
  phone: string;
  reason: string | null;
  created_at: string | null;
}
