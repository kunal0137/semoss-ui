import { type ReactElement, useState } from "react";
import { useTranslation } from "@semoss/i18n";
import { Alert, AlertDescription, AlertTitle } from "@semoss/ui/alert";
import { Button } from "@semoss/ui/button";
import { Skeleton } from "@semoss/ui/skeleton";
import {
	Table,
	TableBody,
	TableHead,
	TableHeader,
	TableRow,
} from "@semoss/ui/table";
import { P } from "@semoss/ui/typography";
import { APP_LOG_MAX_LINES, type AppLogFilters } from "@/api/app-logs";
import { AppLogRow } from "./app-log-row";
import { AppLogsFilterBar } from "./app-logs-filter-bar";
import { useAppLogs } from "./use-app-logs";

const PAGE_LINES = 200;

const START_FILTERS: AppLogFilters = {
	level: "INFO",
	source: "",
	pod: "",
	requestId: "",
	search: "",
	hours: 24,
};

/** Props for {@link AppLogs}. */
export interface AppLogsProps {
	/** The app whose lines are shown. */
	projectId: string;
}

/**
 * What an app printed and logged, in one list for every server that runs it,
 * newest first. A person who edits the app but does not own it sees the lines
 * of their own requests, which the backend decides.
 */
export const AppLogs = ({ projectId }: AppLogsProps): ReactElement => {
	const { t } = useTranslation("appLogs");
	const [filters, setFilters] = useState(START_FILTERS);
	const [limit, setLimit] = useState(PAGE_LINES);
	const [isLive, setIsLive] = useState(false);
	const [seenPods, setSeenPods] = useState<string[]>([]);
	const { data, isLoading, error, refresh } = useAppLogs({
		projectId,
		filters,
		limit,
		isLive,
		errorMessage: t("loadFailed"),
	});
	const lines = data?.lines ?? [];

	const changeFilters = (next: AppLogFilters) => {
		// keeps every server on offer after the list is narrowed to one
		setSeenPods((pods) =>
			[...new Set([...pods, ...lines.map((line) => line.pod)])].sort(),
		);
		setFilters(next);
		setLimit(PAGE_LINES);
	};
	const pods = [
		...new Set([...seenPods, ...lines.map((line) => line.pod)]),
	].sort();

	return (
		<div className="flex w-full min-w-0 flex-col gap-4 pb-8">
			<AppLogsFilterBar
				filters={filters}
				onFiltersChange={changeFilters}
				pods={pods}
				isLive={isLive}
				onLiveChange={setIsLive}
				onRefresh={refresh}
				isLoading={isLoading}
			/>
			{filters.requestId ? (
				<div className="flex items-center gap-2 text-sm">
					{t("oneRequest")}
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() =>
							changeFilters({ ...filters, requestId: "" })
						}
					>
						{t("showAll")}
					</Button>
				</div>
			) : null}
			{data && data.lowestLevel !== "INFO" ? (
				<P className="text-muted-foreground text-sm">
					{t("infoElsewhere")}
				</P>
			) : null}
			{error !== null ? (
				<Alert variant="destructive">
					<AlertTitle>{t("loadFailed")}</AlertTitle>
					<AlertDescription>{error}</AlertDescription>
				</Alert>
			) : data === null ? (
				<div className="flex flex-col gap-3" aria-hidden>
					{[0, 1, 2, 3, 4].map((row) => (
						<Skeleton key={row} className="h-8 w-full" />
					))}
				</div>
			) : lines.length === 0 ? (
				<P className="text-muted-foreground py-12 text-center text-sm">
					{t("empty")}
				</P>
			) : (
				<>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-10">
									<span className="sr-only">
										{t("showDetails")}
									</span>
								</TableHead>
								<TableHead>{t("time")}</TableHead>
								<TableHead>{t("level")}</TableHead>
								<TableHead>{t("source")}</TableHead>
								<TableHead>{t("server")}</TableHead>
								<TableHead>{t("message")}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{lines.map((line) => (
								<AppLogRow
									key={line.id}
									line={line}
									onRequestSelect={(requestId) =>
										changeFilters({ ...filters, requestId })
									}
								/>
							))}
						</TableBody>
					</Table>
					{lines.length < limit ? null : limit < APP_LOG_MAX_LINES ? (
						<Button
							type="button"
							variant="outline"
							className="self-center"
							disabled={isLoading}
							onClick={() =>
								setLimit((current) => current + PAGE_LINES)
							}
						>
							{t("showMore")}
						</Button>
					) : (
						<P className="text-muted-foreground text-center text-sm">
							{t("narrow", { lines: APP_LOG_MAX_LINES })}
						</P>
					)}
				</>
			)}
		</div>
	);
};
