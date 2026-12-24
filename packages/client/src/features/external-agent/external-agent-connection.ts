/** How an external agent is signed in to. */
export type ExternalAgentAuthType = "none" | "bearer" | "api_key" | "oauth";

/** What an external agent speaks: `card` when its card says it. */
export type ExternalAgentProtocol =
	| "card"
	| "jsonrpc_1.0"
	| "http_json_1.0"
	| "jsonrpc_0.3"
	| "http_json_0.3";

/** The names of what an agent without a card can speak, best first. */
export const EXTERNAL_AGENT_PROTOCOL_LABELS: Record<
	Exclude<ExternalAgentProtocol, "card">,
	string
> = {
	"jsonrpc_1.0": "A2A 1.0, JSON-RPC",
	"http_json_1.0": "A2A 1.0, HTTP+JSON",
	"jsonrpc_0.3": "A2A 0.3, JSON-RPC",
	"http_json_0.3": "A2A 0.3, HTTP+JSON",
};

/** An external agent's connection as its form holds it. */
export interface ExternalAgentConnection {
	/** The agent's address, or its agent card's. */
	address: string;
	/** What it speaks at the address. */
	protocol: ExternalAgentProtocol;
	/** How it is signed in to. */
	authType: ExternalAgentAuthType;
	/** The header an API key goes in. */
	authHeader: string;
	/** The token, key or client secret. Empty keeps the saved one. */
	authToken: string;
	/** Where an OAuth client gets its tokens. */
	tokenAddress: string;
	/** The OAuth client's id. */
	clientId: string;
	/** The scope it asks for. */
	scope: string;
	/** The id of the guardrail that checks messages and replies, or empty. */
	guardrailId: string;
	/** Its name. */
	guardrailName: string;
}

/** What an external agent says about itself; without a card it has no name. */
export interface ExternalAgentCard {
	/** The agent's name. */
	name: string;
	/** What it does. */
	description?: string;
	/** The agent's version. */
	version?: string;
	/** Who runs it. */
	provider?: string;
	/** The names of what it can do. */
	skills?: string[];
	/** What it is called with. */
	protocol?: Exclude<ExternalAgentProtocol, "card">;
}

/** An external agent's saved connection. The token is never sent back. */
export interface SavedExternalAgent {
	/** The agent's id. */
	workspace_id: string;
	/** Its address. */
	address: string;
	/** What it speaks there. */
	protocol?: ExternalAgentProtocol;
	/** How it is signed in to. */
	auth_type: ExternalAgentAuthType;
	/** The header an API key goes in. */
	auth_header?: string;
	/** A mask when a token is saved. */
	auth_token?: string;
	/** Where its OAuth client gets tokens. */
	token_address?: string;
	/** The OAuth client's id. */
	client_id?: string;
	/** The scope it asks for. */
	scope?: string;
	/** The id of its guardrail, or empty. */
	guardrail?: string;
	/** The guardrail's name. */
	guardrail_name?: string;
}

/** The connection a new external agent starts from. */
export const EMPTY_EXTERNAL_AGENT_CONNECTION: ExternalAgentConnection = {
	address: "",
	protocol: "card",
	authType: "none",
	authHeader: "X-API-Key",
	authToken: "",
	tokenAddress: "",
	clientId: "",
	scope: "",
	guardrailId: "",
	guardrailName: "",
};

/** The connection as pixel arguments, with only what its sign in uses. */
const connectionArguments = (connection: ExternalAgentConnection): string => {
	const { authType } = connection;
	const values: Record<string, string> = {
		address: connection.address,
		protocol: connection.protocol,
		authType,
	};
	if (authType === "api_key") values.authHeader = connection.authHeader;
	if (authType !== "none") values.authToken = connection.authToken;
	if (authType === "oauth") {
		values.tokenAddress = connection.tokenAddress;
		values.clientId = connection.clientId;
		values.scope = connection.scope;
	}
	return Object.entries(values)
		.map(([key, value]) => `${key}=${JSON.stringify([value.trim()])}`)
		.join(", ");
};

/** The guardrail as a pixel argument; `none` takes a saved one off. */
const guardrailArgument = ({ guardrailId }: ExternalAgentConnection): string =>
	`guardrail=${JSON.stringify([guardrailId || "none"])}`;

/**
 * A saved connection as its form holds it, without the token.
 *
 * @param saved - The saved connection.
 * @returns The connection to edit.
 */
export const toConnection = (
	saved: SavedExternalAgent,
): ExternalAgentConnection => ({
	address: saved.address,
	protocol: saved.protocol ?? "card",
	authType: saved.auth_type,
	authHeader: saved.auth_header || EMPTY_EXTERNAL_AGENT_CONNECTION.authHeader,
	authToken: "",
	tokenAddress: saved.token_address ?? "",
	clientId: saved.client_id ?? "",
	scope: saved.scope ?? "",
	guardrailId: saved.guardrail ?? "",
	guardrailName: saved.guardrail_name ?? "",
});

/**
 * Whether the saved token still goes with a connection. It is only for the
 * address and sign in it was entered for, and an OAuth client's secret only
 * for its token address and client.
 *
 * @param saved - The saved connection.
 * @param connection - The connection as edited.
 * @returns True when no token needs entering.
 */
export const keepsSavedToken = (
	saved: SavedExternalAgent,
	connection: ExternalAgentConnection,
): boolean => {
	const { address, authType, authHeader, tokenAddress, clientId } =
		connection;
	return (
		Boolean(saved.auth_token) &&
		address.trim() === saved.address &&
		authType === saved.auth_type &&
		(authType !== "api_key" || authHeader.trim() === saved.auth_header) &&
		(authType !== "oauth" ||
			(tokenAddress.trim() === saved.token_address &&
				clientId.trim() === saved.client_id))
	);
};

/**
 * The pixel that reads an external agent's card.
 *
 * @param connection - The connection to try.
 * @param workspaceId - A saved agent, whose token is used when none is given.
 * @returns The pixel.
 */
export const buildTestExternalAgentPixel = (
	connection: ExternalAgentConnection,
	workspaceId?: string,
): string =>
	`TestExternalAgent(${connectionArguments(connection)}${workspaceId ? `, workspaceId=${JSON.stringify([workspaceId])}` : ""});`;

/**
 * The pixel that adds an external agent.
 *
 * @param name - Its name.
 * @param description - Its description.
 * @param connection - Its connection.
 * @returns The pixel.
 */
export const buildAddExternalAgentPixel = (
	name: string,
	description: string,
	connection: ExternalAgentConnection,
): string =>
	`AddExternalAgent(name=${JSON.stringify([name.trim()])}, description=${JSON.stringify([description.trim()])}, ${connectionArguments(connection)}, ${guardrailArgument(connection)});`;

/**
 * The pixel that changes an external agent's connection.
 *
 * @param workspaceId - The agent.
 * @param connection - Its new connection.
 * @returns The pixel.
 */
export const buildSetExternalAgentPixel = (
	workspaceId: string,
	connection: ExternalAgentConnection,
): string =>
	`SetExternalAgent(workspaceId=${JSON.stringify([workspaceId])}, ${connectionArguments(connection)}, ${guardrailArgument(connection)});`;

/**
 * Whether a connection has what it needs to be tried.
 *
 * @param connection - The connection.
 * @param hasSavedToken - Whether a token is saved, so none needs entering.
 * @returns True when nothing is missing.
 */
export const isConnectionComplete = (
	connection: ExternalAgentConnection,
	hasSavedToken = false,
): boolean =>
	Boolean(
		connection.address.trim() &&
			(connection.authType === "none" ||
				connection.authToken.trim() ||
				hasSavedToken) &&
			(connection.authType !== "api_key" ||
				connection.authHeader.trim()) &&
			(connection.authType !== "oauth" ||
				(connection.tokenAddress.trim() && connection.clientId.trim())),
	);
