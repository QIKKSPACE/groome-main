"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AlertCircle, FileText, RefreshCw, ShieldCheck } from "lucide-react";
import {
  TermsPayload,
  fetchTermsWithFallback,
} from "@/api/termsService";
import TermsSectionCard from "./TermsSectionCard";

interface TermsAndConditionsViewProps {
  userType?: string;
  embedded?: boolean;
}

export default function TermsAndConditionsView({
  userType = "USER",
  embedded = false,
}: TermsAndConditionsViewProps) {
  const [terms, setTerms] = useState<TermsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTerms = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchTermsWithFallback(userType);
      setTerms(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Unable to load Terms & Conditions right now. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [userType]);

  useEffect(() => {
    loadTerms();
  }, [loadTerms]);

  const formattedDate = (() => {
    const rawDate = terms?.effectiveDate || terms?.updatedAt;
    if (!rawDate) return new Date().toDateString();
    try {
      const parsed = new Date(rawDate);
      return Number.isNaN(parsed.getTime()) ? rawDate : parsed.toDateString();
    } catch {
      return rawDate;
    }
  })();

  return (
    <div
      className={
        embedded
          ? "text-slate-800"
          : "max-w-4xl mx-auto px-4 py-10 sm:py-14 text-slate-800 mb-20"
      }
    >
      {/* Modern Header Card (standalone page only) */}
      {!embedded && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs mb-6 sm:mb-8 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500" />

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Legal Agreement
            </span>
            {terms?.version && (
              <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                Version {terms.version}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-slate-950 tracking-tight mb-2">
            {"Terms & Conditions & GuideLines "}
          </h1>
        </div>
      )}

      {embedded && terms?.version && (
        <div className="flex justify-center mb-4">
          <span className="text-[11px] font-semibold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full">
            Version {terms.version}
          </span>
        </div>
      )}

      {/* Body States */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse space-y-3"
            >
              <div className="h-5 w-48 bg-slate-200 rounded-md" />
              <div className="h-4 w-full bg-slate-100 rounded-md" />
              <div className="h-4 w-5/6 bg-slate-100 rounded-md" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-8 sm:p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
            Failed to Load Terms & Conditions
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mb-5">{error}</p>
          <button
            type="button"
            onClick={loadTerms}
            className="inline-flex items-center gap-2 font-bold text-xs px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : !terms || terms.sections.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
            No Terms & Conditions Published
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Terms and conditions are currently unavailable. Please check back later.
          </p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {terms.sections.map((section, index) => (
            <TermsSectionCard
              key={section.id || index}
              section={section}
              index={index}
              showNumbering={terms.sections.length > 1}
            />
          ))}
        </div>
      )}

      {/* Contact Footer Card */}
     
    </div>
  );
}
