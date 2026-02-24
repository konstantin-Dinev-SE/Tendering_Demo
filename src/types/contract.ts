export interface Contract {
  id: string;
  tenderId: string;
  offerId: string;
  status: ContractStatus;
  value?: number;
  currency?: string;
  startDate?: string;
  endDate?: string;
  paymentTerms?: string;
  performanceGuarantee?: number;
  signedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

export type ContractStatus =
  | "draft"
  | "pending_signature"
  | "active"
  | "completed"
  | "terminated"
  | "amended";

export interface CreateContractRequest {
  tenderId: string;
  offerId: string;
  contractDetails: {
    value: number;
    startDate: string;
    endDate: string;
    paymentTerms?: string;
    performanceGuarantee?: number;
  };
}

export interface SignContractRequest {
  partyType: "contractor" | "authority";
  digitalSignature: string;
  signingCertificate: string;
  timestamp?: string;
}

export interface ContractPayment {
  id: string;
  invoiceNumber: string;
  amount: number;
  description: string;
  status: string;
  paidAt?: string;
}

export interface ContractAmendment {
  amendmentType: string;
  description: string;
  newEndDate?: string;
  justification: string;
  requiresApproval?: boolean;
}
