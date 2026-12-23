import { runPixel } from "@semoss/sdk/react";
import { isRecord } from "@semoss/utility/object";

/** The levels a list of log lines can start from, lowest first. */
export const APP_LOG_LEVELS = ["INFO", "WARN", "ERROR"] as const;

export type AppLogLevel = (typeof APP_LOG_LEVELS)[number];

/** Where a line came from: the app's Python, its Java, a pixel, or SEMOSS. */
export const APP_LOG_SOURCES = ["PYTHON", "JAVA", "PIXEL", "PLATFORM"] as const;

export type AppLogSource = (typeof APP_LOG_SOURCES)[number];

/** Most lines the backend returns in one read. */
export const APP_LOG_MAX_LINES = 1000;

/** One line an app logged, on any of the servers that run it. */
export interface AppLogLine {
	id: string;
	/** When it was logged, as ISO text in UTC. */
	timestamp: string;
	level: string;
	source: string;
	message: string;
	/** The whole text of a long message and the stack trace, or null. */
	details: string | null;
	/** The server that logged it. */
	pod: string;
	/** The request it was logged in, or null. */
	requestId: string | null;
	/** The person whose request it was, or null. */
	userId: string | null;
}

/** What one read returns. */
export interface AppLogPage {
	/** The lines, newest first. */
	lines: AppLogLine[];
	/**
	 * The lowest level that can be read here. Above INFO, the INFO lines are
	 * only in the platform's own log system.
	 */
	lowestLevel: string;
}

/** Which lines to read. An empty filter matches every line. */
export interface AppLogFilters {
	level: AppLogLevel;
	source: AppLogSource | "";
	pod: string;
	requestId: string;
	search: string;
	/** How many hours back from now to read. */
	hours: number;
}

/**
 * Build the pixel that reads an app's lines.
 * @param projectId - The app
 * @param filters - Which lines
 * @param limit - The most lines to return
 * @param now - The time the hours count back from
 * @returns The pixel
 */
export const buildAppLogsPixel = (
	projectId: string,
	filters: AppLogFilters,
	limit: number,
	now: number,
): string => {
	const start = new Date(now - filters.hours * 60 * 60 * 1000).toISOString();
	const values: [string, string | number][] = [
		["project", projectId],
		["level", filters.level],
		["source", filters.source],
		["pod", filters.pod],
		["requestId", filters.requestId],
		["search", filters.search.trim()],
		["startDate", start],
		["limit", limit],
	];
	const args = values
		.filter(([, value]) => value !== "")
		.map(([key, value]) => `${key}=[${JSON.stringify(value)}]`);
	return `META | GetAppLogs(${args.join(", ")});`;
};

const textOrNull = (value: unknown): string | null =>
	typeof value === "string" && value !== "" ? value : null;

/**
 * Check a GetAppLogs answer and map it to a page of lines.
 * @param output - What the reactor returned
 * @returns The page
 * @throws Error when the answer holds no list of lines
 */
export const parseAppLogs = (output: unknown): AppLogPage => {
	if (!isRecord(output) || !Array.isArray(output.lines)) {
		throw new Error("The log response did not contain a list of lines.");
	}
	const lines = output.lines.map((line: unknown) => {
		if (
			!isRecord(line) ||
			typeof line.id !== "string" ||
			typeof line.timestamp !== "string"
		) {
			throw new Error("The log response contained a line it cannot read.");
		}
		return {
			id: line.id,
			timestamp: line.timestamp,
			level: String(line.level ?? ""),
			source: String(line.source ?? ""),
			message: String(line.message ?? ""),
			details: textOrNull(line.details),
			pod: String(line.pod ?? ""),
			requestId: textOrNull(line.requestId),
			userId: textOrNull(line.userId),
		};
	});
	return { lines, lowestLevel: String(output.lowestLevel ?? "INFO") };
};

/**
 * Read an app's log lines from every server that ran it, newest first.
 * @param projectId - The app
 * @param filters - Which lines
 * @param limit - The most lines to return
 * @returns The page of lines
 * @throws Error with the backend's reason when the read fails
 */
export const getAppLogs = async (
	projectId: string,
	filters: AppLogFilters,
	limit: number,
): Promise<AppLogPage> => {
	const response = await runPixel(
		buildAppLogsPixel(projectId, filters, limit, Date.now()),
	);
	const result = response?.pixelReturn?.[0];
	if (!result || result.operationType?.includes("ERROR")) {
		throw new Error(
			typeof result?.output === "string" ? result.output : "",
		);
	}
	return parseAppLogs(result.output);
};
