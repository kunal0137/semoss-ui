import { useCallback, useEffect, useState } from "react";
import { type AppLogFilters, type AppLogPage, getAppLogs } from "@/api/app-logs";
import {
	type UsePolledReadResult,
	usePolledRead,
} from "@/hooks/use-polled-read";

const LIVE_INTERVAL_MS = 5000;

/** What {@link useAppLogs} reads. */
export interface UseAppLogsOptions {
	/** The app. */
	projectId: string;
	/** Which lines. */
	filters: AppLogFilters;
	/** The most lines to read. */
	limit: number;
	/** Whether to read again every few seconds. */
	isLive: boolean;
	/** What the error says when a failure gives no reason. */
	errorMessage: string;
}

/**
 * Read an app's log lines, and keep reading while live. A hidden browser tab
 * does not poll, so a page left open costs the server nothing.
 * @param options - The app and which of its lines
 * @returns The lines and the state of their read
 */
export const useAppLogs = ({
	projectId,
	filters,
	limit,
	isLive,
	errorMessage,
}: UseAppLogsOptions): UsePolledReadResult<AppLogPage> => {
	const [tick, setTick] = useState(0);

	useEffect(() => {
		if (!isLive) {
			return;
		}
		const timer = window.setInterval(() => {
			if (document.visibilityState === "visible") {
				setTick((count) => count + 1);
			}
		}, LIVE_INTERVAL_MS);
		return () => window.clearInterval(timer);
	}, [isLive]);

	const read = useCallback(
		() => getAppLogs(projectId, filters, limit),
		[projectId, filters, limit],
	);

	return usePolledRead({
		queryKey: JSON.stringify([projectId, filters, limit]),
		read,
		pollKey: tick,
		errorMessage,
	});
};
