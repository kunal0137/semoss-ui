import "@testing-library/jest-dom";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditExternalAgent } from "./edit-external-agent";
import {
	buildAddExternalAgentPixel,
	buildSetExternalAgentPixel,
	buildTestExternalAgentPixel,
	EMPTY_EXTERNAL_AGENT_CONNECTION,
	isConnectionComplete,
} from "./external-agent-connection";
import { NewExternalAgentForm } from "./new-external-agent-form";

const mocks = vi.hoisted(() => ({
	run: vi.fn(),
	usePixel: vi.fn(),
	refresh: vi.fn(),
	isAdmin: false,
	isAdminOnly: false,
}));
vi.mock("@semoss/sdk/react", async (importOriginal) => ({
	...(await importOriginal<typeof import("@semoss/sdk/react")>()),
	useSessionInsight: () => ({ run: mocks.run }),
	usePixel: mocks.usePixel,
	useSession: (select: (state: unknown) => unknown) =>
		select({ user: { isAdmin: mocks.isAdmin } }),
	useConfig: (select: (state: unknown) => unknown) =>
		select({ isExternalAgentAdminOnly: () => mocks.isAdminOnly }),
}));

/** Types a value in a field. */
const type = (testId: string, value: string) =>
	fireEvent.change(screen.getByTestId(testId), { target: { value } });

/** The pixels that were run. */
const pixels = (): string[] => mocks.run.mock.calls.map(([pixel]) => pixel);

const ADDRESS = "https://agent.example.com";
const TOKEN_ADDRESS = "https://login.example.com/token";

beforeEach(() => {
	mocks.run.mockReset();
	mocks.usePixel.mockReset();
	mocks.isAdmin = false;
	mocks.isAdminOnly = false;
});
afterEach(cleanup);

describe("an external agent's pixels", () => {
	const connection = {
		...EMPTY_EXTERNAL_AGENT_CONNECTION,
		address: ` ${ADDRESS} `,
	};

	it("sends only what the sign in uses", () => {
		const token = { ...connection, authToken: 'a"b' };
		expect(buildTestExternalAgentPixel(token)).toBe(
			`TestExternalAgent(address=["${ADDRESS}"], protocol=["card"], authType=["none"]);`,
		);
		expect(
			buildSetExternalAgentPixel("a1", { ...token, authType: "bearer" }),
		).toBe(
			`SetExternalAgent(workspaceId=["a1"], address=["${ADDRESS}"], protocol=["card"], authType=["bearer"], authToken=["a\\"b"], guardrail=["none"]);`,
		);
		expect(
			buildAddExternalAgentPixel("My agent", "", {
				...token,
				authType: "api_key",
			}),
		).toBe(
			`AddExternalAgent(name=["My agent"], description=[""], address=["${ADDRESS}"], protocol=["card"], authType=["api_key"], authHeader=["X-API-Key"], authToken=["a\\"b"], guardrail=["none"]);`,
		);
	});

	it("sends what an OAuth client and an agent without a card need", () => {
		expect(
			buildTestExternalAgentPixel(
				{
					...connection,
					protocol: "http_json_0.3",
					authType: "oauth",
					authToken: "s",
					tokenAddress: ` ${TOKEN_ADDRESS} `,
					clientId: "c",
					scope: "a b",
				},
				"a1",
			),
		).toBe(
			`TestExternalAgent(address=["${ADDRESS}"], protocol=["http_json_0.3"], authType=["oauth"], authToken=["s"], tokenAddress=["${TOKEN_ADDRESS}"], clientId=["c"], scope=["a b"], workspaceId=["a1"]);`,
		);
	});

	it("saves the guardrail with the connection, and does not test it", () => {
		const guarded = { ...connection, guardrailId: "g1" };
		expect(buildSetExternalAgentPixel("a1", guarded)).toContain(
			'guardrail=["g1"]',
		);
		expect(buildAddExternalAgentPixel("A", "", guarded)).toContain(
			'guardrail=["g1"]',
		);
		expect(buildTestExternalAgentPixel(guarded)).not.toContain("guardrail");
	});

	it("knows when a connection misses something", () => {
		expect(isConnectionComplete(EMPTY_EXTERNAL_AGENT_CONNECTION)).toBe(
			false,
		);
		expect(isConnectionComplete(connection)).toBe(true);
		const bearer = { ...connection, authType: "bearer" as const };
		expect(isConnectionComplete(bearer)).toBe(false);
		expect(isConnectionComplete(bearer, true)).toBe(true);
		expect(
			isConnectionComplete({
				...connection,
				authType: "api_key",
				authHeader: " ",
				authToken: "k",
			}),
		).toBe(false);
		const oauth = {
			...connection,
			authType: "oauth" as const,
			authToken: "s",
			tokenAddress: TOKEN_ADDRESS,
		};
		expect(isConnectionComplete(oauth)).toBe(false);
		expect(isConnectionComplete({ ...oauth, clientId: "c" })).toBe(true);
	});
});

describe("connecting an external agent", () => {
	it("fills in what a tested agent says about itself, then adds it", async () => {
		const onCreated = vi.fn();
		render(<NewExternalAgentForm onCreated={onCreated} />);
		expect(screen.getByTestId("external-agent-test")).toBeDisabled();
		expect(screen.getByTestId("external-agent-create")).toBeDisabled();

		type("external-agent-address", ADDRESS);
		mocks.run.mockResolvedValueOnce({
			errors: [],
			pixelReturn: [
				{
					output: {
						name: "Weather (v2.1)",
						description: "Forecasts",
					},
				},
			],
		});
		fireEvent.click(screen.getByTestId("external-agent-test"));
		await screen.findByTestId("external-agent-found");
		expect(screen.getByTestId("external-agent-name")).toHaveValue(
			"Weather v2 1",
		);
		expect(screen.getByTestId("external-agent-description")).toHaveValue(
			"Forecasts",
		);

		mocks.run.mockResolvedValueOnce({
			errors: [],
			pixelReturn: [{ output: "agent-1" }],
		});
		fireEvent.click(screen.getByTestId("external-agent-create"));
		await waitFor(() => expect(onCreated).toHaveBeenCalledWith("agent-1"));
		expect(pixels()[1]).toContain(
			'AddExternalAgent(name=["Weather v2 1"], description=["Forecasts"]',
		);
	});

	it("keeps a name that was typed, and drops a result once the address changes", async () => {
		render(<NewExternalAgentForm onCreated={vi.fn()} />);
		type("external-agent-name", "Mine");
		type("external-agent-address", ADDRESS);
		mocks.run.mockResolvedValueOnce({
			errors: [],
			pixelReturn: [{ output: { name: "Weather" } }],
		});
		fireEvent.click(screen.getByTestId("external-agent-test"));
		await screen.findByTestId("external-agent-found");
		expect(screen.getByTestId("external-agent-name")).toHaveValue("Mine");
		type("external-agent-address", `${ADDRESS}/other`);
		expect(
			screen.queryByTestId("external-agent-found"),
		).not.toBeInTheDocument();
	});

	it("shows what an agent without a card is called with", async () => {
		render(<NewExternalAgentForm onCreated={vi.fn()} />);
		type("external-agent-address", ADDRESS);
		mocks.run.mockResolvedValueOnce({
			errors: [],
			pixelReturn: [{ output: { name: "", protocol: "jsonrpc_0.3" } }],
		});
		fireEvent.click(screen.getByTestId("external-agent-test"));
		expect(
			await screen.findByTestId("external-agent-found"),
		).toHaveTextContent("A2A 0.3, JSON-RPC");
		// it says no name of its own, so the person gives it one
		expect(screen.getByTestId("external-agent-name")).toHaveValue("");
		expect(screen.getByTestId("external-agent-create")).toBeDisabled();
	});

	it("shows why a test failed", async () => {
		render(<NewExternalAgentForm onCreated={vi.fn()} />);
		type("external-agent-address", ADDRESS);
		mocks.run.mockResolvedValueOnce({
			errors: ["No agent answers there"],
			pixelReturn: [],
		});
		fireEvent.click(screen.getByTestId("external-agent-test"));
		expect(
			await screen.findByTestId("external-agent-test-error"),
		).toHaveTextContent("No agent answers there");
	});
});

describe("editing an external agent", () => {
	const saved = {
		status: "SUCCESS",
		data: {
			workspace_id: "a1",
			address: ADDRESS,
			auth_type: "bearer",
			auth_token: "********",
		},
		refresh: mocks.refresh,
	};

	it("keeps the saved token for its address only", () => {
		mocks.usePixel.mockReturnValue(saved);
		render(<EditExternalAgent workspaceId="a1" name="A" isOwner />);
		expect(screen.getByTestId("external-agent-save")).toBeDisabled();
		expect(screen.getByTestId("external-agent-token")).toHaveValue("");
		expect(screen.getByTestId("external-agent-test")).toBeEnabled();

		type("external-agent-address", "https://other.example.com");
		expect(screen.getByTestId("external-agent-test")).toBeDisabled();
		expect(screen.getByTestId("external-agent-save")).toBeDisabled();
		type("external-agent-token", "new");
		expect(screen.getByTestId("external-agent-save")).toBeEnabled();
	});

	it("asks for the secret again when it would go elsewhere", () => {
		mocks.usePixel.mockReturnValue({
			...saved,
			data: {
				...saved.data,
				auth_type: "oauth",
				protocol: "http_json_1.0",
				token_address: TOKEN_ADDRESS,
				client_id: "c",
				scope: "read",
			},
		});
		render(<EditExternalAgent workspaceId="a1" name="A" isOwner />);
		expect(screen.getByTestId("external-agent-scope")).toHaveValue("read");
		type("external-agent-scope", "write");
		expect(screen.getByTestId("external-agent-save")).toBeEnabled();
		type("external-agent-client-id", "other");
		expect(screen.getByTestId("external-agent-save")).toBeDisabled();
		type("external-agent-client-id", "c");
		type("external-agent-token-address", `${TOKEN_ADDRESS}/2`);
		expect(screen.getByTestId("external-agent-save")).toBeDisabled();
		type("external-agent-token", "new");
		expect(screen.getByTestId("external-agent-save")).toBeEnabled();
	});

	it("shows the saved guardrail and keeps it when something else changes", async () => {
		mocks.usePixel.mockReturnValue({
			...saved,
			data: {
				...saved.data,
				guardrail: "g1",
				guardrail_name: "House rules",
			},
		});
		mocks.run.mockResolvedValueOnce({ errors: [], pixelReturn: [] });
		render(<EditExternalAgent workspaceId="a1" name="A" isOwner />);
		expect(screen.getByText("House rules")).toBeInTheDocument();
		type("external-agent-token", "new");
		fireEvent.click(screen.getByTestId("external-agent-save"));
		await waitFor(() => expect(pixels()[0]).toContain('guardrail=["g1"]'));
	});

	it("lets an editor who is no owner look, not change", () => {
		mocks.usePixel.mockReturnValue(saved);
		render(<EditExternalAgent workspaceId="a1" name="A" isOwner={false} />);
		expect(screen.getByTestId("external-agent-address")).toBeDisabled();
		expect(
			screen.queryByTestId("external-agent-save"),
		).not.toBeInTheDocument();
		expect(
			screen.queryByTestId("external-agent-test"),
		).not.toBeInTheDocument();
	});

	it("keeps the address for admins when the deployment says so", () => {
		mocks.isAdminOnly = true;
		mocks.usePixel.mockReturnValue(saved);
		render(<EditExternalAgent workspaceId="a1" name="A" isOwner />);
		expect(screen.getByTestId("external-agent-address")).toBeDisabled();
		expect(screen.getByTestId("external-agent-token")).toBeEnabled();
	});
});
