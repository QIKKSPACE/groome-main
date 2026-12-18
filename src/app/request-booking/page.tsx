"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/toast";
import { apiClient } from "@/api/apiClient";
import { getTokens } from "@/api/authService";

const BUSINESS_CATEGORIES = [
  "Food & Beverage",
  "Beauty & Salon",
  "Fashion & Apparel",
  "Health & Fitness",
  "Jewelry & Accessories",
  "Electronics & Tech",
  "Home & Lifestyle",
  "Healthcare & Clinics",
  "Education & Coaching",
  "Real Estate",
  "Travel & Hospitality",
  "Automotive",
  "E-commerce & Retail",
  "Events & Entertainment",
  "Other",
] as const;

interface RequestBookingFormState {
  businessName: string;
  category: string;
  customCategory: string;
  city: string;
  state: string;
  pincode: string;
  videoRequest: string;
}

const INITIAL_FORM_STATE: RequestBookingFormState = {
  businessName: "",
  category: "",
  customCategory: "",
  city: "",
  state: "",
  pincode: "",
  videoRequest: "",
};

function formatDisplayAmount(rawAmount: string): string {
  const cleaned = rawAmount.replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const numeric = Number(cleaned);
  if (Number.isNaN(numeric)) return rawAmount;
  return numeric.toLocaleString("en-IN");
}

function RequestBookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, loading: authLoading, setRedirectPath } = useAuth();
  const { showToast } = useToast();

  const rawAmount = searchParams.get("amount") || "";
  const influencerId = searchParams.get("influencerId") || "";
  const influencerName = searchParams.get("influencerName") || "";
  const displayAmount = formatDisplayAmount(rawAmount);

  const [form, setForm] = useState<RequestBookingFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Partial<Record<keyof RequestBookingFormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [bookingResult, setBookingResult] = useState<{ id?: string; status?: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      const currentUrl =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/request-booking";
      setRedirectPath(currentUrl);
      router.push("/auth");
    }
  }, [authLoading, user, setRedirectPath, router]);

  const handleChange = (field: keyof RequestBookingFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const resolvedCategory =
    form.category === "Other" ? form.customCategory.trim() : form.category.trim();

  const validateForm = (): boolean => {
    const nextErrors: Partial<Record<keyof RequestBookingFormState, string>> = {};

    const businessName = form.businessName.trim();
    const category = resolvedCategory;
    const city = form.city.trim();
    const state = form.state.trim();
    const pincode = form.pincode.trim();
    const videoRequest = form.videoRequest.trim();

    if (!businessName) {
      nextErrors.businessName = "Business Name is required";
    } else if (businessName.length > 255) {
      nextErrors.businessName = "Business Name must be at most 255 characters";
    }

    if (!form.category.trim()) {
      nextErrors.category = "Category is required";
    } else if (form.category === "Other" && !category) {
      nextErrors.customCategory = "Please enter your business category";
    } else if (category.length > 150) {
      const targetField = form.category === "Other" ? "customCategory" : "category";
      nextErrors[targetField] = "Category must be at most 150 characters";
    }

    if (!city) {
      nextErrors.city = "City is required";
    } else if (city.length > 100) {
      nextErrors.city = "City must be at most 100 characters";
    }

    if (!state) {
      nextErrors.state = "State is required";
    } else if (state.length > 100) {
      nextErrors.state = "State must be at most 100 characters";
    }

    if (!pincode) {
      nextErrors.pincode = "Pincode is required";
    } else if (pincode.length > 20) {
      nextErrors.pincode = "Pincode must be at most 20 characters";
    }

    if (!videoRequest) {
      nextErrors.videoRequest = "Video Request is required";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) return;

    if (!influencerId.trim()) {
      const msg = "Influencer ID is missing. Please select an influencer again.";
      setSubmitError(msg);
      showToast(msg, "error");
      return;
    }

    const token = accessToken || getTokens().accessToken;
    if (!token) {
      const currentUrl =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/request-booking";
      setRedirectPath(currentUrl);
      router.push("/auth");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        influencer_id: influencerId.trim(),
        business_name: form.businessName.trim(),
        business_category: resolvedCategory,
        state: form.state.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        request_message: form.videoRequest.trim(),
        status: "BOOKED",
      };

      const res = await apiClient.post("/influencer-bookings", payload, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      setBookingResult(res.data?.data ?? null);
      setIsSubmitted(true);
      showToast(
        res.data?.message || "Influencer booking request created successfully",
        "success"
      );
    } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 401) {
        const currentUrl =
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/request-booking";
        setRedirectPath(currentUrl);
        showToast(data?.message || "Session expired. Please login again.", "error");
        router.push("/auth");
        return;
      }

      const apiErrors = Array.isArray(data?.errors) ? data.errors.join(", ") : "";
      const errorMessage =
        apiErrors ||
        data?.message ||
        data?.error ||
        err?.message ||
        "Failed to create influencer booking request";

      setSubmitError(errorMessage);
      showToast(errorMessage, "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-4 pt-10 pb-28">
      <div className="max-w-lg mx-auto space-y-6">
        <button
          type="button"
          onClick={() =>
            influencerId ? router.push(`/influencer-page/${influencerId}`) : router.back()
          }
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-black transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <Card className="rounded-3xl border border-neutral-200/80 bg-white shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
          <CardContent className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-100 pb-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
                  Request Booking
                </h1>
                {influencerName && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Influencer: <span className="font-medium text-neutral-800">{influencerName}</span>
                  </p>
                )}
              </div>

              {displayAmount && (
                <div className="sm:text-right bg-neutral-50 border border-neutral-200/80 rounded-2xl px-4 py-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Booking Amount
                  </p>
                  <p className="text-2xl font-bold text-neutral-900">₹{displayAmount}</p>
                </div>
              )}
            </div>

            {isSubmitted ? (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <div className="space-y-1">
                  <h2 className="text-xl font-semibold text-neutral-900">
                    Booking Request Submitted
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Your request for{" "}
                    <span className="font-medium text-neutral-800">{form.businessName}</span>
                    {displayAmount ? ` (₹${displayAmount})` : ""} has been recorded.
                  </p>
                  {bookingResult?.id && (
                    <p className="text-xs text-muted-foreground pt-1">
                      Booking ID: <span className="font-mono">{bookingResult.id}</span>
                    </p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/influencer-bookings")}
                    className="w-full sm:flex-1 h-12 rounded-2xl"
                  >
                    View My Bookings
                  </Button>
                  <Button
                    type="button"
                    onClick={() =>
                      influencerId ? router.push(`/influencer-page/${influencerId}`) : router.push("/")
                    }
                    className="w-full sm:flex-1 h-12 rounded-2xl bg-black text-white hover:bg-black/90"
                  >
                    Done
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {submitError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {submitError}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="businessName">Business Name</Label>
                  <Input
                    id="businessName"
                    name="businessName"
                    type="text"
                    placeholder="Enter business name"
                    value={form.businessName}
                    onChange={(e) => handleChange("businessName", e.target.value)}
                    aria-invalid={Boolean(errors.businessName)}
                    className="h-11 rounded-xl"
                  />
                  {errors.businessName && (
                    <p className="text-xs text-red-500">{errors.businessName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={form.category}
                    onValueChange={(value) => {
                      handleChange("category", value);
                      if (value !== "Other" && form.customCategory) {
                        handleChange("customCategory", "");
                      }
                    }}
                  >
                    <SelectTrigger
                      id="category"
                      aria-invalid={Boolean(errors.category)}
                      className="w-full !h-11 rounded-xl"
                    >
                      <SelectValue placeholder="Select business category" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {BUSINESS_CATEGORIES.map((categoryOption) => (
                        <SelectItem key={categoryOption} value={categoryOption}>
                          {categoryOption}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category && (
                    <p className="text-xs text-red-500">{errors.category}</p>
                  )}

                  {form.category === "Other" && (
                    <div className="pt-1 space-y-1.5">
                      <Input
                        id="customCategory"
                        name="customCategory"
                        type="text"
                        placeholder="Enter your business category"
                        value={form.customCategory}
                        onChange={(e) => handleChange("customCategory", e.target.value)}
                        aria-invalid={Boolean(errors.customCategory)}
                        className="h-11 rounded-xl"
                      />
                      {errors.customCategory && (
                        <p className="text-xs text-red-500">{errors.customCategory}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      name="city"
                      type="text"
                      placeholder="Enter city"
                      value={form.city}
                      onChange={(e) => handleChange("city", e.target.value)}
                      aria-invalid={Boolean(errors.city)}
                      className="h-11 rounded-xl"
                    />
                    {errors.city && (
                      <p className="text-xs text-red-500">{errors.city}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      name="state"
                      type="text"
                      placeholder="Enter state"
                      value={form.state}
                      onChange={(e) => handleChange("state", e.target.value)}
                      aria-invalid={Boolean(errors.state)}
                      className="h-11 rounded-xl"
                    />
                    {errors.state && (
                      <p className="text-xs text-red-500">{errors.state}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pincode">Pincode</Label>
                  <Input
                    id="pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={20}
                    placeholder="Enter pincode"
                    value={form.pincode}
                    onChange={(e) => handleChange("pincode", e.target.value)}
                    aria-invalid={Boolean(errors.pincode)}
                    className="h-11 rounded-xl"
                  />
                  {errors.pincode && (
                    <p className="text-xs text-red-500">{errors.pincode}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="videoRequest">Video Request</Label>
                  <Input
                    id="videoRequest"
                    name="videoRequest"
                    type="text"
                    placeholder="Describe your video request"
                    value={form.videoRequest}
                    onChange={(e) => handleChange("videoRequest", e.target.value)}
                    aria-invalid={Boolean(errors.videoRequest)}
                    className="h-11 rounded-xl"
                  />
                  {errors.videoRequest && (
                    <p className="text-xs text-red-500">{errors.videoRequest}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full h-12 rounded-2xl bg-black text-white hover:bg-black/90 text-base font-medium shadow-[0_12px_30px_rgba(0,0,0,0.2)] transition disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      {displayAmount ? `Pay Amount Now (₹${displayAmount})` : "Pay Amount Now"}
                    </>
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function RequestBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center px-4">
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      }
    >
      <RequestBookingContent />
    </Suspense>
  );
}
