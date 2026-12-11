import type { InsightActions } from "@/lib/pixel";
import { pixel } from "@/lib/pixel";
import { runBatch } from "./live-state";

type Row = Record<string, unknown>;

export type PlaybookCategory =
	| "routing"
	| "disambiguation"
	| "interaction"
	| "drafting"
	| "guardrail";

export interface PlaybookRule {
	id: string;
	category: PlaybookCategory;
	text: string;
	scopeEntityId: string | null;
	state: "candidate" | "active" | "superseded" | "dismissed";
	origin: string;
	confirmed: boolean;
	evidenceCount: number;
	distinctRooms: number;
	useCount: number;
	updatedAt: string | null;
}

export type EntityType = "person" | "workstream" | "source_anchor" | "acronym";

export interface WorkingEntity {
	id: string;
	type: EntityType;
	name: string;
	aliases: string[];
	summary: string | null;
	anchors: Record<string, unknown>;
	state: "active" | "dismissed";
	confirmed: boolean;
	hitCount: number;
	interactionScore: number;
	lastSeenAt: string | null;
}

export interface LearningProposal {
	id: string;
	kind: string;
	title: string;
	rationale: string;
	payload: Record<string, unknown>;
	status: "open" | "accepted" | "dismissed";
	createdAt: string | null;
}

export async function listPlaybook(
	actions: InsightActions,
): Promise<{ items: PlaybookRule[]; maxActive: number }> {
	const [out] = (await runBatch(actions, [
		pixel("WorkListPlaybook", {}),
	])) as Row[];
	return {
		items: Array.isArray(out?.items) ? (out.items as PlaybookRule[]) : [],
		maxActive: typeof out?.maxActive === "number" ? out.maxActive : 20,
	};
}

export async function savePlaybookRule(
	actions: InsightActions,
	rule: { id?: string; category: PlaybookCategory; text: string },
): Promise<PlaybookRule> {
	const [out] = (await runBatch(actions, [
		pixel("WorkSavePlaybook", rule),
	])) as Row[];
	return out as unknown as PlaybookRule;
}

export async function resolvePlaybookRule(
	actions: InsightActions,
	ruleId: string,
	action: "confirm" | "promote" | "dismiss" | "restore",
): Promise<PlaybookRule> {
	const [out] = (await runBatch(actions, [
		pixel("WorkResolvePlaybook", { ruleId, action }),
	])) as Row[];
	return out as unknown as PlaybookRule;
}

export async function deletePlaybookRule(
	actions: InsightActions,
	ruleId: string,
): Promise<void> {
	await runBatch(actions, [pixel("WorkDeletePlaybook", { ruleId })]);
}

export async function listEntities(
	actions: InsightActions,
): Promise<{ items: WorkingEntity[]; maxActive: number }> {
	const [out] = (await runBatch(actions, [
		pixel("WorkListEntities", {}),
	])) as Row[];
	return {
		items: Array.isArray(out?.items) ? (out.items as WorkingEntity[]) : [],
		maxActive: typeof out?.maxActive === "number" ? out.maxActive : 40,
	};
}

export async function saveEntity(
	actions: InsightActions,
	entity: {
		id?: string;
		type: EntityType;
		name: string;
		summary?: string;
		aliases?: string[];
	},
): Promise<WorkingEntity> {
	const [out] = (await runBatch(actions, [
		pixel("WorkSaveEntity", entity),
	])) as Row[];
	return out as unknown as WorkingEntity;
}

export async function resolveEntity(
	actions: InsightActions,
	entityId: string,
	action: "confirm" | "dismiss" | "restore",
): Promise<WorkingEntity> {
	const [out] = (await runBatch(actions, [
		pixel("WorkResolveEntity", { entityId, action }),
	])) as Row[];
	return out as unknown as WorkingEntity;
}

export async function deleteEntity(
	actions: InsightActions,
	entityId: string,
): Promise<void> {
	await runBatch(actions, [pixel("WorkDeleteEntity", { entityId })]);
}

export async function listLearningProposals(
	actions: InsightActions,
): Promise<LearningProposal[]> {
	const [out] = (await runBatch(actions, [
		pixel("WorkListLearningProposals", {}),
	])) as Row[];
	return Array.isArray(out?.items) ? (out.items as LearningProposal[]) : [];
}

export async function resolveLearningProposal(
	actions: InsightActions,
	proposalId: string,
	action: "accept" | "dismiss",
): Promise<void> {
	await runBatch(actions, [
		pixel("WorkResolveLearningProposal", { proposalId, action }),
	]);
}

export async function runConsolidationNow(
	actions: InsightActions,
): Promise<Record<string, unknown>> {
	const [out] = (await runBatch(actions, [
		pixel("WorkRunConsolidation", {}),
	])) as Row[];
	return out ?? {};
}
