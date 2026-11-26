"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import {
  Address,
  CreateAddressPayload,
  UpdateAddressPayload,
  addressService,
  getStoredAddresses,
  setStoredAddresses,
  clearStoredAddresses,
} from "@/api/addressService";
import { useAuth } from "./AuthContext";

export interface AddressContextType {
  addresses: Address[];
  primaryAddress: Address | null;
  loading: boolean;
  error: string | null;
  fetchAddresses: () => Promise<Address[]>;
  createAddress: (payload: CreateAddressPayload) => Promise<Address>;
  updateAddress: (id: string, payload: UpdateAddressPayload) => Promise<Address>;
  setPrimaryAddress: (id: string) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  clearAddresses: () => void;
}

const AddressContext = createContext<AddressContextType | undefined>(undefined);

export const AddressProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>(() => {
    // Initialise with cached addresses from localStorage if available
    return getStoredAddresses();
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchedUserId, setFetchedUserId] = useState<string | null>(null);

  // Derive primary address
  const primaryAddress = useMemo(() => {
    return addresses.find((a) => a.is_primary) || addresses[0] || null;
  }, [addresses]);

  /**
   * Fetch all addresses from backend, update state and persist to localStorage
   */
  const fetchAddresses = useCallback(async (): Promise<Address[]> => {
    setLoading(true);
    setError(null);
    try {
      const data = await addressService.getAllAddresses();
      setAddresses(data);
      setStoredAddresses(data);
      return data;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || "Failed to fetch addresses";
      console.error("Error fetching addresses:", err);
      setError(msg);
      // Fallback to localStorage if state is empty
      const stored = getStoredAddresses();
      if (stored.length > 0) {
        setAddresses(stored);
      }
      return stored;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * When user logs in or switches, fetch all addresses once and cache to localStorage
   */
  useEffect(() => {
    if (user?.id) {
      if (fetchedUserId !== user.id) {
        setFetchedUserId(user.id);
        fetchAddresses().catch((err) => {
          console.warn("Initial address fetch error:", err);
        });
      }
    } else {
      // User logged out
      setAddresses([]);
      clearStoredAddresses();
      setFetchedUserId(null);
    }
  }, [user?.id, fetchedUserId, fetchAddresses]);

  /**
   * Create address, then re-fetch freshest list and sync state & localStorage
   */
  const createAddress = useCallback(
    async (payload: CreateAddressPayload): Promise<Address> => {
      setLoading(true);
      setError(null);
      try {
        const created = await addressService.createAddress(payload);
        // Re-fetch all addresses to ensure primary flag and ordering are in sync
        await fetchAddresses();
        return created;
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || "Failed to create address";
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetchAddresses]
  );

  /**
   * Update address, then re-fetch freshest list and sync state & localStorage
   */
  const updateAddress = useCallback(
    async (id: string, payload: UpdateAddressPayload): Promise<Address> => {
      setLoading(true);
      setError(null);
      try {
        const updated = await addressService.updateAddress(id, payload);
        await fetchAddresses();
        return updated;
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || "Failed to update address";
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetchAddresses]
  );

  /**
   * Set address as primary, then re-fetch freshest list and sync state & localStorage
   */
  const setPrimaryAddress = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        await addressService.setPrimaryAddress(id);
        await fetchAddresses();
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || "Failed to set primary address";
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetchAddresses]
  );

  /**
   * Delete address, then re-fetch freshest list and sync state & localStorage
   */
  const deleteAddress = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        await addressService.deleteAddress(id);
        await fetchAddresses();
      } catch (err: any) {
        const msg = err.response?.data?.message || err.message || "Failed to delete address";
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetchAddresses]
  );

  /**
   * Clear addresses from context and localStorage
   */
  const clearAddresses = useCallback(() => {
    setAddresses([]);
    clearStoredAddresses();
    setFetchedUserId(null);
  }, []);

  return (
    <AddressContext.Provider
      value={{
        addresses,
        primaryAddress,
        loading,
        error,
        fetchAddresses,
        createAddress,
        updateAddress,
        setPrimaryAddress,
        deleteAddress,
        clearAddresses,
      }}
    >
      {children}
    </AddressContext.Provider>
  );
};

export const useAddress = (): AddressContextType => {
  const context = useContext(AddressContext);
  if (!context) {
    throw new Error("useAddress must be used within an AddressProvider");
  }
  return context;
};
