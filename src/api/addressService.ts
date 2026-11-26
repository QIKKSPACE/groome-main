import { apiClient } from "./apiClient";

export interface Address {
  id: string;
  user_id?: string;
  title: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  is_primary: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateAddressPayload {
  title: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  address_line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
  is_primary?: boolean;
}

export type UpdateAddressPayload = Partial<CreateAddressPayload>;

export const SAVED_ADDRESSES_STORAGE_KEY = "saved_addresses";

// Local storage helpers
export const getStoredAddresses = (): Address[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_ADDRESSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to read saved_addresses from localStorage:", err);
    return [];
  }
};

export const setStoredAddresses = (addresses: Address[]): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SAVED_ADDRESSES_STORAGE_KEY, JSON.stringify(addresses));
  } catch (err) {
    console.error("Failed to write saved_addresses to localStorage:", err);
  }
};

export const clearStoredAddresses = (): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SAVED_ADDRESSES_STORAGE_KEY);
  } catch (err) {
    console.error("Failed to clear saved_addresses from localStorage:", err);
  }
};

// API calls
export const addressService = {
  /**
   * Fetch all addresses for the logged-in user
   * Route: GET /addresses
   */
  async getAllAddresses(): Promise<Address[]> {
    const res = await apiClient.get("/addresses");
    const payload = res.data;

    let list: Address[] = [];
    if (Array.isArray(payload)) {
      list = payload;
    } else if (Array.isArray(payload?.data)) {
      list = payload.data;
    } else if (Array.isArray(payload?.addresses)) {
      list = payload.addresses;
    }

    // Ensure primary address returns first
    return list.sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0));
  },

  /**
   * Get single address by ID
   * Route: GET /addresses/:id
   */
  async getAddressById(id: string): Promise<Address> {
    const res = await apiClient.get(`/addresses/${id}`);
    const data = res.data?.data || res.data;
    return data;
  },

  /**
   * Create a new address
   * Route: POST /addresses
   */
  async createAddress(payload: CreateAddressPayload): Promise<Address> {
    const res = await apiClient.post("/addresses", payload);
    const data = res.data?.data || res.data;
    return data;
  },

  /**
   * Edit address
   * Route: PATCH /addresses/:id or PUT /addresses/:id
   */
  async updateAddress(id: string, payload: UpdateAddressPayload): Promise<Address> {
    const res = await apiClient.patch(`/addresses/${id}`, payload);
    const data = res.data?.data || res.data;
    return data;
  },

  /**
   * Set address as primary
   * Route: PATCH /addresses/:id/primary (also supports POST)
   */
  async setPrimaryAddress(id: string): Promise<any> {
    const res = await apiClient.patch(`/addresses/${id}/primary`);
    return res.data;
  },

  /**
   * Delete address
   * Route: DELETE /addresses/:id
   */
  async deleteAddress(id: string): Promise<any> {
    const res = await apiClient.delete(`/addresses/${id}`);
    return res.data;
  },
};
