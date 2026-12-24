import { useEffect } from "react";
import { usePixel } from "@semoss/sdk/react";
import { Field, FieldDescription, FieldLabel } from "@semoss/ui/field";
import type { AgentRunConfig } from "../../../domain/automation.types";
import { EnginePickerField } from "./engine-picker-field";
import { BoundInput } from "./pill-input";
import { AutomationProjectSelect } from "./project-select";

interface AgentRunFormProps {
	config: AgentRunConfig;
	upstreamVars: string[];
	onChange: (config: AgentRunConfig) => void;
	/** When true, all fields are locked to their current values */
	readOnly?: boolean;
}

/** Authors a RunAgent call against an agent workspace the current user can access. */
export function AgentRunForm({
	config,
	upstreamVars,
	onChange,
	readOnly = false,
}: AgentRunFormProps) {
	const { data: agent } = usePixel<{
		external_agent?: string | boolean;
	} | null>(
		config.workspaceId
			? `GetProjectMetadata(project=${JSON.stringify([config.workspaceId])}, metaKeys=["external_agent"]);`
			: "",
		{ data: null },
	);
	// an agent that runs elsewhere keeps its own model
	const isExternal = agent
		? String(agent.external_agent) === "true"
		: config.externalAgent === true;

	// the step remembers it, so that it is complete without a model
	useEffect(() => {
		if (readOnly || isExternal === (config.externalAgent === true)) return;
		onChange({
			...config,
			externalAgent: isExternal,
			...(isExternal ? { engineId: "", engineName: undefined } : {}),
		});
	}, [config, isExternal, onChange, readOnly]);

	return (
		<div className="flex flex-col gap-4">
			<Field>
				<FieldLabel>
					Agent
					<span className="text-destructive ml-1" aria-hidden>
						*
					</span>
				</FieldLabel>
				<AutomationProjectSelect
					name={config.workspaceName ?? ""}
					value={config.workspaceId}
					projectTypes={["WORKSPACE"]}
					disabled={readOnly}
					onChange={(workspaceId, workspaceName) =>
						onChange({
							...config,
							workspaceId,
							workspaceName,
							externalAgent: false,
						})
					}
				/>
				<FieldDescription>
					Only agents you can access are shown.
				</FieldDescription>
			</Field>
			{isExternal ? null : (
				<EnginePickerField
					label="Execution model"
					name={config.engineName ?? ""}
					value={config.engineId}
					engineTypes={["MODEL"]}
					excludedEngineSubtypes={["TYPESAFE"]}
					excludedCapabilities={["RERANKING"]}
					required
					disabled={readOnly}
					description="The selected model runs this agent for every automation run."
					onChange={(engine) =>
						onChange({
							...config,
							engineId: engine.engine_id,
							engineName:
								engine.engine_display_name ??
								engine.engine_name,
						})
					}
				/>
			)}
			<BoundInput
				label="Instruction"
				required
				value={config.command}
				placeholder="Create a prototype for: ${rfi}"
				onChange={(command) => onChange({ ...config, command })}
				upstreamVars={upstreamVars}
				readOnly={readOnly}
				mono
				minRows={4}
			/>
		</div>
	);
}
