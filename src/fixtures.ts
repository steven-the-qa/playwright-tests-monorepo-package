/* eslint-disable react-hooks/rules-of-hooks */
import { test as base } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { RequestHandler } from "./request-handler";
import { APILogger } from "./logger";

type TestOptions = {
    api: RequestHandler;
};

/**
 * Creates a Playwright test fixture with RequestHandler
 *
 * @param defaultBaseUrl - (Optional) The default base URL for API requests (e.g., "http://localhost:3000/api")
 *                         Defaults to "http://localhost:3000/api" if not provided
 * @returns Extended Playwright test object with `api` fixture
 *
 * @example
 * // With custom base URL:
 * import { createApiTestFixture } from "@repo/playwright-tests/fixtures";
 * import { getApiUrl } from "./config";
 *
 * export const test = createApiTestFixture(getApiUrl("main"));
 *
 * @example
 * // With default base URL:
 * import { createApiTestFixture } from "@repo/playwright-tests/fixtures";
 *
 * export const test = createApiTestFixture();
 *
 * // In your test files:
 * import { test } from "test/playwright/api/utils/fixtures";
 *
 * test("GET /users returns user list", async ({ api }) => {
 *     const response = await api.path("/users").getRequest(200);
 *     expect(response.data).toBeDefined();
 * });
 */
export function createApiTestFixture(defaultBaseUrl?: string) {
    return base.extend<TestOptions>({
        api: async (
            { request }: { request: APIRequestContext },
            use: (handler: RequestHandler) => Promise<void>
        ) => {
            const logger = new APILogger();
            const requestHandler = new RequestHandler(
                request,
                logger,
                defaultBaseUrl
            );
            await use(requestHandler);
        },
    });
}
