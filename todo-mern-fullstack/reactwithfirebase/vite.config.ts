/* =============================================================================
 * vite.config.ts — Build configuration for the React app
 * =============================================================================
 *
 * @author Bill Chen
 * ===========================================================================
 */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        strictPort: true,
        open: true,
    },
    preview: {
        port: 4173,
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
});
