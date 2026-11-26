"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Star,
  Send,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  User,
  Mail,
  Phone,
  MessageSquareHeart,
  BadgeCheck,
  Info,
  Lock,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/toast";
import {
  FeedbackItem,
  FeedbackType,
  submitFeedback,
  fetchMyFeedback,
  fetchMyFeedbackById,
} from "@/api/feedbackService";
import FeedbackDetailModal from "./FeedbackDetailModal";

const FEEDBACK_TYPES: { id: FeedbackType; label: string }[] = [
  { id: "feedback", label: "General Feedback" },
  { id: "suggestion", label: "Suggestion" },
  { id: "compliment", label: "Compliment" },
  { id: "bug", label: "Bug Report" },
  { id: "complaint", label: "Complaint" },
];

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const PAGE_LIMIT = 20;

export default function SupportFeedbackSection() {
  const { user, accessToken } = useAuth();
  const { showToast } = useToast();

  const isAuthenticated = Boolean(user && accessToken);

  // Submission Form State
  const [feedback, setFeedback] = useState("");
  const [type, setType] = useState<FeedbackType>("feedback");
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<FeedbackItem | null>(null);

  // My Feedback History State (Authenticated Only)
  const [myItems, setMyItems] = useState<FeedbackItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isUnauthenticatedError, setIsUnauthenticatedError] = useState(false);
  const [filterType, setFilterType] = useState<string>("");
  const [filterReviewed, setFilterReviewed] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Single Feedback Detail Modal State
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Pre-fill profile info when logged in
  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || "");
      setEmail((prev) => prev || user.email || "");
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const loadMyFeedback = useCallback(async () => {
    if (!isAuthenticated) {
      setMyItems([]);
      setTotalCount(0);
      setTotalPages(1);
      return;
    }

    setIsLoadingHistory(true);
    setHistoryError(null);
    setIsUnauthenticatedError(false);

    try {
      const result = await fetchMyFeedback({
        type: filterType,
        isReviewed: filterReviewed,
        page,
        limit: PAGE_LIMIT,
      });
      setMyItems(result.items);
      setTotalCount(result.total);
      setTotalPages(result.totalPages);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        setIsUnauthenticatedError(true);
        setMyItems([]);
      } else {
        setHistoryError(
          err?.response?.data?.message ||
            "Could not load your feedback history."
        );
      }
    } finally {
      setIsLoadingHistory(false);
    }
  }, [isAuthenticated, filterType, filterReviewed, page]);

  useEffect(() => {
    loadMyFeedback();
  }, [loadMyFeedback]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!feedback.trim()) {
      errors.feedback = "Please enter your feedback before submitting.";
    }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (phone.trim()) {
      const cleaned = phone.replace(/[\s()-]/g, "");
      if (!/^\+?[0-9]{7,15}$/.test(cleaned)) {
        errors.phone = "Please enter a valid phone number (7–15 digits).";
      }
    }

    if (rating !== 0 && (rating < 1 || rating > 5)) {
      errors.rating = "Rating must be between 1 and 5.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast("Please fix the highlighted fields.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedUserType = (user?.role || "USER").toUpperCase();
      const created = await submitFeedback({
        feedback: feedback.trim(),
        type: type || "feedback",
        name: name.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        rating: rating >= 1 && rating <= 5 ? rating : undefined,
        userType: normalizedUserType,
        userId: user?.id ?? null,
      });

      setLastSubmitted(created);
      setFeedback("");
      setRating(0);
      setType("feedback");
      setFormErrors({});
      showToast("Thank you! Your feedback has been submitted.", "success");

      if (isAuthenticated) {
        setPage(1);
        loadMyFeedback();
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to submit feedback. Please try again.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDetail = async (item: FeedbackItem) => {
    setSelectedFeedback(item);
    if (!item.id) return;

    setIsLoadingDetail(true);
    try {
      const fresh = await fetchMyFeedbackById(item.id);
      if (fresh && fresh.id) {
        setSelectedFeedback(fresh);
        setMyItems((prev) =>
          prev.map((entry) => (entry.id === fresh.id ? fresh : entry))
        );
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        showToast("Session expired. Please sign in again.", "error");
      }
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return "Recently";
    try {
      return new Date(isoString).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
      {/* LEFT COLUMN: SUBMIT FEEDBACK FORM */}
      <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 sm:pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-slate-950 tracking-tight flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 shrink-0" />
              <span>Share Your Feedback</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Help us improve The Groome experience with your thoughts, suggestions, or compliments.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full self-start sm:self-auto border border-slate-200 shrink-0">
            Required <span className="text-rose-600 font-bold">*</span>
          </span>
        </div>

        {/* Auth Status Banner */}
        <div className="my-4 sm:my-5">
          {isAuthenticated && user ? (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-950 truncate">
                    {user.name || "Signed-in User"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                    <BadgeCheck className="w-3 h-3" /> Verified Account
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800 mt-0.5 truncate">
                  Linked to your account ({(user.role || "USER").toUpperCase()})
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <div className="text-xs text-sky-950">
                <p className="font-bold">Submitting as a guest</p>
                <p className="text-sky-800 mt-0.5 leading-relaxed">
                  You can submit feedback right away or{" "}
                  <Link
                    href="/auth"
                    className="font-bold text-sky-900 underline hover:text-black"
                  >
                    sign in
                  </Link>{" "}
                  to track your past submissions.
                </p>
              </div>
            </div>
          )}
        </div>

        {lastSubmitted && (
          <div className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-950 flex-1">
              <p className="font-bold">Feedback received!</p>
              <p className="text-emerald-800 mt-0.5">
                Thank you for sharing your <span className="font-semibold capitalize">{lastSubmitted.type}</span>. Our team reviews every submission carefully.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          {/* Feedback Type */}
          <div>
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Feedback Type
            </label>
            <div className="flex flex-wrap gap-2">
              {FEEDBACK_TYPES.map((item) => {
                const selected = type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      selected
                        ? "shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: "#0f172a",
                            color: "#ffffff",
                            borderColor: "#0f172a",
                          }
                        : {}
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Rating (1-5) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Experience Rating{" "}
                <span className="text-slate-500 font-normal lowercase">(optional)</span>
              </label>
              {rating > 0 && (
                <button
                  type="button"
                  onClick={() => setRating(0)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 underline cursor-pointer"
                >
                  Clear rating
                </button>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-2 rounded-2xl">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(rating === star ? 0 : star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          active
                            ? "text-amber-500 fill-amber-400"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              {(hoverRating || rating) > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  <Sparkles className="w-3 h-3" />
                  {RATING_LABELS[hoverRating || rating]} ({hoverRating || rating}/5)
                </span>
              )}
            </div>
            {formErrors.rating && (
              <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                {formErrors.rating}
              </p>
            )}
          </div>

          {/* Feedback Message */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Your Feedback <span className="text-rose-600 font-bold">*</span>
              </label>
              <span className="text-[11px] text-slate-500 font-mono">
                {feedback.length} / 1000 chars
              </span>
            </div>
            <textarea
              rows={4}
              maxLength={1000}
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                if (formErrors.feedback) {
                  setFormErrors((prev) => {
                    const next = { ...prev };
                    delete next.feedback;
                    return next;
                  });
                }
              }}
              placeholder="Tell us what you loved or what we can do better..."
              className={`w-full px-4 py-3 text-base sm:text-sm rounded-2xl border outline-hidden transition-all duration-150 bg-white resize-y shadow-2xs leading-relaxed font-medium text-slate-900 ${
                formErrors.feedback
                  ? "border-rose-400 bg-rose-50/20"
                  : "border-slate-300 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
              }`}
            />
            {formErrors.feedback && (
              <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1 font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                {formErrors.feedback}
              </p>
            )}
          </div>

          {/* Optional Contact Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Name <span className="text-slate-400 font-normal lowercase">(opt.)</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full pl-9 pr-3 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 bg-white text-slate-900 font-medium outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Email <span className="text-slate-400 font-normal lowercase">(opt.)</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formErrors.email) {
                      setFormErrors((prev) => {
                        const next = { ...prev };
                        delete next.email;
                        return next;
                      });
                    }
                  }}
                  placeholder="you@example.com"
                  className={`w-full pl-9 pr-3 py-2.5 text-base sm:text-sm rounded-xl border bg-white text-slate-900 font-medium outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 ${
                    formErrors.email ? "border-rose-400 bg-rose-50/20" : "border-slate-300"
                  }`}
                />
              </div>
              {formErrors.email && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">
                  {formErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                Phone <span className="text-slate-400 font-normal lowercase">(opt.)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (formErrors.phone) {
                      setFormErrors((prev) => {
                        const next = { ...prev };
                        delete next.phone;
                        return next;
                      });
                    }
                  }}
                  placeholder="+91 98765 43210"
                  className={`w-full pl-9 pr-3 py-2.5 text-base sm:text-sm rounded-xl border bg-white text-slate-900 font-medium outline-hidden focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10 ${
                    formErrors.phone ? "border-rose-400 bg-rose-50/20" : "border-slate-300"
                  }`}
                />
              </div>
              {formErrors.phone && (
                <p className="text-[11px] text-rose-600 mt-1 font-semibold">
                  {formErrors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full sm:w-auto inline-flex items-center justify-center gap-2.5 font-bold text-sm text-white px-7 py-3.5 rounded-2xl shadow-[0_10px_25px_-5px_rgba(15,23,42,0.35)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]"
              style={{
                background:
                  "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
              }}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Submitting Feedback...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-emerald-400" />
                  <span>Submit Feedback</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT COLUMN: MY FEEDBACK HISTORY (SELF-ONLY AUTHENTICATED READ) */}
      <div className="lg:col-span-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-slate-950 text-base sm:text-lg">
              Your Feedback History
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500">
              {isAuthenticated
                ? `${totalCount} submission${totalCount === 1 ? "" : "s"} recorded`
                : "Sign in to view your past submissions"}
            </p>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={loadMyFeedback}
              title="Refresh feedback history"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-black hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoadingHistory ? "animate-spin text-emerald-600" : ""}`}
              />
            </button>
          )}
        </div>

        {!isAuthenticated || isUnauthenticatedError ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center mx-auto shadow-2xs">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900">
                Sign in to view your submissions
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                For your privacy, only authenticated accounts can access their submitted feedback and review status.
              </p>
            </div>
            <Link
              href="/auth"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-white transition-colors"
              style={{ backgroundColor: "#0f172a" }}
            >
              Sign In to Continue
            </Link>
          </div>
        ) : (
          <>
            {/* Filters */}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter feedback by type"
                className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:border-slate-900 cursor-pointer"
              >
                <option value="">All Types</option>
                {FEEDBACK_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>

              <select
                value={filterReviewed}
                onChange={(e) => {
                  setFilterReviewed(e.target.value as "" | "true" | "false");
                  setPage(1);
                }}
                aria-label="Filter feedback by review status"
                className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:border-slate-900 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="true">Reviewed</option>
                <option value="false">Pending Review</option>
              </select>
            </div>

            {/* List */}
            {isLoadingHistory ? (
              <div className="py-10 text-center">
                <RefreshCw className="w-6 h-6 text-slate-400 animate-spin mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-600">
                  Loading your feedback...
                </p>
              </div>
            ) : historyError ? (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-center space-y-2">
                <p className="text-xs font-semibold text-rose-800">{historyError}</p>
                <button
                  type="button"
                  onClick={loadMyFeedback}
                  className="text-xs font-bold text-rose-900 underline cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : myItems.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center">
                <MessageSquareHeart className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                <p className="text-xs sm:text-sm font-bold text-slate-800">
                  No feedback submissions found
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {filterType || filterReviewed
                    ? "Try clearing your filters to see all submissions."
                    : "Use the form to share your first feedback with us."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
                {myItems.map((item) => (
                  <button
                    key={item.id || `${item.createdAt}-${item.feedback.slice(0, 12)}`}
                    type="button"
                    onClick={() => handleOpenDetail(item)}
                    className="w-full text-left p-3.5 rounded-2xl border border-slate-200 hover:border-slate-400 bg-slate-50/60 hover:bg-white transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800">
                          {item.type}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            item.isReviewed
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {item.isReviewed ? (
                            <CheckCircle2 className="w-2.5 h-2.5" />
                          ) : (
                            <Clock className="w-2.5 h-2.5" />
                          )}
                          {item.isReviewed ? "Reviewed" : "Pending"}
                        </span>
                      </div>

                      {typeof item.rating === "number" && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-700 shrink-0">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                          {item.rating}
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm font-medium text-slate-900 line-clamp-2 leading-snug mb-2">
                      {item.feedback}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatDate(item.createdAt)}</span>
                      <span className="font-bold text-slate-800 group-hover:translate-x-0.5 transition-transform">
                        View →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={page <= 1 || isLoadingHistory}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <span className="text-[11px] font-semibold text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || isLoadingHistory}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Single Submission Detail Modal */}
      <FeedbackDetailModal
        item={selectedFeedback}
        isLoading={isLoadingDetail}
        onClose={() => setSelectedFeedback(null)}
      />
    </div>
  );
}
