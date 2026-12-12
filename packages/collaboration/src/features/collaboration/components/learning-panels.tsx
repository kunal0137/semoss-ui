import { useCallback, useEffect, useId, useState } from "react";
import { useInsight } from "@semoss/sdk/react";
import {
	Badge,
	Button,
	Card,
	Input,
	Label,
	P,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Small,
	Textarea,
	toast,
} from "@semoss/ui/next";
import {
	deleteEntity,
	deletePlaybookRule,
	type EntityType,
	type LearningProposal,
	listEntities,
	listLearningProposals,
	listPlaybook,
	type PlaybookCategory,
	type PlaybookRule,
	resolveEntity,
	resolveLearningProposal,
	resolvePlaybookRule,
	runConsolidationNow,
	saveEntity,
	savePlaybookRule,
	type WorkingEntity,
} from "../live/learning-api";

const PLAYBOOK_CATEGORIES: { value: PlaybookCategory; label: string }[] = [
	{ value: "routing", label: "Tool routing" },
	{ value: "disambiguation", label: "Disambiguation" },
	{ value: "interaction", label: "Interaction style" },
	{ value: "drafting", label: "Email drafting" },
	{ value: "guardrail", label: "Guardrail" },
];

const ENTITY_TYPES: { value: EntityType; label: string }[] = [
	{ value: "workstream", label: "Workstream" },
	{ value: "person", label: "Person" },
	{ value: "source_anchor", label: "Source anchor" },
	{ value: "acronym", label: "Acronym" },
];

export function PlaybookPanel() {
	const { actions } = useInsight();
	const fieldId = useId();
	const [rules, setRules] = useState<PlaybookRule[]>([]);
	const [maxActive, setMaxActive] = useState(20);
	const [loading, setLoading] = useState(true);
	const [category, setCategory] = useState<PlaybookCategory>("routing");
	const [text, setText] = useState("");

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const res = await listPlaybook(actions);
			setRules(res.items);
			setMaxActive(res.maxActive);
		} catch (e) {
			toast.error(
				e instanceof Error ? e.message : "Could not load playbook",
			);
		} finally {
			setLoading(false);
		}
	}, [actions]);

	useEffect(() => {
		void load();
	}, [load]);

	const activeCount = rules.filter((r) => r.state === "active").length;

	return (
		<Card className="gap-0 p-0 shadow-none">
			<form
				className="space-y-3 border-b p-4 md:px-6"
				onSubmit={async (event) => {
					event.preventDefault();
					const value = text.trim();
					if (!value) {
						return;
					}
					try {
						await savePlaybookRule(actions, {
							category,
							text: value,
						});
						setText("");
						await load();
					} catch (e) {
						toast.error(
							e instanceof Error
								? e.message
								: "Could not save rule",
						);
					}
				}}
			>
				<div className="flex items-center justify-between gap-2">
					<Label htmlFor={`${fieldId}-rule`}>New playbook rule</Label>
					<Small className="text-muted-foreground text-xs">
						{activeCount} / {maxActive} active
					</Small>
				</div>
				<Textarea
					id={`${fieldId}-rule`}
					value={text}
					maxLength={240}
					placeholder="For example: Check Teams chats before Outlook for Project Horizon updates."
					onChange={(e) => setText(e.target.value)}
				/>
				<div className="flex flex-wrap items-center gap-2">
					<Select
						value={category}
						onValueChange={(v) =>
							setCategory(v as PlaybookCategory)
						}
					>
						<SelectTrigger className="h-9 w-auto">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{PLAYBOOK_CATEGORIES.map((c) => (
								<SelectItem key={c.value} value={c.value}>
									{c.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button type="submit" variant="outline" size="sm">
						Add rule
					</Button>
				</div>
			</form>
			<div className="divide-y px-4 md:px-6">
				{loading && (
					<P className="text-muted-foreground py-6 text-sm">
						Loading playbook...
					</P>
				)}
				{!loading && rules.length === 0 && (
					<P className="text-muted-foreground py-6 text-sm">
						No playbook rules yet. Add one above or steer your
						Digital Twin in chat.
					</P>
				)}
				{!loading &&
					rules.map((rule) => (
						<div
							key={rule.id}
							className="flex flex-wrap items-start justify-between gap-3 py-3"
						>
							<div className="min-w-0 flex-1 space-y-1">
								<div className="flex flex-wrap items-center gap-2">
									<Badge variant="outline">
										{rule.category}
									</Badge>
									<Badge
										variant={
											rule.confirmed
												? "secondary"
												: "outline"
										}
									>
										{rule.state === "candidate"
											? `Candidate (${rule.distinctRooms} chats)`
											: rule.confirmed
												? "Confirmed"
												: "Learned"}
									</Badge>
									{rule.useCount > 0 && (
										<Small className="text-muted-foreground text-xs">
											Used {rule.useCount}x
										</Small>
									)}
								</div>
								<P className="text-sm">{rule.text}</P>
							</div>
							<div className="flex items-center gap-1.5">
								{(!rule.confirmed ||
									rule.state === "candidate") && (
									<Button
										size="sm"
										variant="outline"
										onClick={async () => {
											await resolvePlaybookRule(
												actions,
												rule.id,
												rule.state === "candidate"
													? "promote"
													: "confirm",
											);
											await load();
										}}
									>
										Confirm
									</Button>
								)}
								<Button
									size="sm"
									variant="ghost"
									onClick={async () => {
										await deletePlaybookRule(
											actions,
											rule.id,
										);
										await load();
									}}
								>
									Delete
								</Button>
							</div>
						</div>
					))}
			</div>
		</Card>
	);
}

export function EntitiesPanel() {
	const { actions } = useInsight();
	const fieldId = useId();
	const [items, setItems] = useState<WorkingEntity[]>([]);
	const [maxActive, setMaxActive] = useState(40);
	const [loading, setLoading] = useState(true);
	const [type, setType] = useState<EntityType>("workstream");
	const [name, setName] = useState("");
	const [summary, setSummary] = useState("");
	const [aliasesText, setAliasesText] = useState("");

	const load = useCallback(async () => {
		setLoading(true);
		try {
			const res = await listEntities(actions);
			setItems(res.items);
			setMaxActive(res.maxActive);
		} catch (e) {
			toast.error(
				e instanceof Error ? e.message : "Could not load entities",
			);
		} finally {
			setLoading(false);
		}
	}, [actions]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<Card className="gap-0 p-0 shadow-none">
			<form
				className="space-y-3 border-b p-4 md:px-6"
				onSubmit={async (event) => {
					event.preventDefault();
					if (!name.trim()) {
						return;
					}
					const aliases = aliasesText
						.split(",")
						.map((s) => s.trim())
						.filter(Boolean);
					try {
						await saveEntity(actions, {
							type,
							name: name.trim(),
							summary: summary.trim() || undefined,
							aliases,
						});
						setName("");
						setSummary("");
						setAliasesText("");
						await load();
					} catch (e) {
						toast.error(
							e instanceof Error
								? e.message
								: "Could not save entity",
						);
					}
				}}
			>
				<div className="flex items-center justify-between gap-2">
					<Label htmlFor={`${fieldId}-name`}>
						Add working entity
					</Label>
					<Small className="text-muted-foreground text-xs">
						{items.length} / {maxActive} active
					</Small>
				</div>
				<div className="grid gap-2 sm:grid-cols-2">
					<Input
						id={`${fieldId}-name`}
						placeholder="Canonical name (e.g., Project Horizon)"
						value={name}
						onChange={(e) => setName(e.target.value)}
					/>
					<Input
						placeholder="Aliases, comma-separated (e.g., Horizon, HZ)"
						value={aliasesText}
						onChange={(e) => setAliasesText(e.target.value)}
					/>
				</div>
				<Input
					placeholder="Short summary (where files live, role, or meaning)"
					maxLength={200}
					value={summary}
					onChange={(e) => setSummary(e.target.value)}
				/>
				<div className="flex flex-wrap items-center gap-2">
					<Select
						value={type}
						onValueChange={(v) => setType(v as EntityType)}
					>
						<SelectTrigger className="h-9 w-auto">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{ENTITY_TYPES.map((t) => (
								<SelectItem key={t.value} value={t.value}>
									{t.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button type="submit" variant="outline" size="sm">
						Add entity
					</Button>
				</div>
			</form>
			<div className="divide-y px-4 md:px-6">
				{loading && (
					<P className="text-muted-foreground py-6 text-sm">
						Loading working entity map...
					</P>
				)}
				{!loading && items.length === 0 && (
					<P className="text-muted-foreground py-6 text-sm">
						No tracked entities yet. Recurring people, workstreams,
						and source folders appear here automatically as you
						work.
					</P>
				)}
				{!loading &&
					items.map((entity) => (
						<div
							key={entity.id}
							className="flex flex-wrap items-start justify-between gap-3 py-3"
						>
							<div className="min-w-0 flex-1 space-y-1">
								<div className="flex flex-wrap items-center gap-2">
									<Badge variant="outline">
										{entity.type}
									</Badge>
									<span className="text-sm font-medium">
										{entity.name}
									</span>
									{entity.confirmed && (
										<Badge variant="secondary">
											Confirmed
										</Badge>
									)}
									<Small className="text-muted-foreground text-xs">
										Hits {entity.hitCount} · Score{" "}
										{entity.interactionScore}
									</Small>
								</div>
								{entity.aliases.length > 0 && (
									<Small className="text-muted-foreground block text-xs">
										Aliases: {entity.aliases.join(", ")}
									</Small>
								)}
								{entity.summary && (
									<P className="text-muted-foreground text-sm">
										{entity.summary}
									</P>
								)}
							</div>
							<div className="flex items-center gap-1.5">
								{!entity.confirmed && (
									<Button
										size="sm"
										variant="outline"
										onClick={async () => {
											await resolveEntity(
												actions,
												entity.id,
												"confirm",
											);
											await load();
										}}
									>
										Confirm
									</Button>
								)}
								<Button
									size="sm"
									variant="ghost"
									onClick={async () => {
										await deleteEntity(actions, entity.id);
										await load();
									}}
								>
									Remove
								</Button>
							</div>
						</div>
					))}
			</div>
		</Card>
	);
}

export function ProposalsPanel() {
	const { actions } = useInsight();
	const [proposals, setProposals] = useState<LearningProposal[]>([]);
	const [loading, setLoading] = useState(true);
	const [running, setRunning] = useState(false);

	const load = useCallback(async () => {
		setLoading(true);
		try {
			setProposals(await listLearningProposals(actions));
		} catch (e) {
			toast.error(
				e instanceof Error ? e.message : "Could not load proposals",
			);
		} finally {
			setLoading(false);
		}
	}, [actions]);

	useEffect(() => {
		void load();
	}, [load]);

	return (
		<Card className="gap-0 p-0 shadow-none">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b p-4 md:px-6">
				<div>
					<P className="text-sm font-medium">
						Self-learning proposals
					</P>
					<Small className="text-muted-foreground text-xs">
						Generated by periodic consolidation across chats,
						drafts, and working entities.
					</Small>
				</div>
				<Button
					size="sm"
					variant="outline"
					disabled={running}
					onClick={async () => {
						setRunning(true);
						try {
							await runConsolidationNow(actions);
							toast.success("Consolidation complete");
							await load();
						} catch (e) {
							toast.error(
								e instanceof Error
									? e.message
									: "Consolidation failed",
							);
						} finally {
							setRunning(false);
						}
					}}
				>
					{running ? "Running..." : "Run consolidation now"}
				</Button>
			</div>
			<div className="divide-y px-4 md:px-6">
				{loading && (
					<P className="text-muted-foreground py-6 text-sm">
						Loading proposals...
					</P>
				)}
				{!loading && proposals.length === 0 && (
					<P className="text-muted-foreground py-6 text-sm">
						No open proposals right now.
					</P>
				)}
				{!loading &&
					proposals.map((prop) => (
						<div
							key={prop.id}
							className="flex flex-wrap items-start justify-between gap-3 py-3"
						>
							<div className="min-w-0 flex-1 space-y-1">
								<div className="flex flex-wrap items-center gap-2">
									<Badge variant="outline">{prop.kind}</Badge>
									<span className="text-sm font-medium">
										{prop.title}
									</span>
								</div>
								<P className="text-muted-foreground text-sm">
									{prop.rationale}
								</P>
							</div>
							<div className="flex items-center gap-1.5">
								<Button
									size="sm"
									variant="outline"
									onClick={async () => {
										await resolveLearningProposal(
											actions,
											prop.id,
											"accept",
										);
										toast.success("Proposal applied");
										await load();
									}}
								>
									Approve
								</Button>
								<Button
									size="sm"
									variant="ghost"
									onClick={async () => {
										await resolveLearningProposal(
											actions,
											prop.id,
											"dismiss",
										);
										await load();
									}}
								>
									Dismiss
								</Button>
							</div>
						</div>
					))}
			</div>
		</Card>
	);
}
