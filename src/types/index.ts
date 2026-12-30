export interface ZenbaseConfig {
    /**
     * URL de base du serveur Zenbase (ex: 'https://api.votre-domaine.com', fournie via variable d'environnement)
     */
    endpoint: string;
    /**
     * Clé d'API de l'application (`zb_pub_...` côté client ou `zb_sec_...` côté serveur Node.js).
     * Optionnelle si `pushKey` est fourni uniquement pour l'envoi de notifications Push.
     */
    apiKey?: string;
    /**
     * Clé serveur Push dédiée (`zb_push_key_...`) pour les backends et packages tiers qui envoient uniquement des notifications.
     */
    pushKey?: string;
    /**
     * En-têtes HTTP personnalisés optionnels
     */
    headers?: Record<string, string>;
    /**
     * Implémentation personnalisée de `fetch` (utile pour les tests ou environnements spécifiques)
     */
    fetch?: typeof fetch;
    /**
     * Délai maximal en millisecondes avant l'annulation automatique d'une requête HTTP
     */
    timeoutMs?: number;
    /**
     * Constructeur WebSocket personnalisé optionnel (utile sur Node.js < 22 ou dans les tests)
     */
    webSocket?: typeof WebSocket;
}

export type FilterOperator =
    | '=='
    | '='
    | '!='
    | '<>'
    | '>'
    | '>='
    | '<'
    | '<='
    | 'contains'
    | 'like'
    | 'in';

export interface QueryFilter {
    field: string;
    operator: FilterOperator;
    value: unknown;
}

export interface ZenbaseResponse<T> {
    data: T | null;
    error: string | null;
    meta?: Record<string, unknown>;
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
    /** Relations `reference` à hydrater (ex: `'customer_id,user_id'` ou `['customer_id.company_id']`). */
    expand?: string | string[];
}

export type ZenbaseAggregateFunction = 'count' | 'sum' | 'avg' | 'min' | 'max';

export type ZenbaseAggregateMetricSpec =
    | string
    | {
          fn: ZenbaseAggregateFunction;
          field?: string | null;
      };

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
    | {
          op: 'create';
          collection: string;
          data: Record<string, unknown>;
          id?: string;
      }
    | {
          op: 'update';
          collection: string;
          id: string;
          data: Record<string, unknown>;
          replace?: boolean;
      }
    | {
          op: 'upsert';
          collection: string;
          id: string;
          data: Record<string, unknown>;
          replace?: boolean;
      }
    | {
          op: 'delete';
          collection: string;
          id: string;
      };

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

export interface ZenbaseCollectionSummary {
    name: string;
    count: number;
    schema: ZenbaseCollectionSchema | null;
    created_at: string | null;
}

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
    data: {
        user: ZenbaseUser;
        token: string;
    } | null;
    error: string | null;
}

export type ZenbaseAuthEvent =
    | 'SIGNED_UP'
    | 'SIGNED_IN'
    | 'SIGNED_OUT'
    | 'TOKEN_CHANGED'
    | 'USER_UPDATED';

export type ZenbaseAuthStateChangeCallback = (
    event: ZenbaseAuthEvent,
    session: {
        user: ZenbaseUser | null;
        token: string | null;
    },
) => void;

export interface ZenbaseOtpDispatchResult {
    email: string | null;
    expires_at: string | null;
    data: {
        email: string;
        expires_at: string;
    } | null;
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
    /**
     * URL optionnelle de votre page frontend de réinitialisation (validée contre les origines CORS).
     * Zenbase y ajoutera `?token=...&email=...` dans l'e-mail envoyé à l'utilisateur.
     */
    redirectUrl?: string;
}

export interface ZenbaseForgotPasswordResult {
    sent: boolean;
    expires_in_minutes: number | null;
    data: {
        sent: boolean;
        expires_in_minutes: number;
    } | null;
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
    data: {
        valid: boolean;
        email: string;
        expires_at: string | null;
    } | null;
    error: string | null;
}

export interface ZenbaseResetPasswordParams {
    email?: string;
    code?: string;
    token?: string;
    newPassword: string;
    /**
     * Ouvre automatiquement une nouvelle session authentifiée après réinitialisation (défaut : `true`).
     */
    signIn?: boolean;
}

export interface ZenbaseResetPasswordResult {
    reset: boolean;
    user: ZenbaseUser | null;
    token: string | null;
    data: {
        reset: boolean;
        user: ZenbaseUser;
        token: string | null;
    } | null;
    error: string | null;
}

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
    /** Largeur cible en pixels (16 à 2048). */
    width?: number;
    /** Hauteur cible en pixels (16 à 2048). */
    height?: number;
    /** Facteur d'échelle relatif à la résolution originale (ex: 0.5 pour 50%, entre 0.1 et 1.0). */
    scale?: number;
    /** Multiplicateur de densité d'écran Retina (1 à 3). */
    dpr?: number;
    /** Mode de redimensionnement / recadrage (`inside`, `cover`, `contain`, `fill`). */
    fit?: ZenbaseImageFit;
    /** Qualité de compression (10 à 95, défaut serveur: 80). */
    quality?: number;
    /** Format de sortie (`auto` négocie WebP selon le navigateur, ou `webp` / `jpeg` / `png` / `original`). */
    format?: ZenbaseImageFormat;
    /** Force le téléchargement en pièce jointe (`?download=1`). */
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

export type ZenbaseFieldType =
    | 'string'
    | 'number'
    | 'boolean'
    | 'object'
    | 'array'
    | 'blob'
    | 'reference';

export interface ZenbaseSchemaField {
    name: string;
    type: ZenbaseFieldType;
    required?: boolean;
    /** Crée un index d'expression partiel SQLite sur ce champ (`string`, `number`, `boolean`, `reference`). */
    indexed?: boolean;
    /** Requis lorsque `type === 'reference'` : collection cible ou `'_users'` (`auth_users`). */
    target_collection?: string | null;
    /** Valeur par défaut optionnelle appliquée à l'insertion si omis/null (`string`, `number`, `boolean`, `array`, `object` uniquement). */
    default?: unknown;
    description?: string | null;
}

export interface ZenbaseCollectionSchema {
    strict?: boolean;
    fields: ZenbaseSchemaField[];
}

export interface ZenbaseBlobValue {
    __type: 'blob';
    mime_type: string;
    name?: string | null;
    size: number;
    data: string;
}

export type ZenbaseRealtimeStatus =
    | 'disconnected'
    | 'connecting'
    | 'connected'
    | 'reconnecting'
    | 'error';

export type ZenbaseRealtimeDbEventName =
    | 'record.created'
    | 'record.updated'
    | 'record.deleted'
    | 'collection.deleted';

export interface ZenbaseRealtimeTokenResponse {
    token: string;
    ws_url: string;
    sse_url: string;
    expires_at: string;
    ttl_seconds: number;
    capabilities: {
        db: boolean;
        presence: boolean;
        broadcast: boolean;
    };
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
    sender: {
        connection_id: string;
        user_id: string | null;
    };
    timestamp: string;
}

export interface ZenbaseRealtimePresenceMember<S = Record<string, unknown>> {
    key: string;
    connection_id: string;
    user: {
        id: string;
        email: string;
        name: string | null;
    } | null;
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
    capabilities: {
        web_push: boolean;
        ws_push: boolean;
        unifiedpush: boolean;
    };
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
