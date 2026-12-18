"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  Loader2,
  MapPin,
  MessageSquareText,
  RefreshCw,
  Tag,
  User as UserIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/api/apiClient";
import { getTokens } from "@/api/authService";

const API_BASE = "https://api.thegroome.com";
const PAGE_LIMIT = 20;

const STATUS_FILTERS = [
  { label: "All", value: "" },
  { label: "Booked", value: "BOOKED" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Task Assigned", value: "TASK_ASSIGNED" },
  { label: "Fullfilled", value: "FULLFILLED" },
  { label: "Cancelled", value: "CANCELLED" },
] as const;

interface InfluencerBookingItem {
  id: string;
  user_id: string;
  influencer_id: string;
  business_name: string;
  business_category: string;
  state: string;
  city: string;
  pincode: string | number;
  request_message: string;
  status: string;
  created_at: string;
  updated_at: string;
  influencer_name?: string | null;
  influencer_instagram_profile?: string | null;
  influencer_profile_picture_url?: string | null;
  influencer_booking_price?: string | number | null;
  influencer_state?: string | null;
  influencer_city?: string | null;
  influencer_content_types?: string[] | null;
}

interface InfluencerBookingsResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: InfluencerBookingItem[];
}

function getImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatPrice(price?: string | number | null): string {
  if (price === undefined || price === null || price === "") return "";
  const numeric = Number(String(price).replace(/[^\d.]/g, ""));
  if (Number.isNaN(numeric)) return String(price);
  return numeric.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(status?: string): string {
  const raw = (status || "BOOKED").trim();
  if (!raw) return "Booked";
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusBadgeClass(status?: string): string {
  const normalized = (status || "").toUpperCase();
  if (normalized === "BOOKED") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  if (normalized === "CONFIRMED") {
    return "bg-indigo-50 text-indigo-700 border-indigo-200";
  }
  if (normalized === "TASK_ASSIGNED") {
    return "bg-purple-50 text-purple-700 border-purple-200";
  }
  if (normalized === "FULLFILLED" || normalized === "FULFILLED") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (normalized === "CANCELLED" || normalized === "CANCELED") {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  if (normalized === "PENDING") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export default function InfluencerBookingsPage() {
  const router = useRouter();
  const { user, accessToken, loading: authLoading, setRedirectPath } = useAuth();

  const [bookings, setBookings] = useState<InfluencerBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  useEffect(() => {
    if (!authLoading && !user) {
      setRedirectPath("/influencer-bookings");
      router.push("/auth");
    }
  }, [authLoading, user, setRedirectPath, router]);

  const fetchBookings = useCallback(async () => {
    if (authLoading || !user) return;

    const token = accessToken || getTokens().accessToken;
    if (!token) {
      setRedirectPath("/influencer-bookings");
      router.push("/auth");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string | number> = {
        page,
        limit: PAGE_LIMIT,
      };
      if (statusFilter) {
        params.status = statusFilter;
      }

      const res = await apiClient.get<InfluencerBookingsResponse>("/influencer-bookings", {
        params,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const payload = res.data;
      setBookings(Array.isArray(payload?.data) ? payload.data : []);
      setTotal(typeof payload?.total === "number" ? payload.total : 0);
      setTotalPages(Math.max(1, typeof payload?.totalPages === "number" ? payload.totalPages : 1));
    } catch (err: any) {
      const status = err?.response?.status;
      const data = err?.response?.data;

      if (status === 401) {
        setRedirectPath("/influencer-bookings");
        router.push("/auth");
        return;
      }

      setError(
        data?.message ||
          data?.error ||
          err?.message ||
          "Failed to load your booking requests."
      );
    } finally {
      setLoading(false);
    }
  }, [authLoading, user, accessToken, page, statusFilter, setRedirectPath, router]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = (nextStatus: string) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-4 pt-8 pb-28">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchBookings}
            disabled={loading}
            className="rounded-xl gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500 mb-1">
              <CalendarCheck className="w-3.5 h-3.5" />
              Influencer Bookings
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
              My Booking Requests
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Track the status and details of all your influencer promotion requests.
            </p>
          </div>

          {!loading && !error && (
            <div className="text-sm text-neutral-600 font-medium">
              {total} {total === 1 ? "request" : "requests"}
            </div>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => {
            const isActive = statusFilter === filter.value;
            return (
              <button
                key={filter.label}
                type="button"
                onClick={() => handleStatusChange(filter.value)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all border ${
                  isActive
                    ? "bg-black text-white border-black shadow-sm"
                    : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-300 hover:text-black"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {/* Content States */}
        {loading ? (
          <Card className="rounded-3xl border border-neutral-200/80 bg-white shadow-sm">
            <CardContent className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-neutral-700" />
              <p className="text-sm text-muted-foreground">Loading your booking requests...</p>
            </CardContent>
          </Card>
        ) : error ? (
          <Card className="rounded-3xl border border-rose-200 bg-white shadow-sm">
            <CardContent className="py-12 text-center space-y-4">
              <p className="text-base font-medium text-neutral-900">Could not load bookings</p>
              <p className="text-sm text-rose-600">{error}</p>
              <Button
                type="button"
                onClick={fetchBookings}
                className="rounded-xl bg-black text-white hover:bg-black/90"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : bookings.length === 0 ? (
          <Card className="rounded-3xl border border-neutral-200/80 bg-white shadow-sm">
            <CardContent className="py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center mx-auto">
                <CalendarCheck className="w-6 h-6 text-neutral-500" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-neutral-900">
                  {statusFilter
                    ? `No ${formatStatusLabel(statusFilter).toLowerCase()} booking requests`
                    : "No booking requests yet"}
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  {statusFilter
                    ? "Try switching the status filter above to view your other requests."
                    : "When you request a promotion from an influencer page, it will appear here."}
                </p>
              </div>
              {statusFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleStatusChange("")}
                  className="rounded-xl"
                >
                  Show All Requests
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={() => router.push("/")}
                  className="rounded-xl bg-black text-white hover:bg-black/90"
                >
                  Explore Influencers
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const avatarUrl = getImageUrl(booking.influencer_profile_picture_url);
              const formattedPrice = formatPrice(booking.influencer_booking_price);
              const createdDate = formatDate(booking.created_at);
              const contentTypes = Array.isArray(booking.influencer_content_types)
                ? booking.influencer_content_types
                : [];

              return (
                <Card
                  key={booking.id}
                  className="rounded-3xl border border-neutral-200/80 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_14px_40px_rgba(0,0,0,0.08)] transition-shadow"
                >
                  <CardContent className="p-5 sm:p-6 space-y-5">
                    {/* Top Row: Influencer Info + Status & Price */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
                      <div className="flex items-center gap-3.5 min-w-0">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={booking.influencer_name || "Influencer"}
                            className="w-12 h-12 rounded-2xl object-cover border border-neutral-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-neutral-100 border border-neutral-200 flex items-center justify-center shrink-0">
                            <UserIcon className="w-5 h-5 text-neutral-500" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/influencer-page/${booking.influencer_id}`}
                              className="text-base font-semibold text-neutral-900 hover:underline truncate"
                            >
                              {booking.influencer_name || "Influencer"}
                            </Link>
                            {booking.influencer_instagram_profile && (
                              <a
                                href={booking.influencer_instagram_profile}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center text-neutral-400 hover:text-neutral-700 transition-colors"
                                title="View Instagram Profile"
                              >
                                <Instagram className="w-4 h-4" />
                              </a>
                            )}
                          </div>

                          {(booking.influencer_city || booking.influencer_state) && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {[booking.influencer_city, booking.influencer_state]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          )}

                          {contentTypes.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {contentTypes.map((type) => (
                                <span
                                  key={type}
                                  className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 capitalize"
                                >
                                  {type}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <Badge
                          variant="outline"
                          className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusBadgeClass(
                            booking.status
                          )}`}
                        >
                          {formatStatusLabel(booking.status)}
                        </Badge>
                        {formattedPrice && (
                          <p className="text-lg font-semibold text-neutral-900">
                            ₹{formattedPrice}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Middle Row: Business & Location Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-start gap-2.5">
                        <Building2 className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Business Name</p>
                          <p className="font-medium text-neutral-900">{booking.business_name}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <Tag className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Category</p>
                          <p className="font-medium text-neutral-900">
                            {booking.business_category}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground">Location</p>
                          <p className="font-medium text-neutral-900">
                            {[booking.city, booking.state].filter(Boolean).join(", ")}
                            {booking.pincode ? ` - ${booking.pincode}` : ""}
                          </p>
                        </div>
                      </div>

                      {createdDate && (
                        <div className="flex items-start gap-2.5">
                          <Calendar className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-xs text-muted-foreground">Requested On</p>
                            <p className="font-medium text-neutral-900">{createdDate}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Video Request Message */}
                    <div className="rounded-2xl bg-neutral-50 border border-neutral-100 p-3.5 flex items-start gap-2.5">
                      <MessageSquareText className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-neutral-500 mb-0.5">
                          Video Request
                        </p>
                        <p className="text-sm text-neutral-800 break-words">
                          {booking.request_message}
                        </p>
                      </div>
                    </div>

                    {/* Footer Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
                      <span className="font-mono truncate">ID: {booking.id}</span>
                      <Link
                        href={`/influencer-page/${booking.influencer_id}`}
                        className="inline-flex items-center gap-1 font-medium text-neutral-700 hover:text-black transition-colors"
                      >
                        View Influencer
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-xl gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-xl gap-1"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
