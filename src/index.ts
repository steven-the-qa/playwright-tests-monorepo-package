/**
 * @repo/playwright-tests
 *
 * Shared utilities for Playwright API testing across all apps in the monorepo.
 * Provides a consistent, chainable API for making HTTP requests with automatic
 * status code validation and detailed logging.
 */

// Re-export everything from @playwright/test to provide a single import path
// This prevents "requiring @playwright/test twice" errors in monorepos
export * from "@playwright/test";

// Export our custom utilities
export { APILogger } from "./logger";
export { RequestHandler } from "./request-handler";
export { createApiTestFixture } from "./fixtures";
