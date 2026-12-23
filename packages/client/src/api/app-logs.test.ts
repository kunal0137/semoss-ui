import { describe, expect, it, vi } from "vitest";
import {
	type AppLogFilters,
	buildAppLogsPixel,
	getAppLogs,
	parseAppLogs,
} from "./app-logs";

const runPixel = vi.hoisted(() => vi.fn());
vi.mock("@semoss/sdk/react", () => ({ runPixel }));

const FILTERS: AppLogFilters = {
	level: "INFO",
	source: "",
	pod: "",
	requestId: "",
	search: "",
	hours: 1,
};

describe("buildAppLogsPixel", () => {
	it("leaves out the filters that are not set", () => {
		expect(
			buildAppLogsPixel("app-1", FILTERS, 200, Date.UTC(2026, 0, 2, 1)),
		).toBe(
			'META | GetAppLogs(project=["app-1"], level=["INFO"], startDate=["2026-01-02T00:00:00.000Z"], limit=[200]);',
		);
	});

	it("writes a search with quotes as one value", () => {
		expect(
			buildAppLogsPixel(
				"app-1",
				{ ...FILTERS, search: ' say "hi"\\ ' },
				200,
				0,
			),
		).toContain('search=["say \\"hi\\"\\\\"]');
	});
});

describe("parseAppLogs", () => {
	it("refuses an answer that is not a list of lines", () => {
		expect(() => parseAppLogs([])).toThrow();
		expect(() =>
			parseAppLogs({ lines: [{ message: "no id" }] }),
		).toThrow();
	});
});

describe("getAppLogs", () => {
	it("throws the backend's reason", async () => {
		runPixel.mockResolvedValue({
			pixelReturn: [{ operationType: ["ERROR"], output: "Not enabled" }],
		});
		await expect(getAppLogs("app-1", FILTERS, 200)).rejects.toThrow(
			"Not enabled",
		);
	});
});
