# Realtime (`zb.realtime` & `.subscribe()`)

Le module Realtime du SDK `@hacp0012/zenbase-sdk` ouvre une connexion multiplexée **WebSocket** (avec option **SSE** lecture seule) vers le serveur Zenbase Realtime.

Il couvre **3 usages distincts** (seul le premier est lié à la base de données) :
1. **Événements DB (`db:<collection>`)** : réagir en direct à `record.created`, `record.updated`, `record.deleted`, `collection.deleted`.
2. **Presence (`presence:<room>`)** : suivre les utilisateurs/appareils en ligne (état éphémère, sans DB).
3. **Broadcast (`broadcast:<room>`)** : échanger des événements personnalisés à faible latence entre clients ou depuis le serveur/Web Functions (sans DB).

> **Différence avec `zb.push` :** Realtime fonctionne quand l'application est **ouverte**. Pour notifier un navigateur/appareil **fermé** avec file hors-ligne Store & Forward, utilisez [Notifications Push (`zb.push`)](./push.md).

---

## 1. Événements Base de données (`db:<collection>`)

Chargez toujours l'état initial (`getAll()` / `paginate()`) puis abonnez-vous en dédupliquant par `id` :

```typescript
// Via le helper de collection (recommandé)
const unsubscribe = await zb.collection<Task>('tasks').subscribe(
    (event) => {
        if (event.event === 'record.created') {
            console.log('Créé :', event.record);
        } else if (event.event === 'record.updated') {
            console.log('Modifié :', event.record_id, event.record);
        } else if (event.event === 'record.deleted') {
            console.log('Supprimé :', event.record_id);
        }
    },
    {
        // Optionnel : cibler un document, filtrer les événements ou forcer SSE
        // recordId: 'rec_123',
        // events: ['record.created', 'record.updated'],
        // transport: 'sse', // 'ws' (défaut) | 'sse'
    },
);

// Nettoyage au démontage du composant :
unsubscribe();
```

Équivalent via `zb.realtime.subscribeCollection('tasks', callback, options)`.

---

## 2. Presence (`presence:<room>`)

Indépendant de la base de données (utilisateurs en ligne, *typing indicator*, curseurs) :

```typescript
const room = zb.realtime.channel('presence:doc-42');

room
    .onPresence<{ name: string; cursor?: { x: number; y: number } }>('sync', (members) => {
        console.log('En ligne :', members);
    })
    .onPresence('join', (member) => console.log('Rejoint :', member))
    .onPresence('leave', (member) => console.log('Quitté :', member));

await room.subscribe({
    state: { name: 'Alice', cursor: { x: 120, y: 80 } },
});

// Mettre à jour son état à tout moment :
room.track({ name: 'Alice', cursor: { x: 240, y: 90 } });

// Quitter le suivi de présence sans fermer le WebSocket :
room.untrack();
room.unsubscribe();
```

---

## 3. Broadcast (`broadcast:<room>`)

Indépendant de la base de données. Fonctionne en WebSocket bidirectionnel ou via l'endpoint REST Laravel :

```typescript
// A. Via WebSocket (client connecté)
const chat = zb.realtime.channel('broadcast:room-1');

chat.onBroadcast<{ user: string }>('typing', (msg) => {
    console.log('En train d’écrire :', msg.payload);
});

await chat.subscribe();
chat.send('typing', { user: 'Alice' }); // { self: true } pour recevoir aussi son propre envoi

// Nettoyage :
chat.unsubscribe();

// B. Via REST (POST /api/v1/realtime/broadcast — idéal côté serveur / webhook)
const { data, error } = await zb.realtime.broadcast('room-1', 'announcement', {
    message: 'Maintenance prévue à 22h00.',
});
```

---

## 4. Flux SSE lecture seule (`subscribeSse`)

Utile derrière un proxy restrictif ou pour les environnements Edge / Node.js sans WebSocket persistant :

```typescript
const stop = await zb.realtime.subscribeSse(['db:tasks'], (event) => {
    console.log(event.event, event.record);
});

// Fermer le flux :
stop();
```

---

## 5. État de connexion & déconnexion

```typescript
const off = zb.realtime.onStatusChange((status) => {
    // 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error'
    console.log('Realtime status:', status);
});

console.log(zb.realtime.getStatus());

// Déconnexion propre (annule les reconnexions automatiques) :
off();
zb.realtime.disconnect();
```

- Si `require_auth` est activé côté dashboard, connectez d'abord l'utilisateur (`zb.auth`) avant d'appeler `subscribe()`.
- Les champs binaires `ZenbaseBlob` ne sont jamais envoyés en base64 dans les événements DB (`omitted: true`).
