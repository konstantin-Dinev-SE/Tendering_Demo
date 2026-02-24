export interface PaginatedResponse<T> {
  results: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  statusCode: number;
  errors?: Record<string, string[]>;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface ConfigStatus {
  configured: boolean;
  baseUrl: string;
  hasClientId: boolean;
  hasClientSecret: boolean;
  hasOrgGuid: boolean;
  hasUserGuid: boolean;
  hasTedApiKey?: boolean;
}
