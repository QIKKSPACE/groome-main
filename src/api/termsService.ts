import { apiClient } from "./apiClient";

export interface TermSection {
  id: string;
  title: string;
  content: string;
  order: number;
  userType: string;
  effectiveDate?: string;
  updatedAt?: string;
  version?: string;
}

export interface TermsPayload {
  title: string;
  userType: string;
  effectiveDate?: string;
  updatedAt?: string;
  version?: string;
  intro?: string;
  sections: TermSection[];
}

function normalizeSection(raw: any, index: number, fallbackUserType: string): TermSection {
  return {
    id: String(raw?.id ?? raw?._id ?? `term-${index}`),
    title: String(raw?.title || raw?.heading || raw?.name || ""),
    content: String(
      raw?.content || raw?.body || raw?.description || raw?.text || ""
    ),
    order: Number(
      raw?.order ??
        raw?.sectionOrder ??
        raw?.section_order ??
        raw?.sortOrder ??
        raw?.sort_order ??
        index
    ),
    userType: String(
      raw?.userType || raw?.user_type || fallbackUserType
    ).toUpperCase(),
    effectiveDate:
      raw?.effectiveDate || raw?.effective_date || undefined,
    updatedAt: raw?.updatedAt || raw?.updated_at || undefined,
    version: raw?.version ? String(raw.version) : undefined,
  };
}

export function normalizeTermsResponse(
  data: any,
  userType: string = "USER"
): TermsPayload {
  const normalizedType = userType.trim().toUpperCase() || "USER";

  const candidate =
    data?.terms ??
    data?.term ??
    data?.data?.terms ??
    data?.data?.term ??
    data?.data ??
    data;

  // Case 1: Backend returns an array of sections / terms items
  if (Array.isArray(candidate)) {
    const sections = candidate
      .filter((item) => item?.isActive !== false && item?.is_active !== false)
      .map((item, idx) => normalizeSection(item, idx, normalizedType))
      .filter((item) => item.title.trim() || item.content.trim())
      .sort((a, b) => a.order - b.order);

    const first = sections[0];
    return {
      title: "Terms & Conditions",
      userType: normalizedType,
      effectiveDate: first?.effectiveDate || first?.updatedAt,
      updatedAt: first?.updatedAt,
      version: first?.version,
      sections,
    };
  }

  // Case 2: Backend returns a single terms document object (possibly with nested sections)
  if (candidate && typeof candidate === "object") {
    const nestedSections =
      candidate.sections || candidate.items || candidate.clauses;

    if (Array.isArray(nestedSections) && nestedSections.length > 0) {
      const sections = nestedSections
        .map((item: any, idx: number) =>
          normalizeSection(item, idx, normalizedType)
        )
        .filter((item: TermSection) => item.title.trim() || item.content.trim())
        .sort((a: TermSection, b: TermSection) => a.order - b.order);

      return {
        title: String(candidate.title || "Terms & Conditions"),
        userType: String(
          candidate.userType || candidate.user_type || normalizedType
        ).toUpperCase(),
        effectiveDate:
          candidate.effectiveDate ||
          candidate.effective_date ||
          candidate.updatedAt ||
          candidate.updated_at,
        updatedAt: candidate.updatedAt || candidate.updated_at,
        version: candidate.version ? String(candidate.version) : undefined,
        intro: candidate.intro || candidate.summary || undefined,
        sections,
      };
    }

    const singleSection = normalizeSection(candidate, 0, normalizedType);
    return {
      title: singleSection.title || "Terms & Conditions",
      userType: singleSection.userType,
      effectiveDate: singleSection.effectiveDate || singleSection.updatedAt,
      updatedAt: singleSection.updatedAt,
      version: singleSection.version,
      sections:
        singleSection.content.trim() || singleSection.title.trim()
          ? [singleSection]
          : [],
    };
  }

  return {
    title: "Terms & Conditions",
    userType: normalizedType,
    sections: [],
  };
}

/**
 * GET /terms?userType=USER (public read route)
 */
export async function fetchTerms(
  userType: string = "USER"
): Promise<TermsPayload> {
  const normalizedType = userType.trim().toUpperCase() || "USER";

  const response = await apiClient.get("/terms", {
    params: { userType: normalizedType },
    useAuth: false,
  } as any);

  return normalizeTermsResponse(response.data, normalizedType);
}

/**
 * GET /terms/type/:userType (alternative public read route)
 */
export async function fetchTermsByType(
  userType: string = "USER"
): Promise<TermsPayload> {
  const normalizedType = userType.trim().toUpperCase() || "USER";

  const response = await apiClient.get(
    `/terms/type/${encodeURIComponent(normalizedType)}`,
    { useAuth: false } as any
  );

  return normalizeTermsResponse(response.data, normalizedType);
}

/**
 * Fetch terms by userType with /terms/type/:userType fallback on 404
 */
export async function fetchTermsWithFallback(
  userType: string = "USER"
): Promise<TermsPayload> {
  try {
    return await fetchTerms(userType);
  } catch (err: any) {
    if (err?.response?.status === 404) {
      return await fetchTermsByType(userType);
    }
    throw err;
  }
}
