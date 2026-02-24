/**
 * Unit tests for Zod validation schemas.
 *
 * These tests verify that validators correctly accept valid input
 * and reject invalid input with meaningful error messages.
 * No external API calls — runs entirely locally.
 */
import { describe, it, expect } from "vitest";
import {
  TenderSearchFiltersSchema,
  CreateOfferRequestSchema,
  UpdateOfferSchema,
  SubmitOfferRequestSchema,
  CreateContractRequestSchema,
  SignContractRequestSchema,
  UnifiedSearchFiltersSchema,
  TEDValidateRequestSchema,
  TEDRenderRequestSchema,
  SettingsPayloadSchema,
  PaginationParamsSchema,
  TEDNoticeQuerySchema,
  CPVSearchSchema,
  formatZodError,
} from "@/lib/validators";
import { z } from "zod";

// ─── TenderSearchFilters ──────────────────────

describe("TenderSearchFiltersSchema", () => {
  it("accepts valid filters", () => {
    const input = {
      cpvCodes: ["45000000"],
      publicationDateFrom: "2025-01-01",
      minValue: 100000,
      pageSize: 20,
      pageNumber: 1,
      sortOrder: "desc",
    };
    expect(() => TenderSearchFiltersSchema.parse(input)).not.toThrow();
  });

  it("accepts empty object", () => {
    expect(() => TenderSearchFiltersSchema.parse({})).not.toThrow();
  });

  it("rejects pageSize > 100", () => {
    expect(() =>
      TenderSearchFiltersSchema.parse({ pageSize: 200 })
    ).toThrow();
  });

  it("rejects unknown properties (strict)", () => {
    expect(() =>
      TenderSearchFiltersSchema.parse({ hacker: "injection" })
    ).toThrow();
  });

  it("rejects invalid sortOrder", () => {
    expect(() =>
      TenderSearchFiltersSchema.parse({ sortOrder: "random" })
    ).toThrow();
  });
});

// ─── CreateOfferRequest ───────────────────────

describe("CreateOfferRequestSchema", () => {
  it("accepts valid offer creation", () => {
    const input = {
      tenderId: "tender-123",
      offerType: "full",
      technicalProposal: { description: "test" },
      financialProposal: { totalValue: 50000, currency: "EUR" },
    };
    expect(() => CreateOfferRequestSchema.parse(input)).not.toThrow();
  });

  it("rejects missing tenderId", () => {
    expect(() =>
      CreateOfferRequestSchema.parse({ offerType: "full" })
    ).toThrow();
  });

  it("rejects missing offerType", () => {
    expect(() =>
      CreateOfferRequestSchema.parse({ tenderId: "t1" })
    ).toThrow();
  });

  it("rejects empty tenderId", () => {
    expect(() =>
      CreateOfferRequestSchema.parse({ tenderId: "", offerType: "full" })
    ).toThrow();
  });
});

// ─── SubmitOfferRequest ───────────────────────

describe("SubmitOfferRequestSchema", () => {
  it("accepts valid submit request", () => {
    const input = {
      digitalSignature: "base64sig==",
      signingCertificate: "base64cert==",
    };
    expect(() => SubmitOfferRequestSchema.parse(input)).not.toThrow();
  });

  it("rejects empty digitalSignature", () => {
    expect(() =>
      SubmitOfferRequestSchema.parse({
        digitalSignature: "",
        signingCertificate: "cert",
      })
    ).toThrow();
  });

  it("rejects missing signingCertificate", () => {
    expect(() =>
      SubmitOfferRequestSchema.parse({ digitalSignature: "sig" })
    ).toThrow();
  });
});

// ─── CreateContractRequest ────────────────────

describe("CreateContractRequestSchema", () => {
  it("accepts valid contract creation", () => {
    const input = {
      tenderId: "tender-1",
      offerId: "offer-1",
      contractDetails: {
        value: 100000,
        startDate: "2025-01-01",
        endDate: "2026-01-01",
      },
    };
    expect(() => CreateContractRequestSchema.parse(input)).not.toThrow();
  });

  it("rejects negative value", () => {
    expect(() =>
      CreateContractRequestSchema.parse({
        tenderId: "t1",
        offerId: "o1",
        contractDetails: { value: -500, startDate: "x", endDate: "y" },
      })
    ).toThrow();
  });

  it("rejects zero value", () => {
    expect(() =>
      CreateContractRequestSchema.parse({
        tenderId: "t1",
        offerId: "o1",
        contractDetails: { value: 0, startDate: "x", endDate: "y" },
      })
    ).toThrow();
  });

  it("rejects missing contractDetails", () => {
    expect(() =>
      CreateContractRequestSchema.parse({ tenderId: "t1", offerId: "o1" })
    ).toThrow();
  });
});

// ─── SignContractRequest ──────────────────────

describe("SignContractRequestSchema", () => {
  it("accepts valid sign request", () => {
    const input = {
      partyType: "contractor",
      digitalSignature: "sig",
      signingCertificate: "cert",
    };
    expect(() => SignContractRequestSchema.parse(input)).not.toThrow();
  });

  it("rejects invalid partyType", () => {
    expect(() =>
      SignContractRequestSchema.parse({
        partyType: "hacker",
        digitalSignature: "sig",
        signingCertificate: "cert",
      })
    ).toThrow();
  });
});

// ─── UnifiedSearchFilters ─────────────────────

describe("UnifiedSearchFiltersSchema", () => {
  it("accepts valid unified search", () => {
    const input = {
      query: "construction",
      countries: ["BG", "DE"],
      sources: ["TED"],
      page: 1,
      pageSize: 20,
    };
    expect(() => UnifiedSearchFiltersSchema.parse(input)).not.toThrow();
  });

  it("rejects invalid source", () => {
    expect(() =>
      UnifiedSearchFiltersSchema.parse({ sources: ["INVALID"] })
    ).toThrow();
  });

  it("rejects pageSize > 100", () => {
    expect(() =>
      UnifiedSearchFiltersSchema.parse({ pageSize: 500 })
    ).toThrow();
  });
});

// ─── TED schemas ──────────────────────────────

describe("TEDValidateRequestSchema", () => {
  it("accepts xml", () => {
    expect(() =>
      TEDValidateRequestSchema.parse({ xml: "<notice/>" })
    ).not.toThrow();
  });

  it("accepts publicationNumber", () => {
    expect(() =>
      TEDValidateRequestSchema.parse({ publicationNumber: "87654-2026" })
    ).not.toThrow();
  });

  it("rejects empty object (neither xml nor publicationNumber)", () => {
    expect(() => TEDValidateRequestSchema.parse({})).toThrow();
  });
});

describe("TEDRenderRequestSchema", () => {
  it("accepts with format", () => {
    expect(() =>
      TEDRenderRequestSchema.parse({ xml: "<notice/>", format: "pdf" })
    ).not.toThrow();
  });

  it("rejects invalid format", () => {
    expect(() =>
      TEDRenderRequestSchema.parse({ xml: "<x/>", format: "docx" })
    ).toThrow();
  });
});

// ─── Settings ─────────────────────────────────

describe("SettingsPayloadSchema", () => {
  it("accepts valid settings", () => {
    const input = {
      CAIS_EOP_CLIENT_ID: "test-id",
      TED_API_KEY: "test-key",
    };
    expect(() => SettingsPayloadSchema.parse(input)).not.toThrow();
  });

  it("rejects unknown keys (strict)", () => {
    expect(() =>
      SettingsPayloadSchema.parse({ HACKER_KEY: "value" })
    ).toThrow();
  });
});

// ─── PaginationParams ─────────────────────────

describe("PaginationParamsSchema", () => {
  it("coerces string values to numbers", () => {
    const result = PaginationParamsSchema.parse({ page: "3", pageSize: "10" });
    expect(result.page).toBe(3);
    expect(result.pageSize).toBe(10);
  });

  it("uses defaults when undefined", () => {
    const result = PaginationParamsSchema.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it("rejects page < 1", () => {
    expect(() => PaginationParamsSchema.parse({ page: 0 })).toThrow();
  });
});

// ─── TEDNoticeQuery ───────────────────────────

describe("TEDNoticeQuerySchema", () => {
  it("accepts valid query", () => {
    const result = TEDNoticeQuerySchema.parse({ id: "87654-2026" });
    expect(result.format).toBe("html"); // default
  });

  it("rejects missing id", () => {
    expect(() => TEDNoticeQuerySchema.parse({})).toThrow();
  });
});

// ─── formatZodError ───────────────────────────

describe("formatZodError", () => {
  it("formats ZodError into API response shape", () => {
    try {
      CreateOfferRequestSchema.parse({});
    } catch (err) {
      if (err instanceof z.ZodError) {
        const formatted = formatZodError(err);
        expect(formatted.error).toBe("Validation failed");
        expect(formatted.details).toBeInstanceOf(Array);
        expect(formatted.details.length).toBeGreaterThan(0);
        expect(formatted.details[0]).toHaveProperty("path");
        expect(formatted.details[0]).toHaveProperty("message");
      }
    }
  });
});
