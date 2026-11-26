import { apiClient } from "./apiClient";

export interface UpdateLocationPayload {
  userId?: string;
  city: string;
  state: string;
}

/**
 * Checks whether current location matches new location (case-insensitive and trimmed).
 * If newCity or newState is missing/empty, returns true to avoid wiping or overwriting with invalid data.
 */
export const isSameLocation = (
  currentCity?: string | null,
  currentState?: string | null,
  newCity?: string | null,
  newState?: string | null
): boolean => {
  if (!newCity || !newState) return true;

  const normalize = (val?: string | null) => val?.trim().toLowerCase() || "";

  return (
    normalize(currentCity) === normalize(newCity) &&
    normalize(currentState) === normalize(newState)
  );
};

/**
 * Syncs user city and state to backend database via POST /users/update-location.
 */
export const syncUserLocationToBackend = async (
  city: string,
  state: string,
  userId?: string
) => {
  const payload: UpdateLocationPayload = {
    userId,
    city: city.trim(),
    state: state.trim(),
  };

  return await apiClient.post("/users/update-location", payload);
};
