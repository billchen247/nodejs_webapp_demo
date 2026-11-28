/* =============================================================================
 * src/services/mern/apiClient.ts — Axios client for the Express API
 * =============================================================================
 *
 * Configured for the existing MERN backend:
 * - withCredentials: true for HttpOnly cookie.
 * - Ignores X-Auth-Token response header (kept for other clients).
 * - Maps API response format to domain types.
 * - Handles errors consistently.
 *
 * @author Bill Chen
 * ===========================================================================
 */

import axios, { type AxiosInstance } from "axios";
import { AppError } from "../../domain/types/index.ts";

export interface ApiErrorResponse {
    error: string;
    details?: unknown;
}

export class MernApiError extends AppError {
    constructor(
        message: string,
        details?: unknown,
    ) {
        super("MERN_API_ERROR", message, details);
    }
}

export const apiClient: AxiosInstance = axios.create({
    baseURL: import.meta.env.VITE_MERN_API_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isAxiosError(error)) {
            const data = error.response?.data as ApiErrorResponse | undefined;
            const message = data?.error || error.message || "Network error";
            throw new MernApiError(message, data?.details);
        }
        throw new MernApiError("Unknown error");
    },
);

export default apiClient;
