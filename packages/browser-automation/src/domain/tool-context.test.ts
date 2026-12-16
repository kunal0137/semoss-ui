import { describe, expect, it } from "vitest";
import type { McpToolContext } from "../types/browserEvents";
import {
	isBrowserTakeoverTool,
	isLiveBrowserAgentTool,
	isPlayRecordingTool,
} from "./tool-context";

const makeCtx = (name: string, originalName = name): McpToolContext => ({
	type: "MCP",
	id: "tc-1",
	name,
	originalName,
	message: "msg-1",
	roomId: "room-1",
	projectId: "browser-agent",
	parameters: {},
});

describe("browser-agent tool context predicates", () => {
	it("detects browser_takeover in both raw and engine-prefixed forms", () => {
		expect(isBrowserTakeoverTool(makeCtx("browser_takeover"))).toBe(true);
		expect(
			isBrowserTakeoverTool(
				makeCtx("a1b2c3_browser_takeover", "browser_takeover"),
			),
		).toBe(true);
		expect(isBrowserTakeoverTool(makeCtx("BrowserTakeover"))).toBe(true);
		expect(isBrowserTakeoverTool(makeCtx("browser_run_task"))).toBe(false);
	});

	it("detects live browser-agent tools without matching record/replay tools", () => {
		expect(isLiveBrowserAgentTool(makeCtx("browser_run_task"))).toBe(true);
		expect(isLiveBrowserAgentTool(makeCtx("browser_open"))).toBe(true);
		expect(isLiveBrowserAgentTool(makeCtx("browser_act"))).toBe(true);
		expect(isLiveBrowserAgentTool(makeCtx("browser_takeover"))).toBe(true);
		expect(isLiveBrowserAgentTool(makeCtx("record_browser_session"))).toBe(
			false,
		);
		expect(isPlayRecordingTool(makeCtx("browser_takeover"))).toBe(false);
	});
});
