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

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
}

export interface UpdateProfileResponse {
  success: boolean;
  message?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    role?: string;
    city?: string | null;
    state?: string | null;
    is_affiliate?: boolean;
    affiliate_code?: string;
    avatar?: string;
  };
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success?: boolean;
  message?: string;
}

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

/**
 * Updates user name and/or email via PATCH /users/profile.
 */
export const updateUserProfile = async (
  payload: UpdateProfilePayload
): Promise<UpdateProfileResponse> => {
  const body: UpdateProfilePayload = {};

  if (payload.name !== undefined) {
    body.name = payload.name.trim();
  }
  if (payload.email !== undefined) {
    body.email = payload.email.trim().toLowerCase();
  }

  const res = await apiClient.patch<UpdateProfileResponse>("/users/profile", body);
  return res.data;
};

/**
 * Changes the authenticated user's password via PATCH /users/change-password.
 */
export const changeUserPassword = async (
  payload: ChangePasswordPayload
): Promise<ChangePasswordResponse> => {
  const res = await apiClient.patch<ChangePasswordResponse>(
    "/users/change-password",
    payload
  );
  return res.data;
};
