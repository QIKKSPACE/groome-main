"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Home,
  Building2,
  Plus,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  Phone,
  Navigation,
  RefreshCw,
  Loader2,
  Sparkles,
  MapPinOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Footer from "@/components/sections/footer";
import { useAuth } from "@/contexts/AuthContext";
import { useAddress } from "@/contexts/AddressContext";
import { useToast } from "@/components/ui/toast";
import { Address } from "@/api/addressService";
import { AddressFormDialog } from "@/components/profile/AddressFormDialog";
import { DeleteAddressDialog } from "@/components/profile/DeleteAddressDialog";

export default function SavedAddressesPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    addresses,
    primaryAddress,
    loading,
    error,
    fetchAddresses,
    setPrimaryAddress,
  } = useAddress();
  const { showToast } = useToast();

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState<Address | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState<Address | null>(null);

  const [settingPrimaryId, setSettingPrimaryId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Authentication check
  useEffect(() => {
    if (!user) {
      router.push("/auth");
    }
  }, [user, router]);

  if (!user) return null;

  // Manual refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchAddresses();
      showToast("Addresses refreshed", "info");
    } catch {
      showToast("Could not refresh addresses", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Open Add Modal
  const handleAddNew = () => {
    setAddressToEdit(null);
    setFormOpen(true);
  };

  // Open Edit Modal
  const handleEdit = (addr: Address) => {
    setAddressToEdit(addr);
    setFormOpen(true);
  };

  // Open Delete Dialog
  const handleDeletePrompt = (addr: Address) => {
    setAddressToDelete(addr);
    setDeleteOpen(true);
  };

  // Set as Primary
  const handleSetPrimary = async (addr: Address) => {
    if (addr.is_primary) return;
    setSettingPrimaryId(addr.id);
    try {
      await setPrimaryAddress(addr.id);
      showToast(`"${addr.title}" is now your default address`, "success");
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to set default address";
      showToast(msg, "error");
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const getTitleIcon = (title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes("home")) return <Home className="w-4 h-4 text-blue-600" />;
    if (lower.includes("office") || lower.includes("work"))
      return <Building2 className="w-4 h-4 text-amber-600" />;
    return <MapPin className="w-4 h-4 text-purple-600" />;
  };

  const getTitleBadgeStyle = (title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes("home"))
      return "bg-blue-50 text-blue-700 border-blue-200";
    if (lower.includes("office") || lower.includes("work"))
      return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-purple-50 text-purple-700 border-purple-200";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50 flex flex-col justify-between">
      <div className="pb-24 md:pb-12">
        {/* Top Header */}
        <section className="bg-white border-b border-gray-100 shadow-xs sticky top-0 z-20 backdrop-blur-md bg-white/95">
          <div className="container mx-auto max-w-4xl px-4 py-4 sm:py-5">
            <div className="flex items-center justify-between">
              {/* Back link & Title */}
              <div className="flex items-center space-x-3 sm:space-x-4">
                <Link
                  href="/profile"
                  className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors shadow-2xs"
                  aria-label="Back to Profile"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                    Saved Addresses
                    {addresses.length > 0 && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {addresses.length}
                      </span>
                    )}
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 hidden sm:block">
                    Manage your delivery locations and primary address
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRefresh}
                  disabled={loading || isRefreshing}
                  title="Refresh addresses"
                  className="w-9 h-9 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      isRefreshing || loading ? "animate-spin text-emerald-600" : ""
                    }`}
                  />
                </Button>

                <Button
                  onClick={handleAddNew}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold px-3.5 py-2 shadow-xs transition-all flex items-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New</span>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Content Container */}
        <main className="container mx-auto max-w-4xl px-4 py-6">
          {/* Error Banner */}
          {error && !loading && addresses.length === 0 && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl mb-6 flex items-center justify-between">
              <span className="text-sm font-medium">{error}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="text-xs border-red-300 text-red-700 hover:bg-red-100 rounded-lg"
              >
                Try Again
              </Button>
            </div>
          )}

          {/* Loading Skeletons */}
          {loading && addresses.length === 0 ? (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl p-5 border border-gray-200 shadow-xs animate-pulse space-y-3"
                >
                  <div className="flex justify-between items-center">
                    <div className="h-5 bg-gray-200 rounded-md w-28"></div>
                    <div className="h-5 bg-gray-200 rounded-full w-20"></div>
                  </div>
                  <div className="h-4 bg-gray-200 rounded-md w-40"></div>
                  <div className="h-4 bg-gray-200 rounded-md w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded-md w-1/2"></div>
                  <div className="pt-3 border-t border-gray-100 flex justify-end gap-2">
                    <div className="h-8 bg-gray-200 rounded-xl w-16"></div>
                    <div className="h-8 bg-gray-200 rounded-xl w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : addresses.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-200/80 shadow-xs my-4 max-w-md mx-auto">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-100 shadow-2xs">
                <MapPinOff className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                No addresses saved yet
              </h2>
              <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                Add your home, office, or other locations so you can breeze through
                checkout in just one tap.
              </p>
              <Button
                onClick={handleAddNew}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-6 py-2.5 text-sm font-semibold shadow-xs transition-all w-full sm:w-auto"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add Your First Address
              </Button>
            </div>
          ) : (
            /* Address List */
            <div className="space-y-4">
              {addresses.map((address) => {
                const isDefault = Boolean(address.is_primary);
                const isProcessingPrimary = settingPrimaryId === address.id;

                return (
                  <div
                    key={address.id}
                    className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all duration-200 relative ${
                      isDefault
                        ? "border-emerald-500/80 ring-2 ring-emerald-500/10 shadow-sm"
                        : "border-gray-200 hover:border-gray-300 hover:shadow-xs"
                    }`}
                  >
                    {/* Header: Title badge & Primary indicator */}
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Title Badge */}
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border ${getTitleBadgeStyle(
                            address.title
                          )}`}
                        >
                          {getTitleIcon(address.title)}
                          <span>{address.title}</span>
                        </span>

                        {/* Primary Badge */}
                        {isDefault && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-600 text-white shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Default Address</span>
                          </span>
                        )}
                      </div>

                      {/* GPS Pin indicator if latitude & longitude present */}
                      {address.latitude && address.longitude && (
                        <div
                          className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md"
                          title={`GPS: ${address.latitude}, ${address.longitude}`}
                        >
                          <Navigation className="w-3 h-3 text-emerald-600" />
                          <span className="hidden sm:inline">GPS Pinned</span>
                        </div>
                      )}
                    </div>

                    {/* Recipient info */}
                    <div className="mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 text-base">
                          {address.recipient_name}
                        </span>
                        <span className="text-gray-300">•</span>
                        <a
                          href={`tel:${address.phone}`}
                          className="text-xs text-gray-600 hover:text-emerald-600 flex items-center gap-1 transition-colors"
                        >
                          <Phone className="w-3 h-3 text-gray-400" />
                          <span>{address.phone}</span>
                        </a>
                      </div>
                    </div>

                    {/* Address Body */}
                    <div className="text-sm text-gray-600 leading-relaxed space-y-0.5">
                      <p className="text-gray-800 font-medium">{address.address_line1}</p>
                      {address.address_line2 && <p>{address.address_line2}</p>}
                      {address.landmark && (
                        <p className="text-xs text-gray-500">
                          <span className="font-medium text-gray-600">Landmark:</span>{" "}
                          {address.landmark}
                        </p>
                      )}
                      <p className="text-gray-700 font-medium">
                        {address.city}, {address.state} -{" "}
                        <span className="text-gray-900 font-semibold">
                          {address.pincode}
                        </span>
                      </p>
                    </div>

                    {/* Card Actions Bar */}
                    <div className="mt-4 pt-3.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                      {/* Set as Primary Button */}
                      <div>
                        {!isDefault ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isProcessingPrimary || loading}
                            onClick={() => handleSetPrimary(address)}
                            className="text-xs h-8 px-2.5 rounded-lg text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            {isProcessingPrimary ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1 text-emerald-600" />
                                Setting as default...
                              </>
                            ) : (
                              <>
                                <Star className="w-3.5 h-3.5 mr-1 text-amber-500" />
                                Set as Default
                              </>
                            )}
                          </Button>
                        ) : (
                          <span className="text-xs text-emerald-700 font-medium flex items-center gap-1 px-1">
                            <Sparkles className="w-3 h-3 text-emerald-500" />
                            Primary for orders
                          </span>
                        )}
                      </div>

                      {/* Edit & Delete Buttons */}
                      <div className="flex items-center space-x-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(address)}
                          className="text-xs h-8 px-2.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                        >
                          <Edit2 className="w-3.5 h-3.5 mr-1 text-gray-500" />
                          Edit
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeletePrompt(address)}
                          className="text-xs h-8 px-2.5 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Dialogs */}
      <AddressFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        addressToEdit={addressToEdit}
      />

      <DeleteAddressDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        address={addressToDelete}
      />

      <Footer />
    </div>
  );
}
