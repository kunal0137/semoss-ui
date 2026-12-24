import { CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "@semoss/i18n";
import { useSessionInsight } from "@semoss/sdk/react";
import {
	ImportField,
	ImportGrid,
	ImportGridItem,
	ImportSection,
} from "@semoss/shared";
import { Alert, AlertDescription, AlertTitle } from "@semoss/ui/alert";
import { Button } from "@semoss/ui/button";
import { Input } from "@semoss/ui/input";
import { PasswordInput } from "@semoss/ui/password-input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@semoss/ui/select";
import { Spinner } from "@semoss/ui/spinner";
import { getErrorMessage } from "@semoss/utility/error";
import {
	buildTestExternalAgentPixel,
	EXTERNAL_AGENT_PROTOCOL_LABELS,
	type ExternalAgentAuthType,
	type ExternalAgentCard,
	type ExternalAgentConnection,
	type ExternalAgentProtocol,
	isConnectionComplete,
} from "./external-agent-connection";

/** Props for {@link ExternalAgentConnectionFields}. */
interface ExternalAgentConnectionFieldsProps {
	/** The connection. */
	value: ExternalAgentConnection;
	/** Called with the connection each time a field changes. */
	onChange: (value: ExternalAgentConnection) => void;
	/** Called with the agent's card when a test finds it. */
	onTested?: (card: ExternalAgentCard) => void;
	/** The saved agent the connection is of, when there is one. */
	workspaceId?: string;
	/** Whether a token is saved for this address and sign in. */
	hasSavedToken?: boolean;
	/** Whether the address can be changed. */
	canSetAddress?: boolean;
	/** Why the fields cannot be changed; they are locked when given. */
	lockedReason?: string;
	/** Locks the fields while the form saves. */
	disabled?: boolean;
}

/**
 * Where an external agent is and how it is signed in to, with a button that
 * tries the connection and shows what the agent says about itself.
 */
export const ExternalAgentConnectionFields = ({
	value,
	onChange,
	onTested,
	workspaceId,
	hasSavedToken = false,
	canSetAddress = true,
	lockedReason,
	disabled = false,
}: ExternalAgentConnectionFieldsProps) => {
	const { t } = useTranslation("agent");
	const { run: runPixel } = useSessionInsight();
	const id = useId();
	const [isTesting, setIsTesting] = useState(false);
	const [result, setResult] = useState<
		{ card: ExternalAgentCard } | { error: string } | null
	>(null);

	const isLocked = disabled || Boolean(lockedReason);
	const signIns: { value: ExternalAgentAuthType; label: string }[] = [
		{ value: "none", label: t("external.connection.none") },
		{ value: "bearer", label: t("external.connection.bearer") },
		{ value: "api_key", label: t("external.connection.apiKey") },
		{ value: "oauth", label: t("external.connection.oauth") },
	];
	const protocols: { value: ExternalAgentProtocol; label: string }[] = [
		{ value: "card", label: t("external.connection.fromCard") },
		...Object.entries(EXTERNAL_AGENT_PROTOCOL_LABELS).map(
			([protocol, label]) => ({
				value: protocol as ExternalAgentProtocol,
				label,
			}),
		),
	];
	const tokenLabel = {
		none: "",
		bearer: t("external.connection.token"),
		api_key: t("external.connection.key"),
		oauth: t("external.connection.clientSecret"),
	}[value.authType];

	const handleChange = (next: Partial<ExternalAgentConnection>): void => {
		// what the last test found is not about the new connection
		setResult(null);
		onChange({ ...value, ...next });
	};

	const handleTest = async (): Promise<void> => {
		setIsTesting(true);
		setResult(null);
		try {
			const { errors, pixelReturn } = await runPixel<[ExternalAgentCard]>(
				buildTestExternalAgentPixel(value, workspaceId),
			);
			if (errors.length > 0) throw new Error(errors.join(" "));
			const card = pixelReturn[0].output;
			setResult({ card });
			onTested?.(card);
		} catch (error) {
			setResult({ error: getErrorMessage(error) });
		} finally {
			setIsTesting(false);
		}
	};

	const card = result && "card" in result ? result.card : null;
	const facts = card
		? [
				card.version &&
					t("external.connection.version", { version: card.version }),
				card.provider &&
					t("external.connection.by", { provider: card.provider }),
				card.skills?.length &&
					t("external.connection.skills", {
						skills: card.skills.join(", "),
					}),
				card.protocol && EXTERNAL_AGENT_PROTOCOL_LABELS[card.protocol],
			].filter(Boolean)
		: [];

	return (
		<ImportSection
			title={t("external.connection.title")}
			description={lockedReason ?? t("external.connection.description")}
		>
			<ImportGrid>
				<ImportGridItem wide>
					<ImportField
						htmlFor={`${id}-address`}
						label={t("external.connection.address")}
						required
						description={
							!canSetAddress
								? t("external.connection.adminOnly")
								: value.protocol === "card"
									? t("external.connection.addressHint")
									: t("external.connection.directHint")
						}
					>
						<Input
							id={`${id}-address`}
							type="url"
							value={value.address}
							placeholder="https://agent.example.com"
							autoComplete="off"
							disabled={isLocked || !canSetAddress}
							onChange={(event) =>
								handleChange({ address: event.target.value })
							}
							data-testid="external-agent-address"
						/>
					</ImportField>
				</ImportGridItem>
				<ImportGridItem>
					<ImportField
						htmlFor={`${id}-protocol`}
						label={t("external.connection.protocol")}
					>
						<Select
							items={protocols}
							value={value.protocol}
							disabled={isLocked}
							onValueChange={(protocol) =>
								handleChange({
									protocol: protocol as ExternalAgentProtocol,
								})
							}
						>
							<SelectTrigger
								id={`${id}-protocol`}
								className="w-full"
								data-testid="external-agent-protocol"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{protocols.map((protocol) => (
									<SelectItem
										key={protocol.value}
										value={protocol.value}
									>
										{protocol.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</ImportField>
				</ImportGridItem>
				<ImportGridItem>
					<ImportField
						htmlFor={`${id}-sign-in`}
						label={t("external.connection.signIn")}
					>
						<Select
							items={signIns}
							value={value.authType}
							disabled={isLocked}
							onValueChange={(authType) =>
								handleChange({
									authType: authType as ExternalAgentAuthType,
									authToken: "",
								})
							}
						>
							<SelectTrigger
								id={`${id}-sign-in`}
								className="w-full"
								data-testid="external-agent-sign-in"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{signIns.map((signIn) => (
									<SelectItem
										key={signIn.value}
										value={signIn.value}
									>
										{signIn.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</ImportField>
				</ImportGridItem>
				{value.authType === "api_key" ? (
					<ImportGridItem>
						<ImportField
							htmlFor={`${id}-header`}
							label={t("external.connection.header")}
							required
						>
							<Input
								id={`${id}-header`}
								value={value.authHeader}
								autoComplete="off"
								disabled={isLocked}
								onChange={(event) =>
									handleChange({
										authHeader: event.target.value,
									})
								}
								data-testid="external-agent-header"
							/>
						</ImportField>
					</ImportGridItem>
				) : null}
				{value.authType === "oauth" ? (
					<>
						<ImportGridItem wide>
							<ImportField
								htmlFor={`${id}-token-address`}
								label={t("external.connection.tokenAddress")}
								required
							>
								<Input
									id={`${id}-token-address`}
									type="url"
									value={value.tokenAddress}
									placeholder="https://login.example.com/oauth2/token"
									autoComplete="off"
									disabled={isLocked}
									onChange={(event) =>
										handleChange({
											tokenAddress: event.target.value,
										})
									}
									data-testid="external-agent-token-address"
								/>
							</ImportField>
						</ImportGridItem>
						<ImportGridItem>
							<ImportField
								htmlFor={`${id}-client-id`}
								label={t("external.connection.clientId")}
								required
							>
								<Input
									id={`${id}-client-id`}
									value={value.clientId}
									autoComplete="off"
									disabled={isLocked}
									onChange={(event) =>
										handleChange({
											clientId: event.target.value,
										})
									}
									data-testid="external-agent-client-id"
								/>
							</ImportField>
						</ImportGridItem>
					</>
				) : null}
				{value.authType !== "none" ? (
					<ImportGridItem wide={value.authType === "bearer"}>
						<ImportField
							htmlFor={`${id}-token`}
							label={tokenLabel}
							required={!hasSavedToken}
							description={
								hasSavedToken
									? t("external.connection.keep")
									: undefined
							}
						>
							<PasswordInput
								id={`${id}-token`}
								value={value.authToken}
								autoComplete="new-password"
								showLabel={t("external.connection.show")}
								hideLabel={t("external.connection.hide")}
								disabled={isLocked}
								onChange={(event) =>
									handleChange({
										authToken: event.target.value,
									})
								}
								data-testid="external-agent-token"
							/>
						</ImportField>
					</ImportGridItem>
				) : null}
				{value.authType === "oauth" ? (
					<ImportGridItem wide>
						<ImportField
							htmlFor={`${id}-scope`}
							label={t("external.connection.scope")}
							description={t("external.connection.scopeHint")}
						>
							<Input
								id={`${id}-scope`}
								value={value.scope}
								autoComplete="off"
								disabled={isLocked}
								onChange={(event) =>
									handleChange({ scope: event.target.value })
								}
								data-testid="external-agent-scope"
							/>
						</ImportField>
					</ImportGridItem>
				) : null}
			</ImportGrid>
			{lockedReason ? null : (
				<div className="flex flex-col items-start gap-3">
					<Button
						type="button"
						variant="outline"
						disabled={
							isLocked ||
							isTesting ||
							!isConnectionComplete(value, hasSavedToken)
						}
						onClick={handleTest}
						data-testid="external-agent-test"
					>
						{isTesting ? <Spinner /> : null}
						{t(
							isTesting
								? "external.connection.testing"
								: "external.connection.test",
						)}
					</Button>
					{card ? (
						<Alert
							variant="success"
							data-testid="external-agent-found"
						>
							<CircleCheckIcon aria-hidden="true" />
							<AlertTitle>
								{card.name
									? t("external.connection.found", {
											name: card.name,
										})
									: t("external.connection.connected")}
							</AlertTitle>
							{facts.length > 0 ? (
								<AlertDescription>
									{facts.map((fact) => (
										<div key={fact as string}>{fact}</div>
									))}
								</AlertDescription>
							) : null}
						</Alert>
					) : null}
					{result && "error" in result ? (
						<Alert
							variant="destructive"
							data-testid="external-agent-test-error"
						>
							<CircleAlertIcon aria-hidden="true" />
							<AlertTitle>
								{t("external.connection.failed")}
							</AlertTitle>
							<AlertDescription>{result.error}</AlertDescription>
						</Alert>
					) : null}
				</div>
			)}
		</ImportSection>
	);
};
