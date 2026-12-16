import { isRecord } from "@semoss/utility/object";
import type { McpToolContext } from "../types/browserEvents";

export function getToolStringParameter(
	context: McpToolContext | null,
	key: string,
): string {
	const value = context?.parameters?.[key];
	return typeof value === "string" ? value.trim() : "";
}

export function getToolStringMapParameter(
	context: McpToolContext | null,
	key: string,
): Record<string, string> {
	const value = context?.parameters?.[key];
	if (!isRecord(value)) {
		return {};
	}
	return Object.fromEntries(
		Object.entries(value).flatMap(([name, item]) =>
			typeof item === "string" ||
			typeof item === "number" ||
			typeof item === "boolean"
				? [[name, String(item)]]
				: [],
		),
	);
}

function getToolFunctionName(context: McpToolContext | null): string {
	return (context?.originalName || context?.name || "").trim();
}

export function isPlayRecordingTool(context: McpToolContext | null): boolean {
	const name = getToolFunctionName(context);
	if (
		name === "play_playwright_sockets_recording" ||
		name.endsWith("_play_playwright_sockets_recording") ||
		name === "PlayPlaywrightSocketsRoomRecording" ||
		name.endsWith("_PlayPlaywrightSocketsRoomRecording")
	) {
		return true;
	}
	const recordingFile = context?.parameters?.recording_file;
	return (
		typeof recordingFile === "string" &&
		recordingFile.trim().endsWith(".json")
	);
}

/** True when the Playground tool call explicitly paused for human browser takeover. */
export function isBrowserTakeoverTool(context: McpToolContext | null): boolean {
	const name = getToolFunctionName(context).toLowerCase();
	return (
		name === "browser_takeover" ||
		name.endsWith("_browser_takeover") ||
		name === "browsertakeover" ||
		name.endsWith("_browsertakeover")
	);
}

/** True when the Playground tool call drives the shared live browser-agent session. */
export function isLiveBrowserAgentTool(
	context: McpToolContext | null,
): boolean {
	if (isBrowserTakeoverTool(context)) {
		return true;
	}
	const name = getToolFunctionName(context).toLowerCase();
	return (
		name === "browser_run_task" ||
		name.endsWith("_browser_run_task") ||
		name === "browserruntask" ||
		name.endsWith("_browserruntask") ||
		name === "browser_open" ||
		name.endsWith("_browser_open") ||
		name === "browseropen" ||
		name.endsWith("_browseropen") ||
		name === "browser_act" ||
		name.endsWith("_browser_act") ||
		name === "browseract" ||
		name.endsWith("_browseract")
	);
}
