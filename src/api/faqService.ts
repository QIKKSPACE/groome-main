import { apiClient } from "./apiClient";

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  userType: string;
  order: number;
}

/**
 * Normalizes FAQ entries from camelCase or snake_case backend payloads.
 */
export function normalizeFaqItem(raw: any, index: number): FaqItem {
  return {
    id: String(raw?.id ?? raw?._id ?? `faq-${index}`),
    category: String(
      raw?.category || raw?.topic || raw?.tag || raw?.section || "General"
    ),
    question: String(raw?.question || raw?.title || ""),
    answer: String(raw?.answer || raw?.description || raw?.content || ""),
    userType: String(raw?.userType || raw?.user_type || "USER").toUpperCase(),
    order: Number(
      raw?.order ?? raw?.sortOrder ?? raw?.sort_order ?? raw?.display_order ?? index
    ),
  };
}

function extractFaqArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.faqs)) return data.faqs;
  if (Array.isArray(data?.data?.faqs)) return data.data.faqs;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

/**
 * GET /faqs?userType=USER (public read route)
 */
export async function fetchFaqs(userType: string = "USER"): Promise<FaqItem[]> {
  const normalizedType = userType.trim().toUpperCase() || "USER";

  const response = await apiClient.get("/faqs", {
    params: { userType: normalizedType },
    useAuth: false,
  } as any);

  const rawList = extractFaqArray(response.data);
  return rawList
    .filter((item) => item?.isActive !== false && item?.is_active !== false)
    .map(normalizeFaqItem)
    .filter((item) => item.question.trim().length > 0)
    .sort((a, b) => a.order - b.order);
}

/**
 * GET /faqs/type/:userType (alternative public read route)
 */
export async function fetchFaqsByType(
  userType: string = "USER"
): Promise<FaqItem[]> {
  const normalizedType = userType.trim().toUpperCase() || "USER";

  const response = await apiClient.get(
    `/faqs/type/${encodeURIComponent(normalizedType)}`,
    { useAuth: false } as any
  );

  const rawList = extractFaqArray(response.data);
  return rawList
    .filter((item) => item?.isActive !== false && item?.is_active !== false)
    .map(normalizeFaqItem)
    .filter((item) => item.question.trim().length > 0)
    .sort((a, b) => a.order - b.order);
}
