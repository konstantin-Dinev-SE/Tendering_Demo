import { getEopConfig, isConfigured } from "./constants";
import { getToken } from "./eop-auth";
import type { PaginatedResponse } from "@/types/api";
import type { Tender, TenderSearchFilters, TenderDocument } from "@/types/tender";
import type { Offer, CreateOfferRequest, SubmitOfferRequest } from "@/types/offer";
import type {
  Contract,
  CreateContractRequest,
  SignContractRequest,
  ContractPayment,
  ContractAmendment,
} from "@/types/contract";
import type { CPVCode, ProcedureType } from "@/types/nomenclature";
import type { Organization } from "@/types/organization";

class EOPClient {
  /** Default request timeout (30 seconds) */
  private readonly timeoutMs = 30_000;

  private async request<T>(
    method: string,
    path: string,
    options?: { body?: unknown; params?: Record<string, string>; noAuth?: boolean }
  ): Promise<T> {
    if (!options?.noAuth && !isConfigured()) {
      throw new Error("API credentials not configured. Set environment variables in .env.local");
    }

    const cfg = getEopConfig();
    const url = new URL(`${cfg.baseUrl}${path}`);
    if (options?.params) {
      Object.entries(options.params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (!options?.noAuth) {
      const token = await getToken();
      headers["Authorization"] = `Bearer ${token}`;
      headers["X-OrganizationGuid"] = cfg.organizationGuid;
      headers["X-UserGuid"] = cfg.userGuid;
    }

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method,
        headers,
        body: options?.body ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        throw new Error(
          `CAIS-EOP API request timed out after ${this.timeoutMs / 1000}s: ${method} ${path}`
        );
      }
      const msg = err instanceof Error ? err.message : "Unknown network error";
      throw new Error(
        `Failed to connect to CAIS-EOP API at ${cfg.baseUrl}: ${msg}`
      );
    }

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`API error (${response.status}): ${text}`);
    }

    if (response.status === 204 || response.headers.get("content-length") === "0") {
      return {} as T;
    }

    return response.json();
  }

  // ========== TENDERS ==========

  async searchTenders(filters: TenderSearchFilters): Promise<PaginatedResponse<Tender>> {
    return this.request("POST", "/api/tenders/search", { body: filters });
  }

  async getTender(id: string): Promise<Tender> {
    return this.request("GET", `/api/tenders/${id}`);
  }

  async getPublicTenders(page = 1, pageSize = 20): Promise<PaginatedResponse<Tender>> {
    return this.request("GET", "/api/tenders/public", {
      params: { page: String(page), pageSize: String(pageSize) },
      noAuth: true,
    });
  }

  async getTenderDocuments(tenderId: string): Promise<TenderDocument[]> {
    return this.request("GET", `/api/tenders/${tenderId}/documents`);
  }

  async createTender(data: Partial<Tender>): Promise<Tender> {
    return this.request("POST", "/api/tenders", { body: data });
  }

  async updateTender(id: string, data: Partial<Tender>): Promise<Tender> {
    return this.request("PUT", `/api/tenders/${id}`, { body: data });
  }

  async publishTender(id: string): Promise<Tender> {
    return this.request("POST", `/api/tenders/${id}/publish`);
  }

  // ========== OFFERS ==========

  async listOffers(page = 1, pageSize = 20): Promise<PaginatedResponse<Offer>> {
    return this.request("GET", "/api/offers", {
      params: { page: String(page), pageSize: String(pageSize) },
    });
  }

  async createOffer(data: CreateOfferRequest): Promise<Offer> {
    return this.request("POST", "/api/offers", { body: data });
  }

  async getOffer(id: string): Promise<Offer> {
    return this.request("GET", `/api/offers/${id}`);
  }

  async updateOffer(id: string, data: Partial<Offer>): Promise<Offer> {
    return this.request("PUT", `/api/offers/${id}`, { body: data });
  }

  async validateOffer(id: string): Promise<{ isValid: boolean; errors?: string[] }> {
    return this.request("POST", `/api/offers/${id}/validate`);
  }

  async submitOffer(id: string, data: SubmitOfferRequest): Promise<Offer> {
    return this.request("POST", `/api/offers/${id}/submit`, { body: data });
  }

  async getOfferStatus(id: string): Promise<{ status: string }> {
    return this.request("GET", `/api/offers/${id}/status`);
  }

  async getTenderOffers(tenderId: string): Promise<Offer[]> {
    return this.request("GET", `/api/tenders/${tenderId}/offers`);
  }

  // ========== CONTRACTS ==========

  async listContracts(page = 1, pageSize = 20): Promise<PaginatedResponse<Contract>> {
    return this.request("GET", "/api/contracts", {
      params: { page: String(page), pageSize: String(pageSize) },
    });
  }

  async createContract(data: CreateContractRequest): Promise<Contract> {
    return this.request("POST", "/api/contracts", { body: data });
  }

  async getContract(id: string): Promise<Contract> {
    return this.request("GET", `/api/contracts/${id}`);
  }

  async updateContract(id: string, data: Partial<Contract>): Promise<Contract> {
    return this.request("PUT", `/api/contracts/${id}`, { body: data });
  }

  async signContract(id: string, data: SignContractRequest): Promise<Contract> {
    return this.request("POST", `/api/contracts/${id}/sign`, { body: data });
  }

  async getContractPayments(id: string): Promise<ContractPayment[]> {
    return this.request("GET", `/api/contracts/${id}/payments`);
  }

  async createAmendment(id: string, data: ContractAmendment): Promise<Contract> {
    return this.request("POST", `/api/contracts/${id}/amendments`, { body: data });
  }

  // ========== NOMENCLATURE ==========

  async getCPVCodes(search?: string): Promise<CPVCode[]> {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    return this.request("GET", "/api/nomenclature/cpv", { params });
  }

  async getProcedureTypes(): Promise<ProcedureType[]> {
    return this.request("GET", "/api/nomenclature/procedures");
  }

  // ========== ORGANIZATIONS ==========

  async getOrganization(id: string): Promise<Organization> {
    return this.request("GET", `/api/organizations/${id}`);
  }

  async updateOrganization(id: string, data: Partial<Organization>): Promise<Organization> {
    return this.request("PUT", `/api/organizations/${id}`, { body: data });
  }

  // ========== FILES ==========

  /** Build auth headers for raw (non-JSON) requests like file upload/download */
  private async rawAuthHeaders(): Promise<Record<string, string>> {
    if (!isConfigured()) {
      throw new Error("API credentials not configured");
    }
    const token = await getToken();
    const cfg = getEopConfig();
    return {
      Authorization: `Bearer ${token}`,
      "X-OrganizationGuid": cfg.organizationGuid,
      "X-UserGuid": cfg.userGuid,
    };
  }

  async uploadFile(formData: FormData): Promise<{ blobId: string; name: string }> {
    const headers = await this.rawAuthHeaders();

    const response = await fetch(`${getEopConfig().baseUrl}/api/files/upload`, {
      method: "POST",
      headers,
      body: formData,
      signal: AbortSignal.timeout(120_000), // 2 min for uploads
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Upload failed (${response.status}): ${text}`);
    }

    return response.json();
  }

  async downloadFile(id: string): Promise<Response> {
    const headers = await this.rawAuthHeaders();

    return fetch(`${getEopConfig().baseUrl}/api/files/${id}`, {
      headers,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
  }
}

export const eopClient = new EOPClient();
