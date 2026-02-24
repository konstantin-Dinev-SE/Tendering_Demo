export interface Tender {
  id: string;
  title: string;
  description?: string;
  status: TenderStatus;
  estimatedValue?: number;
  currency?: string;
  cpvCodes?: string[];
  procedureType?: string;
  contractingAuthority?: string;
  publicationDate?: string;
  submissionDeadline?: string;
  openingDate?: string;
  region?: string;
  documents?: TenderDocument[];
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type TenderStatus =
  | "draft"
  | "published"
  | "open"
  | "closed"
  | "cancelled"
  | "awarded"
  | "completed";

export interface TenderDocument {
  id: string;
  name: string;
  type: string;
  size?: number;
  downloadUrl?: string;
  uploadedAt?: string;
}

export interface TenderSearchFilters {
  cpvCodes?: string[];
  publicationDateFrom?: string;
  publicationDateTo?: string;
  minValue?: number;
  maxValue?: number;
  status?: TenderStatus[];
  contractingAuthority?: string;
  procedureType?: string[];
  pageSize?: number;
  pageNumber?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
