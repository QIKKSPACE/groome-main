"use client";

import React from "react";
import {
  X,
  Star,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  User,
  Mail,
  Phone,
  MessageSquareHeart,
  ShieldCheck,
} from "lucide-react";
import { FeedbackItem } from "@/api/feedbackService";

interface FeedbackDetailModalProps {
  item: FeedbackItem | null;
  isLoading: boolean;
  onClose: () => void;
}

export default function FeedbackDetailModal({
  item,
  isLoading,
  onClose,
}: FeedbackDetailModalProps) {
  if (!item) return null;

  const formatDate = (isoString?: string) => {
    if (!isoString) return "Recently";
    try {
      return new Date(isoString).toLocaleDateString("en-IN", {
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

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg capitalize"
              style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
            >
              {item.type || "feedback"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                item.isReviewed
                  ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                  : "bg-amber-50 text-amber-900 border-amber-300"
              }`}
            >
              {item.isReviewed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Clock className="w-3.5 h-3.5 text-amber-600" />
              )}
              {item.isReviewed ? "Reviewed" : "Pending Review"}
            </span>
            {isLoading && (
              <span className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                <RefreshCw className="w-3 h-3 animate-spin" /> Syncing...
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            aria-label="Close feedback details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Rating & Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Submitted {formatDate(item.createdAt)}</span>
            </div>

            {typeof item.rating === "number" && (
              <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= (item.rating ?? 0)
                        ? "text-amber-500 fill-amber-400"
                        : "text-slate-300"
                    }`}
                  />
                ))}
                <span className="text-xs font-extrabold text-amber-900 ml-1">
                  {item.rating}/5
                </span>
              </div>
            )}
          </div>

          {/* Feedback Message */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              <MessageSquareHeart className="w-3.5 h-3.5 text-emerald-600" />
              <span>Your Feedback</span>
            </div>
            <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-wrap font-medium">
              {item.feedback}
            </p>
          </div>

          {/* Review Note if present */}
          {item.reviewNote && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Team Response</span>
              </div>
              <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed whitespace-pre-wrap">
                {item.reviewNote}
              </p>
            </div>
          )}

          {/* Contact Snapshot */}
          {(item.name || item.email || item.phone) && (
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-2 text-xs text-slate-700">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Submitted Contact Details
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.name && (
                  <div className="flex items-center gap-2 font-medium">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </div>
                )}
                {item.email && (
                  <div className="flex items-center gap-2 font-medium">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.email}</span>
                  </div>
                )}
                {item.phone && (
                  <div className="flex items-center gap-2 font-mono font-medium">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{item.phone}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-mono">
            Account Type: <strong className="text-slate-700">{item.userType}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
