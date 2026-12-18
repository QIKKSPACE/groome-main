"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "../api/apiClient";
import {
  getTokens,
  storeTokens,
  storeAccessToken,
  clearTokens,
} from "../api/authService";
import { isSameLocation, syncUserLocationToBackend } from "../api/userService";
import {
  addressService,
  setStoredAddresses,
  clearStoredAddresses,
} from "../api/addressService";
import { signInWithCredential, PhoneAuthProvider } from "firebase/auth";
import { auth } from "@/lib/firebase";
import axios from "axios";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role?: string;
  city?: string | null;
  state?: string | null;
  is_affiliate?: boolean;
  affiliate_code?: string;
  avatar?: string;
}

export interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  loading: boolean;
  error: string | null;
  verifyOtp: (userData: any, otpCode: string) => Promise<any>;
  login: (phone: string, password: string) => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
  logout: () => void;
  redirectPath: string | null;
  setRedirectPath: (path: string | null) => void;
  acceptAffiliate: () => Promise<string | null>;
  updateUserLocationState: (city: string, state: string) => void;
  updateUserProfileState: (updatedFields: Partial<User>) => void;
  syncSavedLocationIfPending: (currentUser?: User | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ✅ Synchronize location saved in localStorage to backend if it's different from user's current city/state
  const syncSavedLocationIfPending = useCallback(async (targetUser?: User | null) => {
    const currentUser = targetUser || user;
    if (!currentUser?.id) return;

    try {
      const saved = localStorage.getItem("userLocation");
      if (!saved) return;

      const parsed = JSON.parse(saved);
      const city = parsed?.city?.trim();
      const state = parsed?.state?.trim();

      if (!city || !state) return;

      // Check if user already has the same city and state (case-insensitive + trimmed)
      if (isSameLocation(currentUser.city, currentUser.state, city, state)) {
        return;
      }

      // Sync to backend database
      await syncUserLocationToBackend(city, state, currentUser.id);

      // Update in-memory user and localStorage
      const updatedUser: User = { ...currentUser, city, state };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } catch (err) {
      console.error("Failed to sync pending location to backend:", err);
    }
  }, [user]);

  // ✅ Update local user location in state and localStorage
  const updateUserLocationState = useCallback((city: string, state: string) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated: User = { ...prev, city: city.trim(), state: state.trim() };
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ✅ Update local user profile fields (e.g. name, email) in state and localStorage
  const updateUserProfileState = useCallback((updatedFields: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated: User = { ...prev, ...updatedFields };
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // ✅ Load from storage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const { accessToken, refreshToken } = getTokens();
    const storedRedirect = localStorage.getItem("redirectPath");

    if (storedUser && accessToken && refreshToken) {
      try {
        const parsedUser: User = JSON.parse(storedUser);
        setUser(parsedUser);
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
        syncSavedLocationIfPending(parsedUser);
      } catch (err) {
        console.error("Failed to parse stored user:", err);
      }
    }

    if (storedRedirect) setRedirectPath(storedRedirect);
    setLoading(false);
  }, []);

  // ✅ Persist auth changes to storage
  useEffect(() => {
    if (user && accessToken && refreshToken) {
      localStorage.setItem("user", JSON.stringify(user));
      storeTokens(accessToken, refreshToken);
    } else {
      clearTokens();
    }
  }, [user, accessToken, refreshToken]);

  // ✅ Persist redirect path
  useEffect(() => {
    if (redirectPath) localStorage.setItem("redirectPath", redirectPath);
    else localStorage.removeItem("redirectPath");
  }, [redirectPath]);

  // ✅ Listen for logout events (from apiClient)
  useEffect(() => {
    const handleLogout = () => logout();
    window.addEventListener("auth:logout", handleLogout);
    return () => window.removeEventListener("auth:logout", handleLogout);
  }, []);

  // ✅ Verify OTP (Signup/Login)
  const verifyOtp = async (userData: any, firebaseToken: string) => {
    setError(null);

    try {
      // ✅ Resolve referral code: manual code on signup overrides captured localStorage referral_id
      const { referralCode, ...restUserData } = userData || {};
      const manualReferral = typeof referralCode === "string" ? referralCode.trim() : "";
      const capturedReferral = localStorage.getItem("referral_id");
      const effectiveReferral = manualReferral || capturedReferral;

      // ✅ Build payload
      const payload: any = {
        ...restUserData,
        firebaseToken,
        name: `${userData?.firstName || ""} ${userData?.lastName || ""}`.trim(),
      };

      if (effectiveReferral) {
        payload.parent_affiliate = effectiveReferral; // add parent_affiliate only if referral exists
      }

      const res = await axios.post("https://api.thegroome.com/auth/signup", payload);

      const { user: newUser, accessToken, refreshToken } = res.data;

      if (res.status === 200 || res.status === 201) {
        // ✅ Save user and tokens
        setUser(newUser);
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
        storeTokens(accessToken, refreshToken);
        localStorage.setItem("user", JSON.stringify(newUser));

        // ✅ Delete referral_id from localStorage after successful signup
        if (capturedReferral) localStorage.removeItem("referral_id");

        // ✅ Sync location to backend if already set in storage and differs from user's record
        await syncSavedLocationIfPending(newUser);

        // ✅ Fetch all addresses once, save into localStorage
        addressService.getAllAddresses().then((addrs) => setStoredAddresses(addrs)).catch((err) => console.warn("Failed to prefetch addresses on signup:", err));
      }

      return true; // ✅ success
    } catch (err: any) {
      console.error("OTP Verification Error:", err);
      setError(err.response?.data?.message || "Server error.");
      throw err; // propagate error
    }
  };

  // ✅ Login with phone + password
  const login = async (phone: string, password: string) => {
    setError(null);
    try {
      const res = await apiClient.post(
        "/auth/login",
        { phone, password },
        { useAuth: false } as any
      );
      const { user: loggedUser, accessToken, refreshToken } = res.data;

      setUser(loggedUser);
      setAccessToken(accessToken);
      setRefreshToken(refreshToken);
      storeTokens(accessToken, refreshToken);
      localStorage.setItem("user", JSON.stringify(loggedUser));

      // ✅ Sync location to backend if already set in storage and differs from user's record
      await syncSavedLocationIfPending(loggedUser);

      // ✅ Fetch all addresses once, save into localStorage
      addressService.getAllAddresses().then((addrs) => setStoredAddresses(addrs)).catch((err) => console.warn("Failed to prefetch addresses on login:", err));

      router.push(redirectPath || "/profile");
      localStorage.removeItem("redirectPath");
    } catch (err: any) {
      console.error("Login Error:", err);
      setError(err.response?.data?.message || "Invalid credentials.");
    }
  };

  // ✅ Refresh access token manually
  const refreshAccessToken = useCallback(async (): Promise<boolean> => {
    const { refreshToken } = getTokens();
    if (!refreshToken) return false;

    try {
      const res = await apiClient.post("/auth/refresh", { refreshToken });
      const { accessToken } = res.data;

      if (accessToken) {
        setAccessToken(accessToken);
        storeAccessToken(accessToken);
        return true;
      }
      logout();
      return false;
    } catch (err) {
      console.error("Refresh Token Error:", err);
      logout();
      return false;
    }
  }, []);

  const acceptAffiliate = async (): Promise<string | null> => {
    if (!user) throw new Error("User not logged in");

    try {
      const res = await axios.post("https://api.thegroome.com/users/accept_affiliate", {
        userId: user.id,
      });

      if (res.status !== 200) throw new Error("Failed to accept affiliate");

      const { affiliate_code } = res.data;

      // Update user state & localStorage
      const updatedUser: User = {
        ...user,
        is_affiliate: true,
        affiliate_code,
      };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      return affiliate_code; // return the code if needed
    } catch (err: any) {
      console.error("Accept Affiliate Error:", err);
      throw err;
    }
  };

  // ✅ Logout
  const logout = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    setRedirectPath(null);

    clearTokens();
    clearStoredAddresses();
    router.push("/auth");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        refreshToken,
        loading,
        error,
        verifyOtp,
        login,
        refreshAccessToken,
        logout,
        redirectPath,
        setRedirectPath,
        acceptAffiliate,
        updateUserLocationState,
        updateUserProfileState,
        syncSavedLocationIfPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ✅ Hook
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
