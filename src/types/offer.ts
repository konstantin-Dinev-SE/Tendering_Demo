export interface Offer {
  id: string;
  tenderId: string;
  offerType: string;
  status: OfferStatus;
  technicalProposal?: {
    description?: string;
    methodology?: string;
    timeline?: string;
  };
  financialProposal?: {
    totalValue: number;
    currency: string;
    breakdown?: FinancialBreakdownItem[];
  };
  documents?: OfferDocument[];
  submittedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type OfferStatus =
  | "draft"
  | "validated"
  | "submitted"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface OfferDocument {
  type: string;
  blobId: string;
  name?: string;
}

export interface FinancialBreakdownItem {
  description: string;
  amount: number;
  currency?: string;
}

export interface CreateOfferRequest {
  tenderId: string;
  offerType: string;
  technicalProposal?: {
    description?: string;
    methodology?: string;
    timeline?: string;
  };
  financialProposal?: {
    totalValue: number;
    currency: string;
    breakdown?: FinancialBreakdownItem[];
  };
  documents?: OfferDocument[];
}

export interface SubmitOfferRequest {
  digitalSignature: string;
  signingCertificate: string;
  encryptionKey?: string;
}
