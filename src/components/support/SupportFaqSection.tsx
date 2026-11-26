"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ChevronDown, Send, RefreshCw, AlertCircle, HelpCircle } from "lucide-react";
import { FaqItem, fetchFaqs, fetchFaqsByType } from "@/api/faqService";

interface SupportFaqSectionProps {
  onSwitchToCreate: () => void;
  userType?: string;
}

export default function SupportFaqSection({
  onSwitchToCreate,
  userType = "USER",
}: SupportFaqSectionProps) {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const loadFaqs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      let items: FaqItem[];
      try {
        items = await fetchFaqs(userType);
      } catch (err: any) {
        if (err?.response?.status === 404) {
          items = await fetchFaqsByType(userType);
        } else {
          throw err;
        }
      }
      setFaqs(items);
      setOpenFaqIndex(items.length > 0 ? 0 : null);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load FAQs right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [userType]);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
      <div className="text-center mb-6 sm:mb-8">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-2 inline-block">
          Instant Solutions
        </span>
        <h2 className="text-xl sm:text-3xl font-black text-slate-950 tracking-tight">
          Frequently Asked Inquiries
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Common questions regarding salon bookings, product delivery, rescheduling, and payment safety.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 sm:space-y-3.5">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 animate-pulse"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <div className="h-5 w-20 bg-slate-200 rounded-md" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded-md" />
                </div>
                <div className="h-5 w-5 bg-slate-200 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-rose-200 p-8 sm:p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 mb-1">
            Failed to Load FAQs
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">{error}</p>
          <button
            type="button"
            onClick={loadFaqs}
            className="inline-flex items-center gap-2 font-bold text-xs px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : faqs.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-extrabold text-slate-900 mb-1">
            No FAQs Available Yet
          </h3>
          <p className="text-xs sm:text-sm text-slate-600">
            Check back soon or submit a support request below for immediate help.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-3.5">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={faq.id || idx}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs transition-all duration-150"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full text-left px-4 sm:px-6 py-3.5 sm:py-4.5 flex items-center justify-between gap-3 font-bold text-slate-900 hover:text-emerald-800 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="text-[10px] sm:text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md shrink-0">
                      {faq.category}
                    </span>
                    <span className="text-xs sm:text-base leading-snug truncate sm:whitespace-normal">
                      {faq.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 sm:w-5 sm:h-5 text-slate-400 transition-transform duration-200 shrink-0 ${
                      isOpen ? "rotate-180 text-slate-900" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/70 whitespace-pre-line">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Need Custom Help Callout */}
      <div
        className="rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-center mt-6 sm:mt-10 shadow-lg border border-slate-800"
        style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
      >
        <h3 className="font-black text-base sm:text-xl mb-1.5 sm:mb-2 text-white">
          Have a specialized inquiry not listed here?
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 mb-5 max-w-lg mx-auto leading-relaxed">
          Our support supervisors are available 24/7 to look into custom order or booking issues.
        </p>
        <button
          type="button"
          onClick={onSwitchToCreate}
          className="inline-flex items-center gap-2 bg-white text-slate-950 font-black text-xs px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:bg-slate-100 transition-all shadow-md cursor-pointer"
        >
          <Send className="w-3.5 h-3.5 text-emerald-600" />
          Submit a Support Request
        </button>
      </div>
    </div>
  );
}
