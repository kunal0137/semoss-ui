import { useId } from "react";
import { useTranslation } from "@semoss/i18n";
import {
	EngineSelect,
	ImportField,
	ImportGrid,
	ImportGridItem,
	ImportSection,
} from "@semoss/shared";
import type { ExternalAgentConnection } from "./external-agent-connection";

/** Props for {@link ExternalAgentGuardrailField}. */
interface ExternalAgentGuardrailFieldProps {
	/** The connection the guardrail is saved with. */
	value: ExternalAgentConnection;
	/** Called with the connection when another guardrail is picked. */
	onChange: (value: ExternalAgentConnection) => void;
	/** Whether the guardrail cannot be changed. */
	disabled?: boolean;
}

/** Picks the guardrail that checks an external agent's messages and replies. */
export const ExternalAgentGuardrailField = ({
	value,
	onChange,
	disabled = false,
}: ExternalAgentGuardrailFieldProps) => {
	const { t } = useTranslation("agent");
	const id = useId();

	return (
		<ImportSection
			title={t("external.guardrail.title")}
			description={t("external.guardrail.description")}
		>
			<ImportGrid>
				<ImportGridItem wide>
					<ImportField
						htmlFor={id}
						label={t("external.guardrail.checkWith")}
					>
						<EngineSelect
							id={id}
							name={value.guardrailName || value.guardrailId}
							value={value.guardrailId}
							engineTypes={["GUARDRAIL"]}
							disabled={disabled}
							noneOption={{
								label: t("external.guardrail.none"),
								onSelect: () =>
									onChange({
										...value,
										guardrailId: "",
										guardrailName: "",
									}),
							}}
							onChange={(engine) =>
								onChange({
									...value,
									guardrailId: engine.engine_id,
									guardrailName:
										engine.engine_display_name ||
										engine.engine_name,
								})
							}
						/>
					</ImportField>
				</ImportGridItem>
			</ImportGrid>
		</ImportSection>
	);
};
