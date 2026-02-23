/**
 * Shared Playwright configuration factory for all apps in the monorepo.
 * This provides a consistent base configuration that can be extended by individual apps.
 */

import type { PlaywrightTestConfig } from "@playwright/test";
import { devices } from "@playwright/test";

// Re-export devices for convenience in app configs
export { devices };

export interface AppConfigOptions {
    /** Absolute path to the app's test directory */
    testDir: string;
    /** Port the app runs on */
    port: number;
    /** Workspace name (e.g. "app-name") - used for web server command */
    workspace: string;
    /** Optional global setup file path */
    globalSetup?: string;
    /** Additional projects beyond the default chrome/api split */
    additionalProjects?: PlaywrightTestConfig["projects"];
    /** Override web server command */
    webServerCommand?: string;
    /** Additional web server env vars */
    webServerEnv?: Record<string, string>;
}

/**
 * Creates a Playwright config with sensible defaults for monorepo apps.
 *
 * @example
 * ```ts
 * import path from "path";
 * import { createPlaywrightConfig } from "@repo/playwright-tests/config";
 *
 * export default createPlaywrightConfig({
 *   testDir: path.join(__dirname, "test/playwright"),
 *   port: 3000,
 *   workspace: "app-name",
 *   globalSetup: path.join(__dirname, "test/playwright/globalSetup.ts")
 * });
 * ```
 */
export function createPlaywrightConfig(
    options: AppConfigOptions
): PlaywrightTestConfig {
    const isCI = !!(process.env.CI ?? "");

    return {
        globalSetup: options.globalSetup,
        testDir: options.testDir,
        outputDir: "test-results/",
        testMatch: "**/*.spec.ts",
        forbidOnly: isCI,
        workers: 1,
        retries: isCI ? 2 : 1,
        timeout: 60000,
        expect: { timeout: 10000 },
        fullyParallel: false, // files run in parallel, tests in a file run sequentially
        maxFailures: 5, // Accounts for flakiness, but will not permit catastrophic failure
        reporter: [["list", { printSteps: true }]],
        use: {
            headless: true,
            trace: "retain-on-failure",
            baseURL: `http://localhost:${options.port}`,
            actionTimeout: 10000,
        },
        projects: [
            // API tests project
            {
                name: "api",
                testMatch: /api\/.*\.spec\.ts/,
                use: {
                    ...devices["Desktop Chrome"],
                    userAgent: "Playwright API",
                    channel: "chromium",
                },
            },
            // Chrome UI tests project
            {
                name: "chrome",
                testMatch: /^(?!.*api\/).*\.spec\.ts$/,
                use: {
                    ...devices["Desktop Chrome"],
                    userAgent: "Playwright Chrome",
                    permissions: ["clipboard-read", "clipboard-write"],
                    channel: "chromium",
                },
            },
            // Optional additional projects (firefox, safari, etc.)
            ...(options.additionalProjects ?? []),
        ],
        webServer: [
            {
                command:
                    options.webServerCommand ??
                    (isCI
                        ? `npm -w ${options.workspace} run start -- --keepAliveTimeout 20000 -p ${options.port} > nohup-server.out 2> nohup-server.err < /dev/null`
                        : `npm -w ${options.workspace} run dev`),
                port: options.port,
                reuseExistingServer: true,
                env: {
                    TEST_MODE: "true",
                    USER: "TEST_USER",
                    ...options.webServerEnv,
                },
            },
        ],
    };
}
