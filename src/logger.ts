/**
 * API Logger for Playwright API Tests
 *
 * Provides detailed logging of API request/response activity for debugging test failures.
 */
type LogEntry = { type: string; data: unknown };
export class APILogger {
    private recentLogs: LogEntry[] = [];
    /**
     * Log an API request with its details
     * @param method - HTTP method (GET, POST, PUT, DELETE, etc.)
     * @param url - Full request URL
     * @param headers - Request headers
     * @param body - Optional request body
     */
    logRequest(
        method: string,
        url: string,
        headers: Record<string, string>,
        body?: unknown
    ) {
        const logEntry = { method, url, headers, body };
        this.recentLogs.push({ type: "Request Details", data: logEntry });
    }
    /**
     * Log an API response with its details
     * @param statusCode - HTTP status code
     * @param body - Optional response body
     */
    logResponse(statusCode: number, body?: unknown) {
        const logEntry = { statusCode, body };
        this.recentLogs.push({ type: "Response Details", data: logEntry });
    }
    /**
     * Get all logged request/response activity as a formatted string
     * @returns Formatted string of all recent API activity
     */
    getRecentLogs() {
        const logs = this.recentLogs
            .map(
                (log) =>
                    `===${log.type}===\n${JSON.stringify(log.data, null, 4)}`
            )
            .join("\n\n");
        return logs;
    }
}
