import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppLogLine } from "@/api/app-logs";
import { AppLogs } from "./app-logs";

const getAppLogs = vi.hoisted(() => vi.fn());
vi.mock("@/api/app-logs", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/api/app-logs")>()),
	getAppLogs,
}));
vi.mock("@semoss/i18n", () => ({
	useTranslation: () => ({ t: (key: string) => key }),
}));

const line = (id: string, pod: string): AppLogLine => ({
	id,
	timestamp: "2026-01-02T03:04:05.678Z",
	level: "INFO",
	source: "PYTHON",
	message: `message ${id}`,
	details: null,
	pod,
	requestId: `request-${id}`,
	userId: "jdoe",
});

beforeEach(() => {
	getAppLogs.mockReset();
});
afterEach(cleanup);

describe("AppLogs", () => {
	it("shows the lines of every server in one list", async () => {
		getAppLogs.mockResolvedValue({
			lines: [line("1", "pod-1"), line("2", "pod-2")],
			lowestLevel: "INFO",
		});
		render(<AppLogs projectId="app-1" />);

		expect(await screen.findByText("message 1")).toBeTruthy();
		expect(screen.getByText("pod-1")).toBeTruthy();
		expect(screen.getByText("pod-2")).toBeTruthy();
	});

	it("says when the INFO lines are kept elsewhere", async () => {
		getAppLogs.mockResolvedValue({ lines: [], lowestLevel: "WARN" });
		render(<AppLogs projectId="app-1" />);

		expect(await screen.findByText("infoElsewhere")).toBeTruthy();
	});

	it("narrows to one request", async () => {
		getAppLogs.mockResolvedValue({
			lines: [line("1", "pod-1")],
			lowestLevel: "INFO",
		});
		render(<AppLogs projectId="app-1" />);
		await screen.findByText("message 1");

		fireEvent.click(screen.getByRole("button", { name: "showDetails" }));
		fireEvent.click(screen.getByRole("button", { name: "showRequest" }));

		await waitFor(() =>
			expect(getAppLogs).toHaveBeenLastCalledWith(
				"app-1",
				expect.objectContaining({ requestId: "request-1" }),
				200,
			),
		);
	});

	it("shows why the lines could not be read", async () => {
		getAppLogs.mockRejectedValue(new Error("Not enabled"));
		render(<AppLogs projectId="app-1" />);

		expect(await screen.findByText("Not enabled")).toBeTruthy();
	});
});
