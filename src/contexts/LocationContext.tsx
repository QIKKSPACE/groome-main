"use client";

import React, {
  createContext,
  useState,
  useEffect,
  ReactNode,
  useContext,
} from "react";
import { useAuth } from "./AuthContext";
import { isSameLocation, syncUserLocationToBackend } from "../api/userService";

export interface UserLocation {
  lat?: number;
  lng?: number;
  pincode?: string;
  city?: string;
  state?: string;
  type?: "gps" | "pincode" | "city";
}

interface LocationContextType {
  location: UserLocation | null;
  updateLocation: (data: UserLocation) => void;
}

const LocationContext = createContext<LocationContextType | undefined>(
  undefined
);

export const LocationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const { user, updateUserLocationState } = useAuth();

  useEffect(() => {
    const saved = localStorage.getItem("userLocation");
    if (saved) {
      try {
        setLocation(JSON.parse(saved));
      } catch (err) {
        console.error("Failed to parse userLocation:", err);
      }
    }
  }, []);

  const updateLocation = (data: UserLocation) => {
    const city = data.city?.trim() || "";
    const state = data.state?.trim() || "";

    const normalizedData: UserLocation = {
      ...data,
      city: city || data.city,
      state: state || data.state,
    };

    // 1. Always update local state & local storage for UI responsiveness
    setLocation(normalizedData);
    localStorage.setItem("userLocation", JSON.stringify(normalizedData));

    // 2. If user is logged in, sync to backend if city and state are new
    if (user?.id && city && state) {
      const alreadyHasSameLocation = isSameLocation(
        user.city,
        user.state,
        city,
        state
      );

      if (!alreadyHasSameLocation) {
        syncUserLocationToBackend(city, state, user.id)
          .then(() => {
            updateUserLocationState?.(city, state);
          })
          .catch((err) => {
            console.error("Failed to update user location in backend:", err);
          });
      }
    }
    // 3. If user is NOT logged in, we do NOT send to backend.
    // It remains in localStorage and will be synced upon login.
  };

  return (
    <LocationContext.Provider value={{ location, updateLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error("useLocation must be used within a LocationProvider");
  }
  return context;
};
