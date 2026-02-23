# @repo/playwright-tests

**Complete Playwright testing infrastructure for the monorepo.** This package provides everything you need for end-to-end and API testing: the Playwright runtime, configuration factory, API testing utilities, and a binary wrapper for running tests.

## Why Centralize Playwright?

Having Playwright in one place solves critical monorepo problems:

1. **Single Playwright Instance** - Only `@repo/playwright-tests` has `@playwright/test` as a dependency. This prevents the dreaded "requiring @playwright/test twice" error that occurs when multiple packages install their own copies.

2. **Version Consistency** - All apps use the exact same Playwright version, ensuring consistent test behavior across the monorepo.

3. **Shared Configuration** - Common test settings (timeouts, retries, CI detection) are defined once in the base config factory.

4. **Test Utilities** - API testing utilities (`RequestHandler`, `APILogger`) are available to all apps without duplication.

5. **Single Binary** - The `playwright-tests` binary wrapper ensures tests run in the correct workspace context with proper environment variables.

## What's Included

This package is a **complete testing solution**. It provides:

### 1. Playwright Runtime 🎭

-   **Single `@playwright/test` Installation** - Only this package has Playwright as a dependency
-   **Version Control** - Enforced via root package.json overrides
-   **Centralized Updates** - Update Playwright version in one place for all apps

### 2. Configuration Factory ⚙️

-   **`createPlaywrightConfig()`** - Sensible defaults with app-specific customization
-   **Automatic Web Server** - Starts your app with correct port and commands
-   **Device Presets** - Chrome, Firefox, Safari, and mobile configurations
-   **CI Optimization** - Automatic worker count, retries, and reporter settings

### 3. API Testing Utilities 🔧

-   **`RequestHandler`** - Chainable API for building HTTP requests
-   **`APILogger`** - Detailed request/response logging for debugging failures
-   **Status Validation** - Automatic verification of expected status codes
-   **`createApiTestFixture()`** - Helper for setting up API test fixtures

### 4. Binary Wrapper 📦

-   **`playwright-tests` Command** - Single entry point for running all tests
-   **Workspace Detection** - Automatically runs from correct app directory
-   **Environment Forwarding** - Passes all env vars to Playwright
-   **Single CLI** - Ensures consistent Playwright instance across monorepo

### 5. Type-Safe Re-exports 📤

-   **Everything from `@playwright/test`** - test, expect, Page, Locator, devices, etc.
-   **Custom Utilities** - RequestHandler, APILogger, createApiTestFixture
-   **TypeScript Support** - Full type safety throughout

## Installation

### For a New App

Add `@playwright/test` and `@repo/playwright-tests` to your app's `devDependencies`:

```json
{
    "devDependencies": {
        "@playwright/test": "1.56.1",
        "@repo/playwright-tests": "0.0.0"
    }
}
```

**Important:** Apps need `@playwright/test` as a devDependency for type support, but should **never import from it directly**.

## Configuration Setup

### 1. Create Playwright Config

Create `playwright.config.ts` in your app directory:

```typescript
// apps/your-app/playwright.config.ts
import "dotenv/config";
import path from "path";
import { createPlaywrightConfig, devices } from "@repo/playwright-tests/config";

const testDir = path.join(__dirname, "test/playwright");
const globalSetup = path.join(__dirname, "test/playwright/globalSetup.ts");

export default createPlaywrightConfig({
    testDir,
    globalSetup,
    port: 3000,
    workspace: "your-app", // npm workspace name

    // Optional: Add additional browser projects
    additionalProjects: [
        {
            name: "firefox",
            testMatch: /^(?!.*api\/).*\.spec\.ts$/,
            use: {
                ...devices["Desktop Firefox"],
                userAgent: "Playwright Firefox",
            },
        },
    ],
});
```

**Critical Config Notes:**

-   **Import from `/config`** - Use `@repo/playwright-tests/config`, not the main export (prevents triggering test context in config files)
-   **Set `workspace`** - The npm workspace name for web server commands
-   **Use `__dirname`** - Ensures absolute paths work regardless of where tests are run from
-   **Import `devices`** - If you need device configs for `additionalProjects`, import from `/config`

### 2. Add npm Scripts

Add test scripts to your app's `package.json`:

```json
{
    "scripts": {
        "test:api": "npm exec playwright-tests -- test --project=api",
        "e2e": "npm exec playwright-tests -- test",
        "e2e:ui": "npm exec playwright-tests -- test --ui",
        "e2e:debug": "npm exec playwright-tests -- test --ui --debug",
        "e2e:chrome": "npm exec playwright-tests -- test --project=chrome",
        "e2e:firefox": "npm exec playwright-tests -- test --project=firefox"
    }
}
```

**Command Format:**

```bash
npm exec playwright-tests -- [playwright args]
```

The `playwright-tests` binary automatically:

-   Detects the current workspace from `npm exec`
-   Sets `process.env.PWD` to the app directory
-   Finds the config file in that directory
-   Runs Playwright with the centralized installation

## Config Factory API

### `createPlaywrightConfig(options)`

Creates a Playwright config with sensible defaults.

```typescript
interface AppConfigOptions {
    /** Absolute path to test directory */
    testDir: string;

    /** Port the app runs on */
    port: number;

    /** npm workspace name (e.g., "app-name") */
    workspace: string;

    /** Optional global setup file path */
    globalSetup?: string;

    /** Additional browser projects beyond chrome/api */
    additionalProjects?: PlaywrightTestConfig["projects"];

    /** Override web server command */
    webServerCommand?: string;

    /** Additional web server env vars */
    webServerEnv?: Record<string, string>;
}
```

### Default Projects

The base config includes:

-   **api** - API tests (matches `/api/.*\.spec\.ts`)

    -   Uses Chrome/Chromium
    -   User agent: "Playwright API"

-   **chrome** - UI tests (excludes api tests)
    -   Uses Chrome/Chromium
    -   User agent: "Playwright Chrome"
    -   Permissions: clipboard-read, clipboard-write

Apps can add more projects via `additionalProjects`.

### Default Settings

-   **Workers**: 2 in CI, unlimited locally
-   **Retries**: 2 in CI, 1 locally
-   **Timeout**: 60s per test
-   **Expect Timeout**: 10s for assertions
-   **Parallel**: Tests in different files run in parallel
-   **Max Failures**: 5 (stops after 5 failures to prevent cascade)

### Web Server

The config automatically starts your app's dev/start server:

```typescript
// Default web server command
isCI
    ? `npm -w ${workspace} run start -- --keepAliveTimeout 20000 -p ${port}`
    : `npm -w ${workspace} run dev`;
```

Override with `webServerCommand` if your app has different conventions.

## Writing Tests

### Test Files

**Important:** Always import from `@repo/playwright-tests`, never from `@playwright/test`:

```typescript
// ✅ Correct
import { test, expect } from "@repo/playwright-tests";
import type { Page, Locator } from "@repo/playwright-tests";

// ❌ Wrong - causes "requiring @playwright/test twice"
import { test, expect } from "@playwright/test";
```

### E2E Tests

```typescript
// apps/your-app/test/playwright/login.spec.ts
import { test, expect } from "@repo/playwright-tests";

test("user can log in", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("user@example.com");
    await page.getByLabel("Password").fill("password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL("/dashboard");
});
```

### API Tests

#### 1. Create API Fixture

```typescript
// apps/your-app/test/playwright/api/utils/fixtures/index.ts
import {
    test as base,
    RequestHandler,
    APILogger,
} from "@repo/playwright-tests";

type TestOptions = {
    api: RequestHandler;
};

export const test = base.extend<TestOptions>({
    api: async ({ request }, use) => {
        const logger = new APILogger();
        const requestHandler = new RequestHandler(
            request,
            logger,
            "http://localhost:3000/api" // default base URL
        );
        await use(requestHandler);
    },
});
```

#### 2. Write API Tests

```typescript
// apps/your-app/test/playwright/api/users.spec.ts
import { test } from "test/playwright/api/utils/fixtures";
import { expect } from "@repo/playwright-tests";

test("GET /users returns user list", async ({ api }) => {
    const response = await api
        .path("/users")
        .params({ limit: 10, page: 1 })
        .getRequest(200); // Validates status code

    expect(response.data).toBeDefined();
    expect(response.data.length).toBeLessThanOrEqual(10);
});

test("POST /users creates new user", async ({ api }) => {
    const newUser = await api
        .path("/users")
        .headers({ "Content-Type": "application/json" })
        .body({ name: "John Doe", email: "john@example.com" })
        .postRequest(201);

    expect(newUser.id).toBeDefined();
});
```

### RequestHandler API

Chainable methods for building requests:

-   `.url(baseUrl)` - Override the default base URL
-   `.path(path)` - Set the endpoint path
-   `.params(params)` - Set query parameters
-   `.headers(headers)` - Set request headers
-   `.body(body)` - Set request body
-   `.timeout(ms)` - Set request timeout

Request methods (all require status code):

-   `.getRequest(statusCode)` - Perform GET request
-   `.postRequest(statusCode)` - Perform POST request
-   `.patchRequest(statusCode)` - Perform PATCH request
-   `.putRequest(statusCode)` - Perform PUT request
-   `.deleteRequest(statusCode)` - Perform DELETE request

## Running Tests

Always prefer to run tests from the monorepo root, _not_ inside the `apps/*` directories.

```bash
# Run all tests for an app
npm -w your-app run e2e

# Run API tests only
npm -w your-app run e2e:api

# Run tests in Chrome browser
npm -w your-app run e2e:chrome

# Run tests in UI mode (great for debugging & developing)
npm -w your-app run e2e:ui

# Run a specific test
npm -w your-app run e2e:chrome -- someTestName # will work for tests OUTSIDE OF test/playwright/api directory
npm -w your-app run e2e:api -- someAPITest # will work for tests in test/playwright/api directory
```

## How It Works

### The Binary Wrapper

The `playwright-tests` binary (`packages/playwright-tests/bin/playwright-tests`) is a Node.js script that:

1. Receives the current working directory from npm via `process.env.PWD`
2. Forwards all arguments to Playwright CLI
3. Uses the Playwright installation from `packages/playwright-tests/node_modules`
4. Ensures a single Playwright instance for the entire monorepo

```javascript
// Simplified version
const playwrightCli = join(
    __dirname,
    "..",
    "node_modules",
    ".bin",
    "playwright"
);

const result = spawnSync(playwrightCli, args, {
    stdio: "inherit",
    env: process.env,
    cwd: process.env.PWD, // App directory set by npm
});
```

### The Config Separation

**Why the separation?** When config files import from `@playwright/test`, they trigger the test framework to initialize. Then when test files import from `@playwright/test`, Playwright sees this as "requiring twice" and throws an error.

To prevent this, configs and tests use different entry points:

-   **Config files** import from `@repo/playwright-tests/config`

    -   Exports: `createPlaywrightConfig`, `devices`, types only
    -   Imports from `@playwright/test` but doesn't trigger test instance initialization
    -   Safe to use in configuration files

-   **Test files** import from `@repo/playwright-tests`
    -   Re-exports everything from `@playwright/test` (including test framework)
    -   This is where the test instance is actually created
    -   Provides `RequestHandler`, `APILogger`, etc.

**How it works:**

1. Config files import from `/config` (no test instance created)
2. `createPlaywrightConfig()` uses `devices` internally
3. Test files import from main export (creates the ONE test instance)
4. Tests run using that single instance

This ensures only ONE instance of the Playwright test framework is ever created.

## Troubleshooting

### "requiring @playwright/test twice"

**Cause:** Test files are importing from `@playwright/test` directly.

**Fix:** Change imports to use `@repo/playwright-tests`:

```typescript
// Change this
import { test } from "@playwright/test";

// To this
import { test } from "@repo/playwright-tests";
```

### "test() called in wrong context"

**Cause:** Config files are importing from the main export instead of `/config`.

**Fix:** Update config imports:

```typescript
// Change this
import { createPlaywrightConfig, devices } from "@repo/playwright-tests";

// To this
import { createPlaywrightConfig, devices } from "@repo/playwright-tests/config";
```

### "No tests found"

**Cause:** The `testDir` path in config is incorrect.

**Fix:** Use `__dirname` for absolute paths:

```typescript
const testDir = path.join(__dirname, "test/playwright");
```

### Tests fail with "Cannot find module"

**Cause:** App doesn't have `@playwright/test` as a devDependency for types.

**Fix:** Add to app's `package.json`:

```json
{
    "devDependencies": {
        "@playwright/test": "1.56.1"
    }
}
```

## Best Practices

### Test Organization

1. **API tests** - Place in `test/playwright/api/`
2. **E2E tests** - Place in `test/playwright/` (root level)
3. **Fixtures** - Create in `test/playwright/api/utils/fixtures/`
4. **Helpers** - Create in `test/playwright/helpers/`

### Import Guidelines

1. **Always** import test utilities from `@repo/playwright-tests`
2. **Config files** import from `@repo/playwright-tests/config`
3. **Never** import from `@playwright/test` directly
4. **Always** pass `devices` to `createPlaywrightConfig()`

### Test Data Management

1. **Factories** - Create test data with Prisma
2. **Fixtures** - Reusable data setup patterns
3. **Cleanup** - Use `afterEach` hooks for test isolation
4. **Isolation** - Each test should be independent

### Status Code Validation

Always specify expected status codes:

```typescript
// ✅ Good - validates status
await api.path("/users").getRequest(200);

// ❌ Bad - no validation
await api.path("/users").getRequest();
```

## Package Structure

```
packages/playwright-tests/
├── bin/
│   └── playwright-tests          # Binary wrapper
├── src/
│   ├── index.ts                  # Main export (test utilities)
│   ├── config.ts                 # Config factory (separate export)
│   ├── fixtures.ts               # Test fixture utilities
│   ├── request-handler.ts        # API testing utility
│   ├── logger.ts                 # Request/response logging
│   └── reporter.ts               # Custom reporter types
├── package.json                  # Exports and bin configuration
├── tsconfig.json                 # TypeScript configuration
└── README.md                     # This file
```

## Version Management

The Playwright version is controlled at the monorepo root:

```json
// Root package.json
{
    "overrides": {
        "@playwright/test": "1.56.1"
    }
}
```

This ensures all packages use the same version, even if they list different versions in their `package.json`.

## Migration Guide

### From App-Specific Playwright

If your app currently has its own Playwright setup:

1. **Remove app's Playwright dependency** - Keep `@playwright/test` as devDep for types only
2. **Add `@repo/playwright-tests`** to devDependencies
3. **Create new config** using `createPlaywrightConfig()`
4. **Update test imports** to use `@repo/playwright-tests`
5. **Update npm scripts** to use `playwright-tests`
6. **Remove old utilities** if you had custom `RequestHandler`/`APILogger`

### From Old Config Format

If you're updating from an older centralized config:

1. **Update config imports** to use `/config` export path
2. **Add `workspace` parameter** with your npm workspace name
3. **Pass `devices` parameter** from config import
4. **Update imports** in test files if needed

## Contributing

When adding features to this package:

1. **Maintain single Playwright instance** - Don't add new entry points that import `@playwright/test`
2. **Update this README** - Document new features and APIs
3. **Test across apps** - Verify changes work in all consuming apps
4. **Update TypeScript** - Ensure types are exported correctly

## Examples

### Full Multi-Browser Config

```typescript
// apps/app-name/playwright.config.ts
import "dotenv/config";
import path from "path";
import { createPlaywrightConfig, devices } from "@repo/playwright-tests/config";

const testDir = path.join(__dirname, "test/playwright");
const globalSetup = path.join(__dirname, "test/playwright/globalSetup.ts");

export default createPlaywrightConfig({
    testDir,
    globalSetup,
    port: 3000,
    workspace: "app-name",
    additionalProjects: [
        {
            name: "safari",
            testMatch: /^(?!.*api\/).*\.spec\.ts$/,
            use: {
                ...devices["Desktop Safari"],
                userAgent: "Playwright Safari",
                permissions: ["clipboard-read"],
                browserName: "webkit",
            },
        },
        {
            name: "firefox",
            testMatch: /^(?!.*api\/).*\.spec\.ts$/,
            use: {
                ...devices["Desktop Firefox"],
                userAgent: "Playwright Firefox",
                launchOptions: {
                    firefoxUserPrefs: {
                        "dom.events.asyncClipboard.readText": true,
                        "dom.events.testing.asyncClipboard": true,
                    },
                },
                browserName: "firefox",
            },
        },
    ],
});
```

### Minimal Config

```typescript
// apps/app-name/playwright.config.ts
import "dotenv/config";
import path from "path";
import { createPlaywrightConfig } from "@repo/playwright-tests/config";

const isCI = !!(process.env.CI ?? "");
const PORT = 3002;
const testDir = path.join(__dirname, "tests/playwright");

export default createPlaywrightConfig({
    testDir,
    port: PORT,
    workspace: "app-name",
    webServerCommand: isCI ? `npm run start -- -p ${PORT}` : "npm run dev",
});
```

## Further Reading

-   [Playwright Documentation](https://playwright.dev)
-   [Playwright Best Practices](https://playwright.dev/docs/best-practices)
