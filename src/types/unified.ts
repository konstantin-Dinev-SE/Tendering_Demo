export type TenderSource = "TED" | "CAIS_EOP";

export interface UnifiedTender {
  id: string;
  source: TenderSource;
  sourceId: string;
  publicationNumber?: string;

  title: string;
  description?: string;
  noticeType?: string;
  procedureType?: string;

  publicationDate?: string;
  deadlineDate?: string;

  country?: string;
  countryName?: string;
  region?: string;
  city?: string;

  cpvCodes?: { code: string; description?: string }[];

  buyer?: {
    name: string;
    officialName?: string;
    country?: string;
    city?: string;
    email?: string;
    phone?: string;
    website?: string;
  };

  value?: {
    amount?: number;
    currency?: string;
    excludingVAT?: boolean;
  };

  contractType?: string;
  contractDuration?: string;

  noticeUrl?: string;
  documentUrls?: string[];
  buyerProfileUrl?: string;

  /** Language-keyed download links (3-letter TED codes → URLs) */
  pdfLinks?: Record<string, string>;
  signedPdfLinks?: Record<string, string>;
  htmlLinks?: Record<string, string>;

  languages?: string[];
  isElectronicAuction?: boolean;
  isFrameworkAgreement?: boolean;
}

export interface UnifiedSearchFilters {
  query?: string;
  countries?: string[];
  cpvCodes?: string[];
  dateFrom?: string;
  dateTo?: string;
  deadlineFrom?: string;
  deadlineTo?: string;
  minValue?: number;
  maxValue?: number;
  noticeType?: string;
  procedureType?: string;
  sources?: TenderSource[];
  page?: number;
  pageSize?: number;
}

export interface UnifiedSearchResult {
  results: UnifiedTender[];
  totalResults: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sources: {
    ted?: { count: number; error?: string };
    caisEop?: { count: number; error?: string };
  };
}
