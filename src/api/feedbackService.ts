import { apiClient } from "./apiClient";

export type FeedbackType =
  | "feedback"
  | "suggestion"
  | "bug"
  | "compliment"
  | "complaint"
  | string;

export interface FeedbackItem {
  id: string;
  feedback: string;
  type: FeedbackType;
  name?: string;
  email?: string;
  phone?: string;
  rating?: number | null;
  userType: string;
  userId?: string | null;
  isReviewed: boolean;
  reviewNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateFeedbackDTO {
  feedback: string;
  type?: FeedbackType;
  name?: string;
  email?: string;
  phone?: string;
  rating?: number;
  userType?: string;
  userId?: string | null;
}

export interface FetchMyFeedbackParams {
  type?: string;
  isReviewed?: "" | "true" | "false";
  page?: number;
  limit?: number;
}

export interface MyFeedbackListResponse {
  items: FeedbackItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Normalizes raw feedback objects from camelCase or snake_case backend payloads.
 */
export function normalizeFeedbackItem(raw: any): FeedbackItem {
  const ratingVal =
    raw?.rating !== undefined && raw?.rating !== null && raw?.rating !== ""
      ? Number(raw.rating)
      : null;

  return {
    id: String(raw?.id ?? raw?._id ?? ""),
    feedback: String(raw?.feedback ?? raw?.message ?? raw?.content ?? ""),
    type: String(raw?.type ?? "feedback").toLowerCase(),
    name: raw?.name || undefined,
    email: raw?.email || undefined,
    phone: raw?.phone || undefined,
    rating:
      ratingVal !== null && !Number.isNaN(ratingVal) && ratingVal >= 1 && ratingVal <= 5
        ? ratingVal
        : null,
    userType: String(raw?.userType ?? raw?.user_type ?? "USER").toUpperCase(),
    userId:
      raw?.userId !== undefined
        ? raw.userId
        : raw?.user_id !== undefined
        ? raw.user_id
        : null,
    isReviewed: Boolean(raw?.isReviewed ?? raw?.is_reviewed ?? false),
    reviewNote:
      raw?.reviewNote ||
      raw?.review_note ||
      raw?.adminNotes ||
      raw?.admin_notes ||
      undefined,
    createdAt:
      raw?.createdAt || raw?.created_at || new Date().toISOString(),
    updatedAt: raw?.updatedAt || raw?.updated_at || undefined,
  };
}

/**
 * POST /feedback (optionalAuth)
 * Attaches Bearer token automatically if logged in; falls back to guest userType/userId otherwise.
 */
export async function submitFeedback(
  dto: CreateFeedbackDTO
): Promise<FeedbackItem> {
  const payload: Record<string, any> = {
    feedback: dto.feedback.trim(),
    type: (dto.type || "feedback").trim().toLowerCase(),
  };

  if (dto.name?.trim()) payload.name = dto.name.trim();
  if (dto.email?.trim()) payload.email = dto.email.trim();
  if (dto.phone?.trim()) payload.phone = dto.phone.trim();
  if (typeof dto.rating === "number" && dto.rating >= 1 && dto.rating <= 5) {
    payload.rating = dto.rating;
  }
  if (dto.userType?.trim()) {
    payload.userType = dto.userType.trim().toUpperCase();
  }
  if (dto.userId !== undefined) {
    payload.userId = dto.userId;
  }

  const response = await apiClient.post("/feedback", payload);
  const rawItem =
    response.data?.feedback ||
    response.data?.data?.feedback ||
    response.data?.data ||
    response.data;

  return normalizeFeedbackItem(rawItem);
}

/**
 * GET /feedback/my?type=&isReviewed=&page=1&limit=20
 * Requires valid Bearer token (returns 401 if unauthenticated).
 */
export async function fetchMyFeedback(
  params: FetchMyFeedbackParams = {}
): Promise<MyFeedbackListResponse> {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;

  const queryParams: Record<string, any> = {
    type: params.type ?? "",
    isReviewed: params.isReviewed ?? "",
    page,
    limit,
  };

  const response = await apiClient.get("/feedback/my", {
    params: queryParams,
  });

  const dataBlock = response.data?.data ?? response.data;
  const rawList = Array.isArray(dataBlock)
    ? dataBlock
    : Array.isArray(dataBlock?.feedbacks)
    ? dataBlock.feedbacks
    : Array.isArray(dataBlock?.feedback)
    ? dataBlock.feedback
    : Array.isArray(dataBlock?.items)
    ? dataBlock.items
    : Array.isArray(response.data?.feedbacks)
    ? response.data.feedbacks
    : Array.isArray(response.data?.items)
    ? response.data.items
    : [];

  const items = rawList.map(normalizeFeedbackItem);

  const pagination =
    response.data?.pagination ||
    response.data?.meta ||
    dataBlock?.pagination ||
    dataBlock?.meta ||
    {};

  const total = Number(
    pagination?.total ??
      pagination?.totalCount ??
      dataBlock?.total ??
      response.data?.total ??
      items.length
  );
  const currentPage = Number(
    pagination?.page ?? dataBlock?.page ?? response.data?.page ?? page
  );
  const currentLimit = Number(
    pagination?.limit ?? dataBlock?.limit ?? response.data?.limit ?? limit
  );
  const totalPages = Math.max(
    1,
    Number(
      pagination?.totalPages ??
        pagination?.total_pages ??
        dataBlock?.totalPages ??
        Math.ceil(total / Math.max(1, currentLimit))
    )
  );

  return {
    items,
    total,
    page: currentPage,
    limit: currentLimit,
    totalPages,
  };
}

/**
 * GET /feedback/my/:id
 * Returns a single feedback submission owned by the authenticated user.
 */
export async function fetchMyFeedbackById(id: string): Promise<FeedbackItem> {
  const response = await apiClient.get(`/feedback/my/${encodeURIComponent(id)}`);
  const rawItem =
    response.data?.feedback ||
    response.data?.data?.feedback ||
    response.data?.data ||
    response.data;

  return normalizeFeedbackItem(rawItem);
}
