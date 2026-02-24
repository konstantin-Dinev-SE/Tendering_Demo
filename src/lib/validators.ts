/**
 * Zod validation schemas for all API request payloads.
 *
 * Uses Zod v4 for runtime type checking on every API route.
 * Each schema corresponds to a TypeScript interface in src/types/*.ts.
 */
import { z } from "zod";

// ──────────────────────────────────────────────
// Reusable primitives
// ──────────────────────────────────────────────

/** ISO 8601 date string (YYYY-MM-DD or full ISO timestamp) */
const isoDate = z.string().regex(
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}.*)?$/,
  "Expected ISO 8601 date (YYYY-MM-DD)"
);

/** Positive number (for monetary values) */
const positiveNumber = z.number().positive();

/** Non-empty trimmed string */
const nonEmpty = z.string().min(1, "Must not be empty");

/** UUID-like identifier */
const id = z.string().min(1, "ID is required");

// ──────────────────────────────────────────────
// Tender schemas
// ──────────────────────────────────────────────

export const TenderStatusSchema = z.enum([
  "draft", "published", "open", "closed", "cancelled", "awarded", "completed",
]);

export const TenderSearchFiltersSchema = z.object({
  cpvCodes: z.array(z.string()).optional(),
  publicationDateFrom: z.string().optional(),
  publicationDateTo: z.string().optional(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  status: z.array(TenderStatusSchema).optional(),
  contractingAuthority: z.string().optional(),
  procedureType: z.array(z.string()).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  pageNumber: z.number().int().min(1).optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
}).strict();

// ──────────────────────────────────────────────
// Offer schemas
// ──────────────────────────────────────────────

export const OfferStatusSchema = z.enum([
  "draft", "validated", "submitted", "accepted", "rejected", "withdrawn",
]);

const FinancialBreakdownItemSchema = z.object({
  description: nonEmpty,
  amount: z.number(),
  currency: z.string().optional(),
});

const TechnicalProposalSchema = z.object({
  description: z.string().optional(),
  methodology: z.string().optional(),
  timeline: z.string().optional(),
});

const FinancialProposalSchema = z.object({
  totalValue: z.number(),
  currency: nonEmpty,
  breakdown: z.array(FinancialBreakdownItemSchema).optional(),
});

const OfferDocumentSchema = z.object({
  type: nonEmpty,
  blobId: nonEmpty,
  name: z.string().optional(),
});

export const CreateOfferRequestSchema = z.object({
  tenderId: id,
  offerType: nonEmpty,
  technicalProposal: TechnicalProposalSchema.optional(),
  financialProposal: FinancialProposalSchema.optional(),
  documents: z.array(OfferDocumentSchema).optional(),
});

export const UpdateOfferSchema = z.object({
  offerType: z.string().optional(),
  technicalProposal: TechnicalProposalSchema.optional(),
  financialProposal: FinancialProposalSchema.optional(),
  documents: z.array(OfferDocumentSchema).optional(),
}).strict();

export const SubmitOfferRequestSchema = z.object({
  digitalSignature: nonEmpty,
  signingCertificate: nonEmpty,
  encryptionKey: z.string().optional(),
});

// ──────────────────────────────────────────────
// Contract schemas
// ──────────────────────────────────────────────

export const ContractStatusSchema = z.enum([
  "draft", "pending_signature", "active", "completed", "terminated", "amended",
]);

export const CreateContractRequestSchema = z.object({
  tenderId: id,
  offerId: id,
  contractDetails: z.object({
    value: positiveNumber,
    startDate: nonEmpty,
    endDate: nonEmpty,
    paymentTerms: z.string().optional(),
    performanceGuarantee: z.number().optional(),
  }),
});

export const SignContractRequestSchema = z.object({
  partyType: z.enum(["contractor", "authority"]),
  digitalSignature: nonEmpty,
  signingCertificate: nonEmpty,
  timestamp: z.string().optional(),
});

// ──────────────────────────────────────────────
// Unified Search schemas
// ──────────────────────────────────────────────

export const TenderSourceSchema = z.enum(["TED", "CAIS_EOP"]);

export const UnifiedSearchFiltersSchema = z.object({
  query: z.string().optional(),
  countries: z.array(z.string()).optional(),
  cpvCodes: z.array(z.string()).optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  deadlineFrom: z.string().optional(),
  deadlineTo: z.string().optional(),
  minValue: z.number().optional(),
  maxValue: z.number().optional(),
  noticeType: z.string().optional(),
  procedureType: z.string().optional(),
  sources: z.array(TenderSourceSchema).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

// ──────────────────────────────────────────────
// TED schemas
// ──────────────────────────────────────────────

const tedLanguageEnum = z.enum([
  "bg", "cs", "da", "de", "el", "en", "es", "et",
  "fi", "fr", "ga", "hu", "it", "lt", "lv", "mt",
  "nl", "pl", "pt", "ro", "sk", "sl", "sv", "hr",
]);

export const TEDValidateRequestSchema = z.object({
  xml: z.string().optional(),
  publicationNumber: z.string().optional(),
  language: tedLanguageEnum.default("en"),
}).refine(
  (data) => data.xml || data.publicationNumber,
  { message: 'Provide "xml" or "publicationNumber"' }
);

export const TEDRenderRequestSchema = z.object({
  xml: z.string().optional(),
  publicationNumber: z.string().optional(),
  format: z.enum(["html", "pdf"]).optional(),
  language: tedLanguageEnum.default("en"),
}).refine(
  (data) => data.xml || data.publicationNumber,
  { message: 'Provide "xml" or "publicationNumber"' }
);

// ──────────────────────────────────────────────
// Settings schemas
// ──────────────────────────────────────────────

export const SettingsPayloadSchema = z.object({
  CAIS_EOP_CLIENT_ID: z.string().optional(),
  CAIS_EOP_CLIENT_SECRET: z.string().optional(),
  CAIS_EOP_ORGANIZATION_GUID: z.string().optional(),
  CAIS_EOP_USER_GUID: z.string().optional(),
  TED_API_KEY: z.string().optional(),
}).strict();

// ──────────────────────────────────────────────
// Query param schemas (for GET routes)
// ──────────────────────────────────────────────

export const PaginationParamsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const TEDNoticeQuerySchema = z.object({
  id: nonEmpty,
  format: z.enum(["xml", "html", "pdf", "pdfs"]).default("html"),
  lang: z.string().min(2).max(2).default("en"),
});

export const CPVSearchSchema = z.object({
  search: z.string().optional(),
});

// ──────────────────────────────────────────────
// Helper: format Zod errors for API responses
// ──────────────────────────────────────────────

export function formatZodError(error: z.ZodError): {
  error: string;
  details: { path: string; message: string }[];
} {
  return {
    error: "Validation failed",
    details: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}
