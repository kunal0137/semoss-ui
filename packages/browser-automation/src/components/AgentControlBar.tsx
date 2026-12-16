import { Bot, Hand, Send, UserCheck } from "lucide-react";
import { Badge, Button, Input, Spinner } from "@semoss/ui/next";
import type {
	BrowserAgentStepEvent,
	BrowserControlState,
} from "../types/browserEvents";

interface AgentControlBarProps {
	controlState: BrowserControlState | null;
	latestStep: BrowserAgentStepEvent | null;
	takeoverReason: string;
	isTakeoverMode: boolean;
	isHandingBack: boolean;
	handbackNote: string;
	onHandbackNoteChange: (value: string) => void;
	onTakeOver: () => void;
	onGiveBack: () => void;
}

/**
 * Live agent/human control strip shown inside the browser sidebar during
 * browser-agent runs and human takeovers, letting the operator watch sub-second
 * Jev actions, take over control immediately, or give control back to Playground.
 */
export function AgentControlBar({
	controlState,
	latestStep,
	takeoverReason,
	isTakeoverMode,
	isHandingBack,
	handbackNote,
	onHandbackNoteChange,
	onTakeOver,
	onGiveBack,
}: AgentControlBarProps) {
	const owner = controlState?.owner ?? (isTakeoverMode ? "HUMAN" : "IDLE");
	const isAgentRunning = owner === "AGENT";
	const isHumanControl = owner === "HUMAN" || isTakeoverMode;
	const reason = controlState?.reason || takeoverReason;
	const stepText =
		latestStep?.summary ||
		controlState?.lastStepSummary ||
		(latestStep?.operation
			? `${latestStep.operation}${latestStep.label ? ` · ${latestStep.label}` : ""}${latestStep.decisionMs ? ` (${latestStep.decisionMs}ms)` : ""}`
			: "");

	return (
		<div className="border-border bg-card text-foreground flex flex-wrap items-center gap-2 border-b px-2.5 py-1.5 text-xs">
			{isAgentRunning ? (
				<>
					<Badge variant="secondary" className="gap-1.5">
						<Spinner className="size-3" />
						<Bot className="size-3.5" />
						Agent driving
					</Badge>
					{stepText && (
						<span className="text-muted-foreground max-w-[360px] truncate">
							{stepText}
						</span>
					)}
					<div className="ml-auto flex items-center gap-1.5">
						<Button
							size="sm"
							variant="outline"
							onClick={onTakeOver}
						>
							<Hand className="mr-1 size-3.5" />
							Take Over
						</Button>
					</div>
				</>
			) : isHumanControl ? (
				<>
					<Badge variant="default" className="gap-1">
						<UserCheck className="size-3.5" />
						Your turn
					</Badge>
					<span className="text-muted-foreground min-w-0 flex-1 truncate">
						{reason ||
							"Complete the needed step in the browser, then give control back to Playground."}
					</span>
					<div className="ml-auto flex flex-wrap items-center gap-1.5">
						<Input
							className="h-7 w-48 text-xs"
							value={handbackNote}
							onChange={(event) =>
								onHandbackNoteChange(event.target.value)
							}
							onKeyDown={(event) => {
								if (event.key === "Enter" && !isHandingBack) {
									onGiveBack();
								}
							}}
							placeholder="Optional note for Playground..."
						/>
						<Button
							size="sm"
							disabled={isHandingBack}
							onClick={onGiveBack}
						>
							{isHandingBack ? (
								<Spinner className="mr-1 size-3.5" />
							) : (
								<Send className="mr-1 size-3.5" />
							)}
							Give Back to Playground
						</Button>
					</div>
				</>
			) : (
				<>
					<Badge variant="outline" className="gap-1">
						<Bot className="size-3.5" />
						Live browser session
					</Badge>
					{stepText && (
						<span className="text-muted-foreground max-w-[360px] truncate">
							{stepText}
						</span>
					)}
					<div className="ml-auto flex items-center gap-1.5">
						<Button
							size="sm"
							variant="outline"
							onClick={onTakeOver}
						>
							<Hand className="mr-1 size-3.5" />
							Take Over
						</Button>
					</div>
				</>
			)}
		</div>
	);
}
