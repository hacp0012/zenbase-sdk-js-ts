import type { HttpClient } from '../core/http-client.js';
import type {
    ZenbaseResponse,
    ZenbaseSmsCampaign,
    ZenbaseSmsCampaignOptions,
    ZenbaseSmsSendOptions,
    ZenbaseSmsSendReport,
    ZenbaseSmsSuppression,
} from '../types/index.js';

export class SmsModule {
    constructor(private readonly http: HttpClient) {}

    /**
     * Envoie un SMS personnalisé transactionnel ou marketing (requiert `apiKey: 'zb_sec_...'` et un Sender ID approuvé).
     */
    public async send(
        options: ZenbaseSmsSendOptions,
    ): Promise<ZenbaseResponse<ZenbaseSmsSendReport>> {
        return this.http.request<ZenbaseSmsSendReport>('POST', '/sms/send', {
            body: options,
        });
    }

    /**
     * Crée et lance une campagne SMS en masse asynchrone (ou estime son coût si `dry_run: true`).
     */
    public async createCampaign(
        options: ZenbaseSmsCampaignOptions,
    ): Promise<ZenbaseResponse<ZenbaseSmsCampaign | Record<string, unknown>>> {
        return this.http.request<ZenbaseSmsCampaign | Record<string, unknown>>(
            'POST',
            '/sms/campaigns',
            { body: options },
        );
    }

    /**
     * Liste les campagnes SMS de l'application.
     */
    public async listCampaigns(
        options: { page?: number; perPage?: number } = {},
    ): Promise<ZenbaseResponse<ZenbaseSmsCampaign[]>> {
        return this.http.request<ZenbaseSmsCampaign[]>('GET', '/sms/campaigns', {
            query: {
                page: options.page ?? 1,
                per_page: options.perPage ?? 20,
            },
        });
    }

    /**
     * Récupère l'état et les compteurs d'une campagne SMS.
     */
    public async getCampaign(
        campaignId: string,
    ): Promise<ZenbaseResponse<ZenbaseSmsCampaign>> {
        return this.http.request<ZenbaseSmsCampaign>(
            'GET',
            `/sms/campaigns/${encodeURIComponent(campaignId)}`,
        );
    }

    /**
     * Annule une campagne SMS en attente ou en cours de traitement.
     */
    public async cancelCampaign(
        campaignId: string,
    ): Promise<ZenbaseResponse<ZenbaseSmsCampaign>> {
        return this.http.request<ZenbaseSmsCampaign>(
            'POST',
            `/sms/campaigns/${encodeURIComponent(campaignId)}/cancel`,
        );
    }

    /**
     * Liste les numéros exclus des campagnes marketing (STOP / opt-out).
     */
    public async listSuppressions(): Promise<ZenbaseResponse<ZenbaseSmsSuppression[]>> {
        return this.http.request<ZenbaseSmsSuppression[]>('GET', '/sms/suppressions');
    }

    /**
     * Ajoute un numéro à la liste de désinscription marketing.
     */
    public async addSuppression(
        phone: string,
        reason?: string,
    ): Promise<ZenbaseResponse<ZenbaseSmsSuppression>> {
        return this.http.request<ZenbaseSmsSuppression>('POST', '/sms/suppressions', {
            body: { phone, reason: reason ?? null },
        });
    }

    /**
     * Retire un numéro de la liste de désinscription marketing.
     */
    public async removeSuppression(
        phone: string,
    ): Promise<ZenbaseResponse<{ deleted: boolean; phone: string }>> {
        return this.http.request<{ deleted: boolean; phone: string }>(
            'DELETE',
            `/sms/suppressions/${encodeURIComponent(phone)}`,
        );
    }
}
