# Base de Données NoSQL, Relations, Agrégations & Transactions (`zb.collection` / `zb.database`)

Chaque application Zenbase dispose de sa propre base de données **SQLite isolée** exploitant les fonctions natives **JSON1**. Les collections sont prêtes à l'emploi sans migration, tout en vous offrant les garanties d'une base structurée dès que votre projet grandit : **schémas typés**, **relations `reference` vérifiées**, **index SQLite JSON1 (`indexed: true`)**, **hydratation `expand`**, **agrégations serveur** (`sum`, `avg`, `min`, `max`, `count`, `groupBy`) et **transactions atomiques multi-collections** (`batch` / `transaction`).

---

## 1. Créer, Lire, Mettre à jour et Supprimer (CRUD)

```typescript
interface Product {
  name: string;
  price: number;
  category: string;
  inStock: boolean;
  tags?: string[];
}

// 1. Créer un document (la collection est créée automatiquement si elle n'existe pas)
const { data: created, error } = await zb.collection<Product>('products').create({
  name: 'Clavier Mécanique Zen',
  price: 129.9,
  category: 'hardware',
  inStock: true,
  tags: ['usb-c', 'rgb'],
});

// 2. Récupérer par UUID
const { data: product } = await zb.collection<Product>('products').find(created!.id);

// 3. Mise à jour partielle (PATCH : fusionne les champs)
const { data: updated } = await zb.collection<Product>('products').update(created!.id, {
  price: 119.9,
});

// 4. Remplacement intégral (PUT/PATCH avec replace=true)
await zb.collection<Product>('products').replace(created!.id, {
  name: 'Clavier Mécanique Zen v2',
  price: 139.9,
  category: 'hardware',
  inStock: true,
});

// 5. Upsert (met à jour si l'ID existe, crée sinon)
await zb.collection<Product>('products').upsert('prod-clavier-01', {
  name: 'Clavier Mécanique Zen v2',
  price: 139.9,
  category: 'hardware',
  inStock: true,
});

// 6. Supprimer
await zb.collection('products').delete(created!.id);
```

---

## 2. Filtres avancés, Tri, Comptage et Pagination

```typescript
// Filtrage chaîné + tri + pagination
const { data: products, error } = await zb
  .collection<Product>('products')
  .where('inStock', '==', true)
  .where('price', '<=', 200)
  .whereIn('category', ['hardware', 'accessories'])
  .whereContains('name', 'Clavier')
  .orderBy('price', 'asc')
  .limit(20)
  .offset(0)
  .get();

// Premier élément uniquement
const { data: cheapest } = await zb
  .collection<Product>('products')
  .where('inStock', '==', true)
  .orderBy('price', 'asc')
  .first();

// Comptage & existence sans transférer les documents
const { data: count } = await zb.collection('products').where('inStock', '==', true).count();
const { data: hasAny } = await zb.collection('products').where('category', '==', 'hardware').exists();
const { data: existsById } = await zb.collection('products').exists('prod-clavier-01');

// Pagination serveur complète avec recherche plein-texte
const { data: page } = await zb.collection<Product>('products').paginate({
  page: 1,
  perPage: 25,
  search: 'Clavier',
  orderBy: 'created_at',
  direction: 'desc',
});
// page = { items, total, page, per_page, last_page }
```

### Opérateurs acceptés dans `.where()`

`'=='`, `'='`, `'!='`, `'<>'`, `'>'`, `'>='`, `'<'`, `'<='`, `'contains'`, `'like'`, `'in'` (plus la forme courte à 2 arguments `where('inStock', true)`). Les chemins JSON imbriqués (`where('meta.vendor', '==', 'Zen')`) sont supportés nativement.

---

## 3. Schémas typés, Relations (`reference`) & Index SQLite (`indexed`)

Vous pouvez activer un schéma optionnel sur n'importe quelle collection via `setSchema()` ou `createCollection()` (ou visuellement dans le Dashboard via le **Table Editor** et le **Visualiseur de Schéma**).

Types supportés : `'string'`, `'number'`, `'boolean'`, `'object'`, `'array'`, `'blob'`, **`'reference'`**.

- **`type: 'reference'`** avec **`target_collection`**: crée une relation typée vers une autre collection (ex. `'customers'`) ou vers **`'_users'`** (la table `auth_users` de votre application). Zenbase vérifie automatiquement l'existence de l'UUID cible à chaque écriture (HTTP `422` en cas de référence invalide).
- **`indexed: true`**: crée automatiquement un **index d'expression partiel SQLite** sur ce champ (`string`, `number`, `boolean`, `reference`) pour accélérer vos filtres `.where()`, tris `.orderBy()`, jointures `.expand()` et `.groupBy()`.
- **`default` (valeur par défaut optionnelle)**: supportée sur **`string`**, **`number`** (y compris `0`), **`boolean`** (`true`/`false`), **`array`** et **`object`** (rejetée sur `blob` et `reference`, avec validation stricte du type). Appliquée automatiquement à chaque `create()` lorsque le champ est omis ou vaut `null`.
- **Règles de nommage des champs**: uniquement lettres `a-z`, `A-Z`, chiffres `0-9` et `_` (`^[a-zA-Z0-9_]+$`, max 64 car.). Les noms système `id`, `collection`, `created_at` et `updated_at` sont réservés.
- **`strict: true`**: rejette tout champ inconnu non déclaré dans `fields`.

```typescript
// Côté serveur Node.js (zb_sec_...)
await zbAdmin.database.createCollection('orders', {
  strict: true,
  fields: [
    {
      name: 'customer_id',
      type: 'reference',
      target_collection: 'customers',
      required: true,
      indexed: true,
    },
    {
      name: 'author_id',
      type: 'reference',
      target_collection: '_users',
      required: true,
      indexed: true,
    },
    { name: 'status', type: 'string', required: true, indexed: true, default: 'pending' },
    { name: 'total', type: 'number', required: true },
  ],
});

// Consulter ou retirer un schéma
const { data: schemaRes } = await zbAdmin.collection('orders').getSchema();
// await zbAdmin.collection('orders').setSchema(null); // Retour au mode schema-less
```

---

## 4. Hydratation Relationnelle (`.expand()`)

Évitez les requêtes N+1 côté client : utilisez `.expand(...)` sur `.get()`, `.first()`, `.find()` ou `.paginate()` pour hydrater automatiquement les champs `reference` dans `document.expand`, jusqu'à **2 niveaux de profondeur** (`customer_id.company_id`).

```typescript
// Hydrate customer_id (niveau 1), customer_id.company_id (niveau 2) et author_id (_users)
const { data: orders } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .expand('customer_id', 'customer_id.company_id', 'author_id')
  .orderBy('created_at', 'desc')
  .limit(20)
  .get();

for (const order of orders ?? []) {
  const customer = order.expand?.customer_id as Record<string, any> | null;
  const company = customer?.expand?.company_id as Record<string, any> | null;
  const author = order.expand?.author_id as Record<string, any> | null;
  console.log(order.id, customer?.name, company?.name, author?.email);
}

// Sur find() et paginate()
const { data: order } = await zb
  .collection('orders')
  .find('ord_uuid', { expand: ['customer_id', 'author_id'] });

const { data: page } = await zb.collection('orders').paginate({
  page: 1,
  perPage: 20,
  expand: 'customer_id',
});
```

> **Sécurité intégrée :** avec une clé publique `zb_pub_...`, Zenbase applique les **règles RLS `read`** de chaque collection cible avant d'hydrater (les enregistrements non autorisés retournent `null`). Les références vers `_users` n'exposent jamais `password_hash` ni les jetons de session.

---

## 5. Agrégations Serveur SQLite JSON1 (`groupBy`, `aggregate`, `sum`, `avg`, `min`, `max`)

Calculez des tableaux de bord, KPIs et totaux directement côté serveur SQLite sans télécharger tous les documents en mémoire :

```typescript
// 1. Raccourcis scalaires
const { data: revenue } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .sum('total');

const { data: avgOrder } = await zb.collection('orders').where('status', '==', 'paid').avg('total');
const { data: minPrice } = await zb.collection('products').min<number>('price');
const { data: maxPrice } = await zb.collection('products').max<number>('price');

// 2. Agrégation multi-métriques globale
const { data: summary } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .aggregate({
    orders_count: 'count',
    total_revenue: 'sum:total',
    avg_ticket: { fn: 'avg', field: 'total' },
    biggest_order: 'max:total',
  });
console.log(summary?.result);

// 3. Agrégation groupée (jusqu'à 3 champs dans groupBy)
const { data: breakdown } = await zb
  .collection('orders')
  .where('status', '==', 'paid')
  .groupBy('status', 'country')
  .orderBy('revenue', 'desc')
  .limit(10)
  .aggregate({
    count: 'count',
    revenue: 'sum:total',
    average: 'avg:total',
  });

for (const row of breakdown?.groups ?? []) {
  console.log(row.group.country, row.metrics.revenue, row.metrics.count);
}
```

---

## 6. Transactions Atomiques Multi-Collections (`batch` / `transaction`)

Exécutez jusqu'à **100 opérations** (`create`, `update`, `upsert`, `delete`) à travers plusieurs collections dans une unique transaction SQLite. En cas d'erreur (validation de schéma, référence introuvable ou règle RLS refusée), **toutes les opérations sont annulées** (`ROLLBACK`).

```typescript
const { data, error } = await zb.database.transaction([
  {
    op: 'create',
    collection: 'orders',
    id: 'ord_2026_001',
    data: { customer_id: 'cust_42', total: 199.9, status: 'confirmed' },
  },
  {
    op: 'create',
    collection: 'order_items',
    data: { order_id: 'ord_2026_001', product_id: 'prod_1', qty: 1, price: 199.9 },
  },
  {
    op: 'update',
    collection: 'products',
    id: 'prod_1',
    data: { stock: 9 },
  },
  {
    op: 'delete',
    collection: 'cart_items',
    id: 'cart_item_1',
  },
]);

if (error) {
  console.error('Transaction annulée (rollback complet) :', error);
} else {
  console.log(`Committed: ${data?.committed}, opérations: ${data?.count}`);
}
```

---

## 7. Abonnement Temps Réel sur une Collection (`.subscribe()`)

Écoutez les créations, mises à jour et suppressions en temps réel avec les filtres `.where(...)` déjà chaînés :

```typescript
const unsubscribe = await zb
  .collection('orders')
  .where('status', '==', 'pending')
  .subscribe((event) => {
    console.log(event.event, event.record_id, event.record);
  });

// Plus tard, pour couper l'écoute :
unsubscribe();
```

---

## 8. Champs Binaires `ZenbaseBlob`

Pour stocker de petits contenus binaires (signatures, miniatures, certificats) directement dans un document JSON :

```typescript
import { ZenbaseBlob } from '@hacp0012/zenbase-sdk';

const signatureBlob = ZenbaseBlob.fromText('Signature client #42', 'text/plain', 'sig.txt');

const { data: doc } = await zb.collection('contracts').create({
  client: 'Alice',
  signature: signatureBlob,
});

if (doc && ZenbaseBlob.isBlob(doc.signature)) {
  console.log('Contenu décodé :', ZenbaseBlob.toText(doc.signature));
  console.log('Data URL :', ZenbaseBlob.toDataUrl(doc.signature));
}
```

---

## 9. Gestion des Collections

```typescript
// Lister toutes les collections et leur schéma
const { data: collections } = await zb.database.listCollections();

// Supprimer une collection entière (zb_sec_...)
await zbAdmin.database.deleteCollection('temporary_imports');
// ou
await zbAdmin.collection('temporary_imports').deleteCollection();
```

> Pour la liste complète des signatures, options et types TypeScript, consultez la **[Référence API Complète](./reference.md)**.
