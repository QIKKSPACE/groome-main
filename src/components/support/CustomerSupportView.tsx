"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Headphones,
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  ChevronRight,
  User,
  Mail,
  Phone,
  HelpCircle,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  FileText,
  X,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  LifeBuoy,
  PhoneCall,
  Calendar,
  Info,
  Paperclip,
  MessageCircle,
  MessageSquareHeart,
  BadgeCheck,
  ArrowUpRight,
  Zap,
  Lock,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/toast";
import SupportFaqSection from "./SupportFaqSection";
import SupportFeedbackSection from "./SupportFeedbackSection";
import {
  SupportTicket,
  TicketStatus,
  TicketPriority,
  CreateTicketDTO,
  fetchSupportTickets,
  submitSupportTicket,
  replyToTicket,
  fetchTicketDetails,
  updateTicketStatus,
} from "@/api/supportService";

interface CustomerSupportViewProps {
  source?: "profile" | "standalone";
}

const CATEGORIES = [
  { id: "Service Booking", label: "Service Booking & Slots", icon: "✂️" },
  { id: "Order & Delivery", label: "Product Order & Delivery", icon: "🛍️" },
  { id: "Payment & Refund", label: "Payments, Refunds & Wallet", icon: "💳" },
  { id: "Account & Profile", label: "Account & Security", icon: "👤" },
  { id: "Mall & Vendor", label: "Digital Mall & Partners", icon: "🏢" },
  { id: "Technical Issue", label: "App & Technical Support", icon: "⚙️" },
  { id: "General Inquiry", label: "General Feedback & Query", icon: "💬" },
];

const QUICK_SUBJECTS = [
  "Delay in beautician/service arrival",
  "Refund for cancelled booking",
  "Need to reschedule service slot",
  "Product received is damaged or wrong",
  "Payment debited but order not confirmed",
  "Inquiry regarding digital mall franchise",
];

export default function CustomerSupportView({
  source = "standalone",
}: CustomerSupportViewProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"create" | "tickets" | "faq" | "feedback">("create");

  // Form State
  const [form, setForm] = useState<CreateTicketDTO>({
    name: "",
    email: "",
    phone: "",
    subject: "",
    category: "Service Booking",
    priority: "medium",
    details: "",
    orderId: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isEditingProfileFields, setIsEditingProfileFields] = useState(false);
  const [mockAttachmentName, setMockAttachmentName] = useState<string | null>(null);

  // Tickets State
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoadingTickets, setIsLoadingTickets] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");

  // Selected Ticket Modal
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [isLoadingTicketDetails, setIsLoadingTicketDetails] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ✅ Auto-fill from userAuth profile (defaults user.phone)
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || "",
        email: prev.email || user.email || "",
        phone: user.phone || prev.phone || "",
        userId: user.id,
      }));
    }
  }, [user]);

  // Load tickets on mount and on user switch (calls GET /support/tickets)
  const loadTickets = async () => {
    setIsLoadingTickets(true);
    try {
      const data = await fetchSupportTickets({
        userId: user?.id,
        email: user?.email,
      });
      setTickets(data);
    } catch (err) {
      console.error("Failed to load tickets:", err);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [user?.id, user?.email]);

  // Open ticket modal & fetch live conversation from GET /support/tickets/:ticketId
  const handleOpenTicketModal = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setIsLoadingTicketDetails(true);
    try {
      const freshTicket = await fetchTicketDetails(ticket.id || ticket.ticketNumber);
      if (freshTicket) {
        setSelectedTicket(freshTicket);
        setTickets((prev) =>
          prev.map((t) =>
            t.id === freshTicket.id || t.ticketNumber === freshTicket.ticketNumber
              ? freshTicket
              : t
          )
        );
      }
    } catch (err) {
      console.warn("Failed to fetch fresh ticket thread:", err);
    } finally {
      setIsLoadingTicketDetails(false);
    }
  };

  // Change status (calls PATCH /support/tickets/:ticketId/status)
  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!selectedTicket) return;
    setIsUpdatingStatus(true);
    try {
      const updated = await updateTicketStatus(selectedTicket.id, newStatus);
      if (updated) {
        setSelectedTicket(updated);
        setTickets((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t))
        );
        showToast(
          `Ticket #${updated.ticketNumber} marked as ${newStatus}.`,
          "success"
        );
      }
    } catch (err) {
      showToast("Failed to update ticket status.", "error");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Form Change Handler
  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    if (formErrors[name]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Form Validation (Phone is not filled by user; verified by backend)
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!form.name.trim()) errors.name = "Full name is required";
    if (!form.email.trim()) {
      errors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Please enter a valid email address";
    }

    if (!form.subject.trim()) {
      errors.subject = "Subject is required";
    } else if (form.subject.trim().length < 5) {
      errors.subject = "Subject must be at least 5 characters";
    }

    if (!form.details.trim()) {
      errors.details = "Please describe your query or issue in detail";
    } else if (form.details.trim().length < 15) {
      errors.details = "Please provide at least 15 characters of detail";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showToast("Please review the highlighted fields.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      // ✅ user?.phone is the default phone number sent to backend
      const defaultPhone = user?.phone?.trim() || form.phone?.trim() || "";
      const createdTicket = await submitSupportTicket({
        ...form,
        phone: defaultPhone,
        userId: user?.id,
      });

      showToast(
        `Support ticket #${createdTicket.ticketNumber} created successfully!`,
        "success"
      );

      // Add to ticket list
      setTickets((prev) => [createdTicket, ...prev]);

      // Reset form (preserving user default phone)
      setForm((prev) => ({
        ...prev,
        phone: user?.phone || prev.phone || "",
        subject: "",
        details: "",
        orderId: "",
      }));
      setMockAttachmentName(null);

      // Transition to tickets view and inspect
      setActiveTab("tickets");
      setSelectedTicket(createdTicket);
    } catch (err: any) {
      showToast(
        err?.message || "Failed to submit ticket. Please try again.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reply Submission in Modal (calls POST /support/tickets/:ticketId/reply)
  const handleSendReply = async () => {
    if (!selectedTicket || !replyMessage.trim()) return;

    setIsSendingReply(true);
    try {
      const senderName = user?.name || form.name || "Customer";
      const { reply: newReply, updatedTicket } = await replyToTicket(
        selectedTicket.id,
        replyMessage,
        senderName
      );

      const refreshedTicket: SupportTicket = updatedTicket || {
        ...selectedTicket,
        status: "open", // Reopens ticket to 'open' if customer replies to a resolved/closed ticket
        messages: [...(selectedTicket.messages || []), newReply],
        updatedAt: newReply.timestamp,
      };

      setSelectedTicket(refreshedTicket);
      setTickets((prev) =>
        prev.map((t) => (t.id === selectedTicket.id ? refreshedTicket : t))
      );

      setReplyMessage("");
      showToast("Reply sent to customer care specialist.", "success");
    } catch (err) {
      showToast("Failed to send reply.", "error");
    } finally {
      setIsSendingReply(false);
    }
  };

  // Filtered Tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const matchesStatus =
        statusFilter === "all" ? true : t.status === statusFilter;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.details.toLowerCase().includes(q) ||
        (t.orderId && t.orderId.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [tickets, statusFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = tickets.length;
    const openCount = tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress"
    ).length;
    const resolvedCount = tickets.filter(
      (t) => t.status === "resolved" || t.status === "closed"
    ).length;
    return { total, openCount, resolvedCount };
  }, [tickets]);

  // Copy Ticket ID helper
  const handleCopy = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Status Styling Helper (High Contrast Guaranteed)
  const getStatusBadge = (status: TicketStatus) => {
    switch (status) {
      case "open":
        return {
          label: "Open Request",
          classes: "bg-amber-50 text-amber-900 border-amber-300 font-bold",
          dot: "bg-amber-500",
        };
      case "in_progress":
        return {
          label: "In Progress",
          classes: "bg-sky-50 text-sky-900 border-sky-300 font-bold",
          dot: "bg-sky-500 animate-pulse",
        };
      case "resolved":
        return {
          label: "Resolved",
          classes: "bg-emerald-50 text-emerald-900 border-emerald-300 font-bold",
          dot: "bg-emerald-600",
        };
      case "closed":
        return {
          label: "Closed",
          classes: "bg-slate-100 text-slate-800 border-slate-300 font-semibold",
          dot: "bg-slate-500",
        };
    }
  };

  // Priority Styling Helper (High Contrast Guaranteed)
  const getPriorityBadge = (priority: TicketPriority) => {
    switch (priority) {
      case "urgent":
        return {
          label: "Urgent",
          classes: "bg-rose-50 text-rose-800 border-rose-300 font-bold",
          dot: "bg-rose-600",
        };
      case "high":
        return {
          label: "High",
          classes: "bg-amber-50 text-amber-900 border-amber-300 font-bold",
          dot: "bg-amber-600",
        };
      case "medium":
        return {
          label: "Normal",
          classes: "bg-sky-50 text-sky-900 border-sky-300 font-semibold",
          dot: "bg-sky-600",
        };
      case "low":
        return {
          label: "Low",
          classes: "bg-slate-100 text-slate-800 border-slate-300 font-medium",
          dot: "bg-slate-500",
        };
    }
  };

  // Date Formatter Helper
  const formatDate = (isoString?: string) => {
    if (!isoString) return "Recently";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  // User Monogram
  const userInitials = useMemo(() => {
    if (!user?.name) return "U";
    return user.name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }, [user?.name]);

  return (
    <div
      className="min-h-screen text-slate-900 pb-32 sm:pb-24 font-sans antialiased overflow-x-hidden"
      style={{ backgroundColor: "#f8fafc", color: "#0f172a" }}
    >
      {/* 1. Top Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex items-center justify-between text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 sm:gap-2 text-slate-600 font-medium truncate max-w-[70%] sm:max-w-none">
            <Link
              href="/"
              className="hover:text-slate-950 transition-colors shrink-0"
            >
              The Groome
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {source === "profile" && (
              <>
                <Link
                  href="/profile"
                  className="hover:text-slate-950 transition-colors shrink-0 hidden sm:inline"
                >
                  My Profile
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
              </>
            )}
            <span className="font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 truncate">
              Support
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {source === "profile" ? (
              <Link
                href="/profile"
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-black bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full transition-all border border-slate-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Back to</span> Dashboard
              </Link>
            ) : (
              <Link
                href="/profile/track-order"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-full transition-all border border-emerald-200"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Track Orders</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 2. Executive Hero Header (Mobile-Optimized) */}
      <section className="bg-white border-b border-slate-200 pt-6 sm:pt-12 pb-8 sm:pb-12 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] sm:text-xs font-bold text-emerald-800 mb-3 sm:mb-4 shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              <span>24/7 Priority Support Active</span>
              <span className="text-emerald-300">•</span>
              <span className="text-emerald-700 font-semibold">&lt; 4m Response</span>
            </div>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-950 leading-tight mb-2 sm:mb-3">
              How can we help you?
            </h1>

            <p className="text-slate-600 text-xs sm:text-base leading-relaxed max-w-2xl font-normal">
              Get rapid assistance for salon appointments, service bookings, orders, and
              instant refunds from our dedicated resolution team.
            </p>
          </div>

          {/* 3 VIP Contact Channels (Horizontal Scroll on Mobile, Grid on Desktop) */}
          <div className="flex sm:grid sm:grid-cols-3 gap-3 sm:gap-4 mt-5 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-100 overflow-x-auto no-scrollbar snap-x pb-1">
            {/* Channel 1: WhatsApp */}
            <a
              href="https://wa.me/918856812975?text=Hi%20The%20Groome%20Support%2C%20I%20need%20assistance%20with%20my%20account."
              target="_blank"
              rel="noopener noreferrer"
              className="group min-w-[240px] sm:min-w-0 flex-1 p-3.5 sm:p-5 rounded-2xl bg-slate-50/70 hover:bg-emerald-50/40 border border-slate-200 hover:border-emerald-300 transition-all duration-200 shadow-2xs hover:shadow-md snap-start"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold border border-emerald-200">
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                  Instant <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base mb-0.5 group-hover:text-emerald-800 transition-colors">
                WhatsApp Live Chat
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-snug">
                Connect with our senior team in real time.
              </p>
            </a>

            {/* Channel 2: Toll-Free Helpline */}
            <a
              href="tel:+918856812975"
              className="group min-w-[240px] sm:min-w-0 flex-1 p-3.5 sm:p-5 rounded-2xl bg-slate-50/70 hover:bg-sky-50/40 border border-slate-200 hover:border-sky-300 transition-all duration-200 shadow-2xs hover:shadow-md snap-start"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold border border-sky-200">
                  <PhoneCall className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[11px] font-bold text-sky-700 bg-sky-100/80 px-2 py-0.5 rounded-full border border-sky-200">
                  8 AM – 10 PM
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base mb-0.5 group-hover:text-sky-800 transition-colors">
                Toll-Free Helpline
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-snug font-mono">
                +91 88568 12975 • Dedicated queue
              </p>
            </a>

            {/* Channel 3: Executive Email */}
            <a
              href="mailto:support@thegroome.com"
              className="group min-w-[240px] sm:min-w-0 flex-1 p-3.5 sm:p-5 rounded-2xl bg-slate-50/70 hover:bg-amber-50/40 border border-slate-200 hover:border-amber-300 transition-all duration-200 shadow-2xs hover:shadow-md snap-start"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold border border-amber-200">
                  <Mail className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full border border-amber-200">
                  &lt; 2h SLA
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-sm sm:text-base mb-0.5 group-hover:text-amber-800 transition-colors">
                Email Desk
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-snug font-mono truncate">
                support@thegroome.com
              </p>
            </a>
          </div>
        </div>
      </section>

      {/* 3. Floating Segmented Navigation Tabs (Responsive Grid on Mobile) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 -mt-5 sm:-mt-6 relative z-20">
        <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-1.5 sm:p-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
          {/* Segmented Buttons */}
          <div className="grid grid-cols-2 sm:flex items-center gap-1 sm:gap-2 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab("create")}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeTab === "create"
                  ? "shadow-sm"
                  : "text-slate-700 hover:text-black hover:bg-slate-100"
              }`}
              style={
                activeTab === "create"
                  ? { backgroundColor: "#0f172a", color: "#ffffff" }
                  : {}
              }
            >
              <Send className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Raise Ticket</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("tickets");
                loadTickets();
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeTab === "tickets"
                  ? "shadow-sm"
                  : "text-slate-700 hover:text-black hover:bg-slate-100"
              }`}
              style={
                activeTab === "tickets"
                  ? { backgroundColor: "#0f172a", color: "#ffffff" }
                  : {}
              }
            >
              <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">Tickets</span>
              {stats.total > 0 && (
                <span
                  className={`text-[10px] sm:text-xs font-black px-1.5 sm:px-2 py-0.5 rounded-full shrink-0 ${
                    activeTab === "tickets"
                      ? "bg-white/25 text-white"
                      : "bg-slate-200 text-slate-800"
                  }`}
                >
                  {stats.total}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("faq")}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeTab === "faq"
                  ? "shadow-sm"
                  : "text-slate-700 hover:text-black hover:bg-slate-100"
              }`}
              style={
                activeTab === "faq"
                  ? { backgroundColor: "#0f172a", color: "#ffffff" }
                  : {}
              }
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">FAQ</span>
            </button>

            <button
              onClick={() => setActiveTab("feedback")}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeTab === "feedback"
                  ? "shadow-sm"
                  : "text-slate-700 hover:text-black hover:bg-slate-100"
              }`}
              style={
                activeTab === "feedback"
                  ? { backgroundColor: "#0f172a", color: "#ffffff" }
                  : {}
              }
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">Feedback</span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-600 font-semibold pr-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>100% Quality Resolution Guarantee</span>
          </div>
        </div>
      </div>

      {/* 4. Main Body Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        {/* ========================================================================= */}
        {/* TAB 1: FORM VIEW                                                          */}
        {/* ========================================================================= */}
        {activeTab === "create" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Form Main Column */}
            <div className="lg:col-span-8 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-9 relative overflow-hidden">
              {/* Top Accent Stripe */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500" />

              {/* Form Heading */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 sm:pb-6 border-b border-slate-100">
                <div>
                  <h2 className="text-lg sm:text-2xl font-black text-slate-950 tracking-tight">
                    Submit a Support Request
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    Provide the details below so our team can assist you immediately.
                  </p>
                </div>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full self-start sm:self-auto border border-slate-200">
                  Required fields <span className="text-rose-600 font-bold">*</span>
                </span>
              </div>

              {/* PROFILE AUTO-FILL BANNER */}
              <div className="my-4 sm:my-6">
                {user ? (
                  <div className="p-3.5 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shadow-xs shrink-0">
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs sm:text-sm font-extrabold text-emerald-950 truncate">
                            {user.name || "Authenticated Customer"}
                          </h4>
                          <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full shrink-0">
                            <BadgeCheck className="w-3 h-3" /> Auto-Filled
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-emerald-800 mt-0.5 font-medium truncate">
                          Details synced from account ({user.email || user.phone})
                        </p>
                      </div>
                    </div>

                   
                  </div>
                ) : (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5">
                    <Info className="w-4 h-4 sm:w-5 sm:h-5 text-sky-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-sky-950">
                      <p className="font-bold">Submitting as a guest?</p>
                      <p className="text-sky-800 mt-0.5 leading-relaxed">
                        Fill in your name and email below, or{" "}
                        <Link
                          href="/auth"
                          className="font-bold text-sky-900 underline hover:text-black"
                        >
                          sign in
                        </Link>{" "}
                        to auto-fill your profile.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* FORM FIELDS */}
              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                {/* 1. Name, Email, Phone Number */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 sm:mb-2">
                      Full Name <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        disabled={Boolean(user && !isEditingProfileFields)}
                        placeholder="John Doe"
                        className={`w-full pl-10 pr-4 py-2.5 text-base sm:text-sm rounded-xl border outline-hidden transition-all duration-150 ${
                          user && !isEditingProfileFields
                            ? "bg-slate-100 border-slate-200 text-slate-800 font-medium cursor-not-allowed"
                            : "bg-white border-slate-300 text-slate-900 font-medium focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 shadow-2xs"
                        } ${formErrors.name ? "border-rose-400 bg-rose-50/20" : ""}`}
                      />
                    </div>
                    {formErrors.name && (
                      <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {formErrors.name}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 sm:mb-2">
                      Email Address <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        disabled={Boolean(user && !isEditingProfileFields)}
                        placeholder="john@example.com"
                        className={`w-full pl-10 pr-4 py-2.5 text-base sm:text-sm rounded-xl border outline-hidden transition-all duration-150 ${
                          user && !isEditingProfileFields
                            ? "bg-slate-100 border-slate-200 text-slate-800 font-medium cursor-not-allowed"
                            : "bg-white border-slate-300 text-slate-900 font-medium focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 shadow-2xs"
                        } ${formErrors.email ? "border-rose-400 bg-rose-50/20" : ""}`}
                      />
                    </div>
                    {formErrors.email && (
                      <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {formErrors.email}
                      </p>
                    )}
                  </div>

                  {/* Phone Number (Non-editable, +91 Visible, Remaining Digits Hidden) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Phone Number
                      </label>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Lock className="w-2.5 h-2.5 text-emerald-700" /> Verified
                      </span>
                    </div>

                    <div className="relative flex items-center">
                      <div className="w-full pl-3.5 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100/90 text-slate-800 text-sm font-mono flex items-center justify-between cursor-not-allowed select-none shadow-2xs">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="font-extrabold text-slate-900">+91</span>
                          <span className="tracking-widest text-slate-500 font-black">
                            {user?.phone
                              ? `••••• ••${user.phone.replace(/\D/g, "").slice(-3) || "•••"}`
                              : "••••• •••••"}
                          </span>
                        </div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded">
                          {user?.phone ? "Profile Default" : "Auto-Linked"}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Account phone ({user?.phone ? `+91 ${user.phone.replace(/^\+91/, "").slice(-4).padStart(10, "•")}` : "+91 ••••• •••••"}) defaults automatically to backend.
                    </p>
                  </div>
                </div>

                {/* 2. Category & Priority Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
                  {/* Category */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 sm:mb-2">
                      Issue Category <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 transition-all shadow-2xs font-semibold text-slate-900 cursor-pointer"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.icon} {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority Level (Responsive 2x2 on Mobile, 4-col on Desktop) */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Priority Level
                      </label>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Resolution Urgency
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(["low", "medium", "high", "urgent"] as TicketPriority[]).map((p) => {
                        const isSelected = form.priority === p;
                        const badge = getPriorityBadge(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, priority: p }))}
                            className={`py-2 px-2 text-xs rounded-xl border capitalize transition-all duration-150 flex items-center justify-center gap-1.5 cursor-pointer font-bold ${
                              isSelected
                                ? "shadow-sm scale-[1.02]"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 font-semibold"
                            }`}
                            style={
                              isSelected
                                ? { backgroundColor: "#0f172a", color: "#ffffff", borderColor: "#0f172a" }
                                : {}
                            }
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isSelected ? "bg-emerald-400" : badge.dot
                              }`}
                            />
                            <span>{p}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 3. Reference / Order ID (Optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Order / Booking Reference ID{" "}
                      <span className="text-slate-500 font-normal lowercase">(optional)</span>
                    </label>
                    <span className="text-[11px] text-slate-500 font-mono">
                      e.g. ORD-99210
                    </span>
                  </div>
                  <input
                    type="text"
                    name="orderId"
                    value={form.orderId}
                    onChange={handleChange}
                    placeholder="Enter Order ID or Service Slot Reference if related"
                    className="w-full px-4 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 transition-all shadow-2xs font-mono text-slate-900"
                  />
                </div>

                {/* 4. Subject */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5 sm:mb-2">
                    Subject / Summary <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    placeholder="Briefly state your question or issue"
                    className={`w-full px-4 py-2.5 text-base sm:text-sm rounded-xl border outline-hidden transition-all duration-150 bg-white shadow-2xs font-medium text-slate-900 ${
                      formErrors.subject
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                    }`}
                  />
                  {formErrors.subject && (
                    <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {formErrors.subject}
                    </p>
                  )}

                  {/* Quick Suggestions Chips */}
                  <div className="mt-2.5">
                    <p className="text-[11px] font-bold text-slate-600 mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500" /> Click to auto-fill subjects:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_SUBJECTS.map((qs) => (
                        <button
                          key={qs}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, subject: qs }))}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors font-semibold border border-slate-200 cursor-pointer"
                        >
                          + {qs}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 5. Details / Description */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Issue Details & Description <span className="text-rose-600 font-bold">*</span>
                    </label>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {form.details.length} / 1000 chars
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    name="details"
                    value={form.details}
                    onChange={handleChange}
                    maxLength={1000}
                    placeholder="Please include full context: time of incident, expected resolution, or delivery partner communication..."
                    className={`w-full px-4 py-3 text-base sm:text-sm rounded-2xl border outline-hidden transition-all duration-150 bg-white resize-y shadow-2xs leading-relaxed font-medium text-slate-900 ${
                      formErrors.details
                        ? "border-rose-400 bg-rose-50/20"
                        : "border-slate-300 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                    }`}
                  />
                  {formErrors.details && (
                    <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {formErrors.details}
                    </p>
                  )}
                </div>

                {/* Optional Screenshot Attachment UI */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                    Supporting Attachments{" "}
                    <span className="text-slate-500 font-normal lowercase">(optional)</span>
                  </label>
                  {mockAttachmentName ? (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <div className="flex items-center gap-2 text-slate-900 font-bold truncate">
                        <Paperclip className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">{mockAttachmentName}</span>
                        <span className="text-[11px] text-slate-500 font-normal shrink-0">(Attached)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMockAttachmentName(null)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer shrink-0 ml-2"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 p-3 sm:p-3.5 rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100/70 cursor-pointer text-xs text-slate-600 font-semibold transition-all">
                      <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className="text-center">Attach screenshot or receipt (PNG, JPG, PDF up to 10MB)</span>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setMockAttachmentName(file.name);
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* SUBMIT BUTTON (Ultra-Premium, Mobile-Responsive) */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="group relative w-full sm:w-auto inline-flex items-center justify-center gap-3 font-bold text-sm text-white px-8 py-4 rounded-2xl shadow-[0_10px_25px_-5px_rgba(15,23,42,0.4)] hover:shadow-[0_15px_30px_-5px_rgba(16,185,129,0.35)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] overflow-hidden"
                    style={{
                      background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
                      border: "1px solid rgba(255, 255, 255, 0.15)",
                    }}
                  >
                    {/* Subtle top edge specular highlight */}
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-emerald-400 shrink-0" />
                        <span>Submitting Ticket...</span>
                      </>
                    ) : (
                      <>
                        <span className="flex items-center justify-center w-7 h-7 rounded-xl bg-white/10 text-emerald-400 border border-white/15 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-200 shrink-0">
                          <Send className="w-3.5 h-3.5" />
                        </span>
                        <span className="tracking-wide">Submit Support Ticket</span>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-1 transition-all duration-200 shrink-0" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Protected by 256-bit encryption & Executive SLA</span>
                  </div>
                </div>
              </form>
            </div>

            {/* Side Assistance & Metrics Column */}
            <div className="lg:col-span-4 space-y-4 sm:space-y-6">
              {/* Activity Summary Card */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-7">
                <div className="flex items-center justify-between mb-4 sm:mb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-900 font-bold">
                      <LifeBuoy className="w-5 h-5 text-slate-800" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                        Your Cases Overview
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-500">Real-time status tracking</p>
                    </div>
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-900 font-black px-2.5 py-1 rounded-full border border-slate-200">
                    {stats.total} total
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 sm:p-4">
                    <span className="text-[11px] sm:text-xs font-bold text-amber-900 block mb-0.5 sm:mb-1">
                      Active / Review
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-amber-950 font-mono">
                      {stats.openCount}
                    </span>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 sm:p-4">
                    <span className="text-[11px] sm:text-xs font-bold text-emerald-900 block mb-0.5 sm:mb-1">
                      Resolved
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-emerald-950 font-mono">
                      {stats.resolvedCount}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveTab("tickets");
                    loadTickets();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-extrabold text-xs transition-colors cursor-pointer border border-slate-200"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-700" />
                  View All Previous Tickets →
                </button>
              </div>

              {/* Service SLA Commitment */}
              <div
                className="rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-lg border border-slate-800"
                style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-white text-sm sm:text-base">
                    Our Customer Care Charter
                  </h3>
                </div>

                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Urgent Issues:</strong> Assessed by a senior supervisor in &lt; 15 mins.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Professional Delay:</strong> Backup specialist dispatched if delay exceeds 20 mins.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Payment Reversals:</strong> Automated payment trace with Razorpay banking rails.
                    </span>
                  </li>
                </ul>
              </div>

              {/* WhatsApp Support Card */}
              <div
                className="rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-md border border-emerald-800"
                style={{ backgroundColor: "#064e3b", color: "#ffffff" }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                    WA
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Need Immediate Help?
                    </h4>
                    <p className="text-xs text-emerald-200">Direct concierge WhatsApp line</p>
                  </div>
                </div>

                <a
                  href="https://wa.me/918856812975?text=Hi%2C%20I%20need%20urgent%20support%20from%20The%20Groome%20desk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3.5 block text-center w-full py-2.5 font-bold text-xs rounded-xl shadow-xs transition-colors hover:bg-slate-100"
                  style={{ backgroundColor: "#ffffff", color: "#064e3b" }}
                >
                  Start Live Chat Now
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PREVIOUS TICKETS LIST                                              */}
        {/* ========================================================================= */}
        {activeTab === "tickets" && (
          <div className="space-y-4 sm:space-y-6">
            {/* Search and Filter Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-5 flex flex-col md:flex-row gap-3 sm:gap-4 items-center justify-between">
              {/* Search input */}
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by ticket #, subject or keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 text-base sm:text-sm bg-slate-50 border border-slate-200 rounded-xl outline-hidden focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 text-slate-900 font-medium transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Status Filter Buttons (Scrollable on small mobile) */}
              <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto no-scrollbar py-1">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "open", label: "Open" },
                    { key: "in_progress", label: "In Progress" },
                    { key: "resolved", label: "Resolved" },
                    { key: "closed", label: "Closed" },
                  ] as const
                ).map(({ key, label }) => {
                  const isActive = statusFilter === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setStatusFilter(key)}
                      className={`text-xs px-3 py-1.5 sm:py-2 rounded-xl font-bold transition-all duration-150 cursor-pointer shrink-0 ${
                        isActive
                          ? "shadow-xs"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-black border border-slate-200"
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: "#0f172a", color: "#ffffff" }
                          : {}
                      }
                    >
                      {label}
                    </button>
                  );
                })}

                <button
                  onClick={loadTickets}
                  title="Reload tickets"
                  className="p-1.5 sm:p-2 text-slate-600 hover:text-black hover:bg-slate-100 rounded-xl transition-colors shrink-0 ml-auto md:ml-1 cursor-pointer border border-slate-200"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      isLoadingTickets ? "animate-spin text-emerald-600" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Tickets List */}
            {isLoadingTickets ? (
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-12 sm:p-16 text-center shadow-xs">
                <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-700">
                  Retrieving your support records...
                </p>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-10 sm:p-16 text-center max-w-lg mx-auto shadow-xs">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-slate-100 text-slate-500 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-slate-200">
                  <Headphones className="w-7 h-7 sm:w-8 sm:h-8 text-slate-700" />
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mb-1">
                  No Support Records Found
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed">
                  {searchQuery || statusFilter !== "all"
                    ? "No tickets match your filter criteria. Try resetting filters."
                    : "You do not have any open or previous customer support cases."}
                </p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setActiveTab("create");
                  }}
                  className="inline-flex items-center gap-2 font-bold text-xs px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl transition-all shadow-md cursor-pointer"
                  style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
                >
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  Submit a Support Ticket
                </button>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                {filteredTickets.map((ticket) => {
                  const statusInfo = getStatusBadge(ticket.status);
                  const priorityInfo = getPriorityBadge(ticket.priority);

                  return (
                    <div
                      key={ticket.id}
                      onClick={() => handleOpenTicketModal(ticket)}
                      className="group bg-white rounded-2xl sm:rounded-3xl border border-slate-200 hover:border-slate-400 p-4 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer relative overflow-hidden"
                    >
                      {/* Left Accent Stripe */}
                      <div
                        className={`absolute left-0 top-0 bottom-0 w-1.5 sm:w-2 ${
                          ticket.status === "resolved"
                            ? "bg-emerald-500"
                            : ticket.status === "in_progress"
                            ? "bg-sky-500"
                            : ticket.status === "open"
                            ? "bg-amber-500"
                            : "bg-slate-300"
                        }`}
                      />

                      {/* Header Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          {/* Ticket Number Badge */}
                          <div className="flex items-center gap-1 bg-slate-100 group-hover:bg-slate-200 text-slate-900 text-xs font-mono font-bold px-2 py-0.5 rounded-lg transition-colors border border-slate-200">
                            <span>#{ticket.ticketNumber}</span>
                            <button
                              onClick={(e) => handleCopy(ticket.ticketNumber, e)}
                              className="text-slate-400 hover:text-black ml-0.5 cursor-pointer p-0.5"
                              title="Copy Ticket ID"
                            >
                              {copiedId === ticket.ticketNumber ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>

                          {/* Status Badge */}
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs border ${statusInfo.classes}`}
                          >
                            <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${statusInfo.dot}`} />
                            {statusInfo.label}
                          </span>

                          {/* Priority Badge */}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] border ${priorityInfo.classes}`}
                          >
                            {priorityInfo.label}
                          </span>

                          {/* Category Badge */}
                          <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md truncate max-w-[150px]">
                            {ticket.category}
                          </span>
                        </div>

                        {/* Date */}
                        <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-500 font-medium">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{formatDate(ticket.createdAt)}</span>
                        </div>
                      </div>

                      {/* Subject */}
                      <h3 className="font-extrabold text-slate-950 text-sm sm:text-lg mb-1 sm:mb-2 group-hover:text-emerald-800 transition-colors leading-snug">
                        {ticket.subject}
                      </h3>

                      {/* Details Preview */}
                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed mb-3 sm:mb-4 font-normal">
                        {ticket.details}
                      </p>

                      {/* Footer Row */}
                      <div className="pt-2.5 sm:pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2.5">
                          {ticket.orderId && (
                            <span className="font-mono bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md font-bold text-[11px]">
                              Ref: {ticket.orderId}
                            </span>
                          )}
                          <span className="flex items-center gap-1 text-slate-600 font-bold text-[11px] sm:text-xs">
                            <MessageSquare className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400" />
                            {ticket.messages?.length || 1} response
                            {(ticket.messages?.length || 1) > 1 ? "s" : ""}
                          </span>
                        </div>

                        <span className="font-black text-slate-900 group-hover:translate-x-1 transition-transform flex items-center gap-1 text-xs">
                          Inspect Discussion →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: FAQ KNOWLEDGE BASE                                                */}
        {/* ========================================================================= */}
        {activeTab === "faq" && (
          <SupportFaqSection onSwitchToCreate={() => setActiveTab("create")} />
        )}

        {/* ========================================================================= */}
        {/* TAB 4: FEEDBACK SYSTEM                                                    */}
        {/* ========================================================================= */}
        {activeTab === "feedback" && <SupportFeedbackSection />}
      </main>

      {/* ========================================================================= */}
      {/* TICKET DETAIL & REPLY CONVERSATION MODAL (Mobile Bottom Sheet / Desktop Modal) */}
      {/* ========================================================================= */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div
                  className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg"
                  style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
                >
                  #{selectedTicket.ticketNumber}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    getStatusBadge(selectedTicket.status).classes
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      getStatusBadge(selectedTicket.status).dot
                    }`}
                  />
                  {getStatusBadge(selectedTicket.status).label}
                </span>

                {isLoadingTicketDetails && (
                  <span className="hidden sm:flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                    <RefreshCw className="w-3 h-3 animate-spin text-emerald-600" />
                    Syncing...
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* Status action toggle */}
                {selectedTicket.status !== "resolved" ? (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleStatusChange("resolved")}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 sm:px-3 py-1 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Resolved</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleStatusChange("open")}
                    className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 px-2.5 sm:px-3 py-1 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Reopen</span>
                  </button>
                )}

                <button
                  onClick={() => setSelectedTicket(null)}
                  className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-500 hover:text-black flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body / Conversation History */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6 flex-1 bg-white">
              {/* Title & Metadata */}
              <div>
                <h3 className="text-base sm:text-xl font-black text-slate-950 mb-1.5 sm:mb-2 leading-tight">
                  {selectedTicket.subject}
                </h3>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-600">
                  <span className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md text-slate-800 font-bold">
                    {selectedTicket.category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold border ${
                      getPriorityBadge(selectedTicket.priority).classes
                    }`}
                  >
                    {getPriorityBadge(selectedTicket.priority).label}
                  </span>
                  {selectedTicket.orderId && (
                    <span className="bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md font-mono font-bold">
                      Ref: {selectedTicket.orderId}
                    </span>
                  )}
                  <span className="text-slate-500 font-medium">
                    Opened {formatDate(selectedTicket.createdAt)}
                  </span>
                </div>
              </div>

              {/* Progress Milestones Stepper */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 sm:p-4">
                <p className="text-[10px] sm:text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2.5">
                  Resolution Progress
                </p>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-emerald-800 font-bold text-[11px] sm:text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Submitted</span>
                  </div>
                  <div className="h-0.5 flex-1 mx-1.5 sm:mx-2 bg-emerald-400" />
                  <div
                    className={`flex items-center gap-1 font-bold text-[11px] sm:text-xs ${
                      selectedTicket.status !== "open"
                        ? "text-sky-800"
                        : "text-slate-400"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>In Review</span>
                  </div>
                  <div
                    className={`h-0.5 flex-1 mx-1.5 sm:mx-2 ${
                      selectedTicket.status === "resolved" ||
                      selectedTicket.status === "closed"
                        ? "bg-emerald-400"
                        : "bg-slate-200"
                    }`}
                  />
                  <div
                    className={`flex items-center gap-1 font-bold text-[11px] sm:text-xs ${
                      selectedTicket.status === "resolved" ||
                      selectedTicket.status === "closed"
                        ? "text-emerald-800"
                        : "text-slate-400"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Resolved</span>
                  </div>
                </div>
              </div>

              {/* Conversation Messages */}
              <div>
                <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                  Communication History
                </p>
                <div className="space-y-3 sm:space-y-4">
                  {selectedTicket.messages && selectedTicket.messages.length > 0 ? (
                    selectedTicket.messages.map((msg) => {
                      const isUser = msg.sender === "user";
                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-2 sm:gap-3 ${
                            isUser ? "flex-row-reverse" : "flex-row"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-black shadow-xs ${
                              isUser
                                ? "bg-slate-900 text-white"
                                : "bg-emerald-700 text-white"
                            }`}
                          >
                            {isUser ? "You" : "CS"}
                          </div>
                          <div
                            className={`max-w-[85%] rounded-2xl p-3 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                              isUser
                                ? "text-white rounded-tr-xs shadow-md"
                                : "bg-slate-100 text-slate-900 rounded-tl-xs border border-slate-200"
                            }`}
                            style={
                              isUser
                                ? { backgroundColor: "#0f172a", color: "#ffffff" }
                                : {}
                            }
                          >
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <span
                                className={`text-[11px] sm:text-xs font-bold ${
                                  isUser ? "text-emerald-300" : "text-emerald-900"
                                }`}
                              >
                                {msg.senderName}
                              </span>
                              <span
                                className={`text-[9px] sm:text-[10px] ${
                                  isUser ? "text-slate-300" : "text-slate-500"
                                } font-mono`}
                              >
                                {formatDate(msg.timestamp)}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap">{msg.message}</p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="bg-slate-50 rounded-2xl p-3 sm:p-4 text-xs sm:text-sm text-slate-800 border border-slate-200">
                      {selectedTicket.details}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer / Reply Box (High-End Send Button) */}
            <div className="p-3 sm:p-5 border-t border-slate-200 bg-slate-50">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type a reply or update..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendReply();
                    }
                  }}
                  className="flex-1 px-3.5 py-2.5 text-base sm:text-sm bg-white border border-slate-300 rounded-xl outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 shadow-2xs font-medium text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleSendReply}
                  disabled={!replyMessage.trim() || isSendingReply}
                  className="group relative inline-flex items-center justify-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm text-white px-4 sm:px-6 py-2.5 rounded-xl shadow-[0_8px_20px_-4px_rgba(15,23,42,0.35)] hover:shadow-[0_12px_25px_-4px_rgba(16,185,129,0.3)] transition-all duration-150 disabled:opacity-40 cursor-pointer active:scale-[0.98] shrink-0"
                  style={{
                    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                  }}
                >
                  {isSendingReply ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  ) : (
                    <Send className="w-3.5 h-3.5 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                  )}
                  <span>Reply</span>
                </button>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1.5 pl-1">
                Your message is sent directly to the assigned resolution desk.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
