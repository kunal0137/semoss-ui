// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentRunConfig } from "../../../domain/automation.types";
import { AgentRunForm } from "./agent-run-form";

const { usePixel } = vi.hoisted(() => ({ usePixel: vi.fn() }));

vi.mock("@semoss/sdk/react", () => ({ usePixel }));
vi.mock("./engine-picker-field", () => ({
	EnginePickerField: () => <div data-testid="model" />,
}));
vi.mock("./project-select", () => ({
	AutomationProjectSelect: () => <div data-testid="agent" />,
}));
vi.mock("./pill-input", () => ({ BoundInput: () => null }));

let root: Root;
let container: HTMLDivElement;
const onChange = vi.fn();

/** Whether the form asks for a model, given what the agent's metadata says. */
async function asksForModel(
	metadata: Record<string, unknown> | null,
	config: Partial<AgentRunConfig> = {},
) {
	usePixel.mockReturnValue({ data: metadata });
	await act(async () =>
		root.render(
			<AgentRunForm
				config={{
					workspaceId: "a1",
					engineId: "",
					command: "",
					...config,
				}}
				upstreamVars={[]}
				onChange={onChange}
			/>,
		),
	);
	return container.querySelector("[data-testid=model]") !== null;
}

beforeEach(() => {
	onChange.mockClear();
	container = document.createElement("div");
	root = createRoot(container);
});
afterEach(() => act(() => root.unmount()));

describe("AgentRunForm", () => {
	it("asks for a model only for an agent the platform runs", async () => {
		expect(await asksForModel(null)).toBe(true);
		expect(await asksForModel({})).toBe(true);
		expect(await asksForModel({ external_agent: "true" })).toBe(false);
		expect(usePixel.mock.lastCall?.[0]).toBe(
			'GetProjectMetadata(project=["a1"], metaKeys=["external_agent"]);',
		);
	});

	it("has the step remember an external agent, without a model", async () => {
		await asksForModel(null, { engineId: "m1" });
		await asksForModel({}, { engineId: "m1" });
		expect(onChange).not.toHaveBeenCalled();

		await asksForModel({ external_agent: "true" }, { engineId: "m1" });
		expect(onChange).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ externalAgent: true, engineId: "" }),
		);
	});

	it("keeps a remembered agent as it is while its metadata loads", async () => {
		expect(await asksForModel(null, { externalAgent: true })).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
	});
});
