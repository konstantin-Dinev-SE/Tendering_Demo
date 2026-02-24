import { NextResponse } from "next/server";

/**
 * GET /api/docs
 *
 * Returns the OpenAPI 3.1 specification for the E-Procurement Platform API.
 * This enables external consumers to understand and integrate with the API.
 */
export async function GET() {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "E-Procurement Platform API",
      version: "1.0.0",
      description:
        "EU (TED) & Bulgarian (CAIS-EOP) procurement tender search, management, offer submission, and contract lifecycle API. " +
        "This API provides unified access to European procurement data from TED (Tenders Electronic Daily) and the Bulgarian CAIS-EOP system.",
      contact: {
        name: "E-Procurement Platform",
      },
    },
    servers: [
      {
        url: "/api",
        description: "Relative API base path",
      },
    ],
    tags: [
      { name: "Search", description: "Unified tender search across TED and CAIS-EOP" },
      { name: "Tenders", description: "CAIS-EOP tender management" },
      { name: "Offers", description: "Offer/bid creation, validation, and submission" },
      { name: "Contracts", description: "Contract lifecycle management" },
      { name: "TED", description: "TED Europa notice validation and visualisation" },
      { name: "Nomenclature", description: "CPV codes and procedure types" },
      { name: "Files", description: "Document upload and download" },
      { name: "Config", description: "System configuration and health" },
      { name: "Auth", description: "Authentication verification" },
    ],
    components: {
      securitySchemes: {
        apiKey: {
          type: "http",
          scheme: "bearer",
          description:
            "API key authentication. Set API_AUTH_SECRET in .env.local and pass as Bearer token. " +
            "Required for protected routes (offers, contracts, files, settings).",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: { type: "string" },
            details: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  path: { type: "string" },
                  message: { type: "string" },
                },
              },
            },
          },
        },
        Pagination: {
          type: "object",
          properties: {
            page: { type: "integer", minimum: 1 },
            pageSize: { type: "integer", minimum: 1, maximum: 100 },
          },
        },
        UnifiedTender: {
          type: "object",
          properties: {
            id: { type: "string", description: "Prefixed ID: ted_<id> or cais_<id>" },
            source: { type: "string", enum: ["TED", "CAIS_EOP"] },
            sourceId: { type: "string" },
            publicationNumber: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            noticeType: { type: "string" },
            procedureType: { type: "string" },
            publicationDate: { type: "string", format: "date-time" },
            deadlineDate: { type: "string", format: "date-time" },
            country: { type: "string" },
            countryName: { type: "string" },
            cpvCodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  code: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
            buyer: {
              type: "object",
              properties: {
                name: { type: "string" },
                officialName: { type: "string" },
                email: { type: "string" },
                website: { type: "string" },
              },
            },
            value: {
              type: "object",
              properties: {
                amount: { type: "number" },
                currency: { type: "string" },
                excludingVAT: { type: "boolean" },
              },
            },
            noticeUrl: { type: "string" },
          },
        },
        UnifiedSearchFilters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Free text search" },
            countries: { type: "array", items: { type: "string" }, description: "ISO country codes (2 or 3 letter)" },
            cpvCodes: { type: "array", items: { type: "string" }, description: "CPV classification codes" },
            dateFrom: { type: "string", format: "date" },
            dateTo: { type: "string", format: "date" },
            deadlineFrom: { type: "string", format: "date" },
            deadlineTo: { type: "string", format: "date" },
            minValue: { type: "number" },
            maxValue: { type: "number" },
            noticeType: { type: "string" },
            procedureType: { type: "string" },
            sources: { type: "array", items: { type: "string", enum: ["TED", "CAIS_EOP"] } },
            page: { type: "integer", minimum: 1, default: 1 },
            pageSize: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        },
        UnifiedSearchResult: {
          type: "object",
          properties: {
            results: { type: "array", items: { $ref: "#/components/schemas/UnifiedTender" } },
            totalResults: { type: "integer" },
            page: { type: "integer" },
            pageSize: { type: "integer" },
            totalPages: { type: "integer" },
            sources: {
              type: "object",
              properties: {
                ted: { type: "object", properties: { count: { type: "integer" }, error: { type: "string" } } },
                caisEop: { type: "object", properties: { count: { type: "integer" }, error: { type: "string" } } },
              },
            },
          },
        },
        Tender: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            description: { type: "string" },
            status: { type: "string", enum: ["draft", "published", "open", "closed", "cancelled", "awarded", "completed"] },
            estimatedValue: { type: "number" },
            currency: { type: "string" },
            cpvCodes: { type: "array", items: { type: "string" } },
            procedureType: { type: "string" },
            contractingAuthority: { type: "string" },
            publicationDate: { type: "string", format: "date-time" },
            submissionDeadline: { type: "string", format: "date-time" },
          },
        },
        TenderSearchFilters: {
          type: "object",
          properties: {
            cpvCodes: { type: "array", items: { type: "string" } },
            publicationDateFrom: { type: "string" },
            publicationDateTo: { type: "string" },
            minValue: { type: "number" },
            maxValue: { type: "number" },
            status: { type: "array", items: { type: "string" } },
            contractingAuthority: { type: "string" },
            procedureType: { type: "array", items: { type: "string" } },
            pageSize: { type: "integer", minimum: 1, maximum: 100 },
            pageNumber: { type: "integer", minimum: 1 },
            sortBy: { type: "string" },
            sortOrder: { type: "string", enum: ["asc", "desc"] },
          },
        },
        Offer: {
          type: "object",
          properties: {
            id: { type: "string" },
            tenderId: { type: "string" },
            offerType: { type: "string" },
            status: { type: "string", enum: ["draft", "validated", "submitted", "accepted", "rejected", "withdrawn"] },
            technicalProposal: {
              type: "object",
              properties: {
                description: { type: "string" },
                methodology: { type: "string" },
                timeline: { type: "string" },
              },
            },
            financialProposal: {
              type: "object",
              properties: {
                totalValue: { type: "number" },
                currency: { type: "string" },
                breakdown: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      description: { type: "string" },
                      amount: { type: "number" },
                    },
                  },
                },
              },
            },
            submittedAt: { type: "string", format: "date-time" },
          },
        },
        CreateOfferRequest: {
          type: "object",
          required: ["tenderId", "offerType"],
          properties: {
            tenderId: { type: "string" },
            offerType: { type: "string" },
            technicalProposal: { type: "object" },
            financialProposal: { type: "object" },
            documents: { type: "array", items: { type: "object" } },
          },
        },
        SubmitOfferRequest: {
          type: "object",
          required: ["digitalSignature", "signingCertificate"],
          properties: {
            digitalSignature: { type: "string", description: "Base64 digital signature" },
            signingCertificate: { type: "string", description: "Base64 signing certificate" },
            encryptionKey: { type: "string" },
          },
        },
        Contract: {
          type: "object",
          properties: {
            id: { type: "string" },
            tenderId: { type: "string" },
            offerId: { type: "string" },
            status: { type: "string", enum: ["draft", "pending_signature", "active", "completed", "terminated", "amended"] },
            value: { type: "number" },
            currency: { type: "string" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
            signedAt: { type: "string", format: "date-time" },
          },
        },
        CreateContractRequest: {
          type: "object",
          required: ["tenderId", "offerId", "contractDetails"],
          properties: {
            tenderId: { type: "string" },
            offerId: { type: "string" },
            contractDetails: {
              type: "object",
              required: ["value", "startDate", "endDate"],
              properties: {
                value: { type: "number" },
                startDate: { type: "string" },
                endDate: { type: "string" },
                paymentTerms: { type: "string" },
                performanceGuarantee: { type: "number" },
              },
            },
          },
        },
        SignContractRequest: {
          type: "object",
          required: ["partyType", "digitalSignature", "signingCertificate"],
          properties: {
            partyType: { type: "string", enum: ["contractor", "authority"] },
            digitalSignature: { type: "string" },
            signingCertificate: { type: "string" },
            timestamp: { type: "string" },
          },
        },
        ContractPayment: {
          type: "object",
          properties: {
            id: { type: "string" },
            invoiceNumber: { type: "string" },
            amount: { type: "number" },
            description: { type: "string" },
            status: { type: "string" },
            paidAt: { type: "string", format: "date-time" },
          },
        },
        ConfigStatus: {
          type: "object",
          properties: {
            configured: { type: "boolean" },
            baseUrl: { type: "string" },
            hasClientId: { type: "boolean" },
            hasClientSecret: { type: "boolean" },
            hasOrgGuid: { type: "boolean" },
            hasUserGuid: { type: "boolean" },
            hasTedApiKey: { type: "boolean" },
          },
        },
        CPVCode: {
          type: "object",
          properties: {
            code: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
          },
        },
        ProcedureType: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            description: { type: "string" },
          },
        },
      },
    },
    paths: {
      "/search": {
        post: {
          tags: ["Search"],
          summary: "Unified tender search",
          description: "Search across TED Europa and CAIS-EOP simultaneously with deduplication, sorting, and merged pagination.",
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UnifiedSearchFilters" } } },
          },
          responses: {
            "200": { description: "Search results", content: { "application/json": { schema: { $ref: "#/components/schemas/UnifiedSearchResult" } } } },
            "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          },
        },
      },
      "/tenders": {
        post: {
          tags: ["Tenders"],
          summary: "Search CAIS-EOP tenders",
          description: "Search tenders in the Bulgarian CAIS-EOP system with filters.",
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/TenderSearchFilters" } } },
          },
          responses: {
            "200": { description: "Paginated tenders" },
            "400": { description: "Validation error" },
          },
        },
      },
      "/tenders/public": {
        get: {
          tags: ["Tenders"],
          summary: "List public tenders",
          description: "Get publicly available tenders (no authentication required).",
          parameters: [
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "pageSize", in: "query", schema: { type: "integer", default: 20, maximum: 100 } },
          ],
          responses: {
            "200": { description: "Paginated public tenders" },
          },
        },
      },
      "/tenders/{id}": {
        get: {
          tags: ["Tenders"],
          summary: "Get tender details",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Tender details", content: { "application/json": { schema: { $ref: "#/components/schemas/Tender" } } } },
          },
        },
      },
      "/tenders/{id}/documents": {
        get: {
          tags: ["Tenders"],
          summary: "Get tender documents",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "List of tender documents" },
          },
        },
      },
      "/offers": {
        get: {
          tags: ["Offers"],
          summary: "List offers",
          security: [{ apiKey: [] }],
          parameters: [
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "pageSize", in: "query", schema: { type: "integer", default: 20 } },
          ],
          responses: {
            "200": { description: "Paginated offers" },
            "401": { description: "Unauthorized" },
          },
        },
        post: {
          tags: ["Offers"],
          summary: "Create a new offer",
          security: [{ apiKey: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreateOfferRequest" } } },
          },
          responses: {
            "200": { description: "Created offer", content: { "application/json": { schema: { $ref: "#/components/schemas/Offer" } } } },
            "400": { description: "Validation error" },
            "401": { description: "Unauthorized" },
          },
        },
      },
      "/offers/{id}": {
        get: {
          tags: ["Offers"],
          summary: "Get offer details",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Offer details", content: { "application/json": { schema: { $ref: "#/components/schemas/Offer" } } } },
          },
        },
        put: {
          tags: ["Offers"],
          summary: "Update an offer",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: { required: true, content: { "application/json": { schema: { type: "object" } } } },
          responses: {
            "200": { description: "Updated offer" },
            "400": { description: "Validation error" },
          },
        },
      },
      "/offers/{id}/validate": {
        post: {
          tags: ["Offers"],
          summary: "Validate an offer",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description: "Validation result",
              content: { "application/json": { schema: { type: "object", properties: { isValid: { type: "boolean" }, errors: { type: "array", items: { type: "string" } } } } } },
            },
          },
        },
      },
      "/offers/{id}/submit": {
        post: {
          tags: ["Offers"],
          summary: "Submit an offer with digital signature",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/SubmitOfferRequest" } } },
          },
          responses: {
            "200": { description: "Submitted offer" },
            "400": { description: "Validation error" },
          },
        },
      },
      "/contracts": {
        get: {
          tags: ["Contracts"],
          summary: "List contracts",
          security: [{ apiKey: [] }],
          parameters: [
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "pageSize", in: "query", schema: { type: "integer", default: 20 } },
          ],
          responses: {
            "200": { description: "Paginated contracts" },
            "401": { description: "Unauthorized" },
          },
        },
        post: {
          tags: ["Contracts"],
          summary: "Create a new contract",
          security: [{ apiKey: [] }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/CreateContractRequest" } } },
          },
          responses: {
            "200": { description: "Created contract", content: { "application/json": { schema: { $ref: "#/components/schemas/Contract" } } } },
            "400": { description: "Validation error" },
          },
        },
      },
      "/contracts/{id}": {
        get: {
          tags: ["Contracts"],
          summary: "Get contract details",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Contract details", content: { "application/json": { schema: { $ref: "#/components/schemas/Contract" } } } },
          },
        },
      },
      "/contracts/{id}/sign": {
        post: {
          tags: ["Contracts"],
          summary: "Sign a contract",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/SignContractRequest" } } },
          },
          responses: {
            "200": { description: "Signed contract" },
            "400": { description: "Validation error" },
          },
        },
      },
      "/contracts/{id}/payments": {
        get: {
          tags: ["Contracts"],
          summary: "Get contract payments",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description: "Contract payments",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/ContractPayment" } } } },
            },
          },
        },
      },
      "/ted/config": {
        get: {
          tags: ["TED"],
          summary: "Get TED integration status",
          responses: {
            "200": {
              description: "TED configuration status",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      hasApiKey: { type: "boolean" },
                      searchAvailable: { type: "boolean" },
                      validationAvailable: { type: "boolean" },
                      visualisationAvailable: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/ted/validate": {
        post: {
          tags: ["TED"],
          summary: "Validate a TED notice",
          description: "Validate eForms XML against TED Business Rules. Provide either XML content or a publication number.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    xml: { type: "string", description: "Notice XML content" },
                    publicationNumber: { type: "string", description: "TED publication number, e.g. 87654-2026" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Validation result" },
            "400": { description: "Must provide xml or publicationNumber" },
          },
        },
      },
      "/ted/render": {
        post: {
          tags: ["TED"],
          summary: "Render a TED notice as HTML or PDF",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    xml: { type: "string" },
                    publicationNumber: { type: "string" },
                    format: { type: "string", enum: ["html", "pdf"], default: "html" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Rendered content" },
          },
        },
      },
      "/ted/notice": {
        get: {
          tags: ["TED"],
          summary: "Download a TED notice",
          description: "Proxy for downloading TED notices (avoids CORS). Returns raw XML, HTML, or PDF.",
          parameters: [
            { name: "id", in: "query", required: true, schema: { type: "string" }, description: "Publication number" },
            { name: "format", in: "query", schema: { type: "string", enum: ["xml", "html", "pdf"], default: "html" } },
          ],
          responses: {
            "200": { description: "Notice content in requested format" },
            "400": { description: "Missing id parameter" },
          },
        },
      },
      "/nomenclature/cpv": {
        get: {
          tags: ["Nomenclature"],
          summary: "Search CPV codes",
          parameters: [
            { name: "search", in: "query", schema: { type: "string" }, description: "Search term" },
          ],
          responses: {
            "200": {
              description: "CPV codes",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/CPVCode" } } } },
            },
          },
        },
      },
      "/nomenclature/procedures": {
        get: {
          tags: ["Nomenclature"],
          summary: "List procedure types",
          responses: {
            "200": {
              description: "Procedure types",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/ProcedureType" } } } },
            },
          },
        },
      },
      "/organizations/{id}": {
        get: {
          tags: ["Config"],
          summary: "Get organization details",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Organization details" },
          },
        },
      },
      "/files/upload": {
        post: {
          tags: ["Files"],
          summary: "Upload a file",
          security: [{ apiKey: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: {
                    file: { type: "string", format: "binary" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Uploaded file info",
              content: { "application/json": { schema: { type: "object", properties: { blobId: { type: "string" }, name: { type: "string" } } } } },
            },
          },
        },
      },
      "/files/{id}": {
        get: {
          tags: ["Files"],
          summary: "Download a file",
          security: [{ apiKey: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "File content (binary)" },
          },
        },
      },
      "/config": {
        get: {
          tags: ["Config"],
          summary: "Get system configuration status",
          responses: {
            "200": { description: "Configuration status", content: { "application/json": { schema: { $ref: "#/components/schemas/ConfigStatus" } } } },
          },
        },
      },
      "/auth/verify": {
        get: {
          tags: ["Auth"],
          summary: "Check if authentication is enabled",
          responses: {
            "200": {
              description: "Auth status",
              content: { "application/json": { schema: { type: "object", properties: { authEnabled: { type: "boolean" }, message: { type: "string" } } } } },
            },
          },
        },
        post: {
          tags: ["Auth"],
          summary: "Verify API key",
          security: [{ apiKey: [] }],
          responses: {
            "200": { description: "API key is valid" },
            "401": { description: "Invalid API key" },
          },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
