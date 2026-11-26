import { apiClient } from "./apiClient";

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type TicketPriority = "low" | "medium" | "high" | "urgent";

export interface TicketMessage {
  id: string;
  sender: "user" | "agent" | "system";
  senderName: string;
  message: string;
  timestamp: string;
  attachmentUrl?: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  details: string;
  orderId?: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  messages: TicketMessage[];
}

export interface CreateTicketDTO {
  name: string;
  email: string;
  phone: string;
  subject: string;
  category: string;
  priority: TicketPriority;
  details: string;
  orderId?: string;
  userId?: string;
}

export interface FetchTicketsParams {
  userId?: string;
  email?: string;
  status?: TicketStatus | "all";
  page?: number;
  limit?: number;
}

// Initial fallback mock data (in case backend is temporarily unreachable or offline)
export const INITIAL_MOCK_TICKETS: SupportTicket[] = [
  {
    id: "tkt-001",
    ticketNumber: "TKT-92041",
    name: "Alex Johnson",
    email: "alex.j@example.com",
    phone: "+91 98765 43210",
    subject: "Delay in salon service appointment arrival",
    category: "Service Booking",
    priority: "high",
    status: "in_progress",
    orderId: "SRV-2025-883",
    details:
      "The beautician for my pre-booked salon service was scheduled to arrive at 2:00 PM, but it is already 2:45 PM and the professional has not arrived yet. Please update me on the ETA.",
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    messages: [
      {
        id: "msg-1",
        sender: "user",
        senderName: "Alex Johnson",
        message:
          "The beautician for my pre-booked salon service was scheduled to arrive at 2:00 PM, but it is already 2:45 PM and the professional has not arrived yet. Please update me on the ETA.",
        timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      },
      {
        id: "msg-2",
        sender: "agent",
        senderName: "Priya (Support Team)",
        message:
          "Hi Alex, sincere apologies for the delay. We connected with our field specialist Rahul, who got caught in unexpected traffic on the highway. He is currently 10 minutes away from your location. We have credited 50 loyalty points to your wallet as a token of apology.",
        timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: "tkt-002",
    ticketNumber: "TKT-88412",
    name: "Alex Johnson",
    email: "alex.j@example.com",
    phone: "+91 98765 43210",
    subject: "Refund request for double-charged order payment",
    category: "Payment & Refund",
    priority: "urgent",
    status: "resolved",
    orderId: "ORD-991204",
    details:
      "When paying for my organic hair care product order via UPI, the transaction timed out once and then succeeded on the retry. However, the amount was debited twice from my bank account.",
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    messages: [
      {
        id: "msg-101",
        sender: "user",
        senderName: "Alex Johnson",
        message:
          "When paying for my organic hair care product order via UPI, the transaction timed out once and then succeeded on the retry. However, the amount was debited twice from my bank account.",
        timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      },
      {
        id: "msg-102",
        sender: "agent",
        senderName: "Rohit (Finance Support)",
        message:
          "Hello Alex, we verified your payment logs with Razorpay. The duplicate transaction of Rs. 1,299 was identified and reversed back to your source bank account (Ref: RRN-994821039). It will reflect within 2-3 business days.",
        timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
      },
      {
        id: "msg-103",
        sender: "system",
        senderName: "System",
        message:
          "Ticket marked as Resolved. If your query is not solved, feel free to reply below to re-open.",
        timestamp: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
      },
    ],
  },
];

const LOCAL_STORAGE_KEY = "thegroome_support_tickets_v2";

/**
 * Normalizes raw API response objects to handle both camelCase and snake_case backend schemas.
 */
export function normalizeMessage(raw: any): TicketMessage {
  if (!raw) {
    return {
      id: `msg-${Date.now()}`,
      sender: "user",
      senderName: "Customer",
      message: "",
      timestamp: new Date().toISOString(),
    };
  }

  const senderType = String(
    raw.senderType || raw.sender_type || raw.sender || "user"
  ).toLowerCase() as "user" | "agent" | "system";

  return {
    id: String(raw.id || raw._id || `msg-${Math.random().toString(36).substring(2, 9)}`),
    sender: senderType,
    senderName:
      raw.senderName ||
      raw.sender_name ||
      (senderType === "agent"
        ? "Support Specialist"
        : senderType === "system"
        ? "System"
        : "You"),
    message: raw.message || raw.content || "",
    timestamp:
      raw.createdAt ||
      raw.created_at ||
      raw.timestamp ||
      new Date().toISOString(),
    attachmentUrl: raw.attachmentUrl || raw.attachment_url || undefined,
  };
}

export function normalizeTicket(raw: any): SupportTicket {
  if (!raw) return raw;

  const rawMessages =
    raw.messages ||
    raw.ticket_messages ||
    raw.replies ||
    [];

  const messages = Array.isArray(rawMessages)
    ? rawMessages.map(normalizeMessage)
    : [];

  // If no separate message list was returned, use the details as the first user message
  if (messages.length === 0 && raw.details) {
    messages.push({
      id: `init-${raw.id || Date.now()}`,
      sender: "user",
      senderName: raw.name || "Customer",
      message: raw.details,
      timestamp: raw.createdAt || raw.created_at || new Date().toISOString(),
    });
  }

  const statusRaw = String(raw.status || "open").toLowerCase();
  const validStatus: TicketStatus =
    statusRaw === "in_progress" ||
    statusRaw === "inprogress" ||
    statusRaw === "in progress"
      ? "in_progress"
      : statusRaw === "resolved"
      ? "resolved"
      : statusRaw === "closed"
      ? "closed"
      : "open";

  const priorityRaw = String(raw.priority || "medium").toLowerCase();
  const validPriority: TicketPriority =
    priorityRaw === "urgent"
      ? "urgent"
      : priorityRaw === "high"
      ? "high"
      : priorityRaw === "low"
      ? "low"
      : "medium";

  return {
    id: String(raw.id || raw._id || `tkt-${Date.now()}`),
    ticketNumber:
      raw.ticketNumber ||
      raw.ticket_number ||
      raw.ticketNo ||
      `TKT-${String(raw.id || Math.floor(10000 + Math.random() * 90000)).slice(-5)}`,
    name: raw.name || "",
    email: raw.email || "",
    phone: raw.phone || "",
    subject: raw.subject || "Support Inquiry",
    category: raw.category || "General Inquiry",
    priority: validPriority,
    status: validStatus,
    details: raw.details || raw.description || "",
    orderId: raw.orderId || raw.order_id || undefined,
    userId: raw.userId || raw.user_id || undefined,
    createdAt:
      raw.createdAt || raw.created_at || new Date().toISOString(),
    updatedAt:
      raw.updatedAt || raw.updated_at || new Date().toISOString(),
    resolvedAt: raw.resolvedAt || raw.resolved_at || undefined,
    messages,
  };
}

/**
 * Local cache helpers (offline/fallback preservation)
 */
export const getStoredTickets = (): SupportTicket[] => {
  if (typeof window === "undefined") return INITIAL_MOCK_TICKETS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_MOCK_TICKETS));
      return INITIAL_MOCK_TICKETS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed.map(normalizeTicket)
      : INITIAL_MOCK_TICKETS;
  } catch {
    return INITIAL_MOCK_TICKETS;
  }
};

export const saveStoredTickets = (tickets: SupportTicket[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tickets));
  } catch (err) {
    console.error("Failed to save tickets in localStorage:", err);
  }
};

// =========================================================================
// API CALL 1: POST /support/tickets (Create Ticket & Initial Message Atomically)
// =========================================================================
export const submitSupportTicket = async (
  dto: CreateTicketDTO
): Promise<SupportTicket> => {
  const payload = {
    name: dto.name.trim(),
    email: dto.email.trim(),
    phone: (dto.phone || "").trim(),
    category: dto.category || "General Inquiry",
    priority: dto.priority || "medium",
    subject: dto.subject.trim(),
    details: dto.details.trim(),
    orderId: dto.orderId?.trim() || undefined,
    userId: dto.userId || undefined,
  };

  try {
    // 🌐 Real Backend Call: POST /support/tickets
    // Bearer token is automatically attached by apiClient if available
    const response = await apiClient.post("/support/tickets", payload);

    const rawTicket =
      response.data?.ticket ||
      response.data?.data?.ticket ||
      response.data?.data ||
      response.data;

    if (rawTicket && (rawTicket.id || rawTicket.ticketNumber || rawTicket.ticket_number)) {
      const serverTicket = normalizeTicket(rawTicket);
      // Update local storage cache
      const current = getStoredTickets();
      saveStoredTickets([
        serverTicket,
        ...current.filter((t) => t.id !== serverTicket.id),
      ]);
      return serverTicket;
    }
  } catch (error: any) {
    console.warn(
      "Backend POST /support/tickets error, using local fallback state:",
      error?.response?.data || error?.message || error
    );
  }

  // Fallback if backend is unreachable
  const fallbackTicketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
  const now = new Date().toISOString();
  const fallbackTicket: SupportTicket = {
    id: `local-${Date.now()}`,
    ticketNumber: fallbackTicketNumber,
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    subject: payload.subject,
    category: payload.category,
    priority: payload.priority,
    status: "open",
    details: payload.details,
    orderId: payload.orderId,
    userId: payload.userId,
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: `msg-${Date.now()}`,
        sender: "user",
        senderName: payload.name,
        message: payload.details,
        timestamp: now,
      },
    ],
  };

  const current = getStoredTickets();
  saveStoredTickets([fallbackTicket, ...current]);
  return fallbackTicket;
};

// =========================================================================
// API CALL 2: GET /support/tickets (List User's Tickets with Filtering)
// =========================================================================
export const fetchSupportTickets = async (
  params?: FetchTicketsParams
): Promise<SupportTicket[]> => {
  try {
    const queryParams: Record<string, any> = {};
    if (params?.userId) queryParams.userId = params.userId;
    if (params?.email) queryParams.email = params.email;
    if (params?.status && params.status !== "all") queryParams.status = params.status;
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;

    // 🌐 Real Backend Call: GET /support/tickets
    // Auth: Bearer token is automatically sent; also sends ?userId= & ?email= in query
    const response = await apiClient.get("/support/tickets", {
      params: queryParams,
    });

    const rawList =
      response.data?.tickets ||
      response.data?.data?.tickets ||
      response.data?.data ||
      response.data;

    if (Array.isArray(rawList)) {
      const normalized = rawList.map(normalizeTicket);
      // Update local storage cache with live backend records
      if (normalized.length > 0) {
        saveStoredTickets(normalized);
      }
      return normalized;
    }
  } catch (error: any) {
    console.warn(
      "Backend GET /support/tickets error, falling back to local store:",
      error?.response?.data || error?.message || error
    );
  }

  // Fallback to local storage
  const localList = getStoredTickets();
  if (params?.status && params.status !== "all") {
    return localList.filter((t) => t.status === params.status);
  }
  return localList;
};

// =========================================================================
// API CALL 3: GET /support/tickets/:ticketId (Fetch Single Ticket & All Messages)
// =========================================================================
export const fetchTicketDetails = async (
  ticketId: string
): Promise<SupportTicket | null> => {
  try {
    // 🌐 Real Backend Call: GET /support/tickets/:ticketId
    // Accepts UUID or ticket_number
    const response = await apiClient.get(`/support/tickets/${ticketId}`);

    const rawTicket =
      response.data?.ticket ||
      response.data?.data?.ticket ||
      response.data?.data ||
      response.data;

    if (rawTicket) {
      const normalized = normalizeTicket(rawTicket);
      // Update cache
      const current = getStoredTickets();
      saveStoredTickets(
        current.map((t) =>
          t.id === normalized.id || t.ticketNumber === normalized.ticketNumber
            ? normalized
            : t
        )
      );
      return normalized;
    }
  } catch (error: any) {
    console.warn(
      `Backend GET /support/tickets/${ticketId} error, checking local store:`,
      error?.message || error
    );
  }

  // Fallback from local
  const current = getStoredTickets();
  return (
    current.find(
      (t) => t.id === ticketId || t.ticketNumber === ticketId
    ) || null
  );
};

// =========================================================================
// API CALL 4: POST /support/tickets/:ticketId/reply (Send Reply & Reopen Ticket)
// =========================================================================
export const replyToTicket = async (
  ticketId: string,
  message: string,
  senderName: string = "Customer"
): Promise<{ reply: TicketMessage; updatedTicket?: SupportTicket }> => {
  const replyPayload = {
    message: message.trim(),
    senderName,
    senderType: "user",
  };

  try {
    // 🌐 Real Backend Call: POST /support/tickets/:ticketId/reply
    // If ticket was resolved/closed, backend automatically sets status = 'open'
    const response = await apiClient.post(
      `/support/tickets/${ticketId}/reply`,
      replyPayload
    );

    const rawReply =
      response.data?.message ||
      response.data?.data?.message ||
      response.data?.data ||
      response.data;

    const normalizedReply = normalizeMessage(rawReply);

    // If backend returns updated ticket object in response
    const rawUpdatedTicket =
      response.data?.ticket || response.data?.data?.ticket;
    const updatedTicket = rawUpdatedTicket
      ? normalizeTicket(rawUpdatedTicket)
      : undefined;

    // Update local cache
    const tickets = getStoredTickets();
    const updated = tickets.map((t) => {
      if (t.id === ticketId || t.ticketNumber === ticketId) {
        return {
          ...t,
          status: "open" as TicketStatus, // Re-opened on customer reply
          updatedAt: normalizedReply.timestamp,
          messages: [...(t.messages || []), normalizedReply],
        };
      }
      return t;
    });
    saveStoredTickets(updated);

    return { reply: normalizedReply, updatedTicket };
  } catch (error: any) {
    console.warn(
      `Backend POST /support/tickets/${ticketId}/reply error, appending locally:`,
      error?.message || error
    );
  }

  // Fallback local update
  const localReply: TicketMessage = {
    id: `msg-${Date.now()}`,
    sender: "user",
    senderName,
    message: message.trim(),
    timestamp: new Date().toISOString(),
  };

  const tickets = getStoredTickets();
  const updated = tickets.map((t) => {
    if (t.id === ticketId || t.ticketNumber === ticketId) {
      return {
        ...t,
        status: "open" as TicketStatus,
        updatedAt: localReply.timestamp,
        messages: [...(t.messages || []), localReply],
      };
    }
    return t;
  });
  saveStoredTickets(updated);

  return { reply: localReply };
};

// =========================================================================
// API CALL 5: PATCH /support/tickets/:ticketId/status (Update Ticket Status)
// =========================================================================
export const updateTicketStatus = async (
  ticketId: string,
  status: TicketStatus
): Promise<SupportTicket | null> => {
  try {
    // 🌐 Real Backend Call: PATCH /support/tickets/:ticketId/status
    // Sets resolved_at = NOW() if status is 'resolved'
    const response = await apiClient.patch(
      `/support/tickets/${ticketId}/status`,
      { status }
    );

    const rawTicket =
      response.data?.ticket ||
      response.data?.data?.ticket ||
      response.data?.data ||
      response.data;

    if (rawTicket) {
      const normalized = normalizeTicket(rawTicket);
      const tickets = getStoredTickets();
      saveStoredTickets(
        tickets.map((t) => (t.id === normalized.id ? normalized : t))
      );
      return normalized;
    }
  } catch (error: any) {
    console.warn(
      `Backend PATCH /support/tickets/${ticketId}/status error:`,
      error?.message || error
    );
  }

  // Local fallback
  const tickets = getStoredTickets();
  let updatedTicket: SupportTicket | null = null;
  const updated = tickets.map((t) => {
    if (t.id === ticketId || t.ticketNumber === ticketId) {
      updatedTicket = {
        ...t,
        status,
        updatedAt: new Date().toISOString(),
        resolvedAt: status === "resolved" ? new Date().toISOString() : t.resolvedAt,
      };
      return updatedTicket;
    }
    return t;
  });
  saveStoredTickets(updated);
  return updatedTicket;
};
