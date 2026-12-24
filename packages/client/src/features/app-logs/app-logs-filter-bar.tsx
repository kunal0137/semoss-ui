import { Radio, RefreshCw, Search } from "lucide-react";
import { type FormEvent, type ReactElement, useState } from "react";
import { useTranslation } from "@semoss/i18n";
import { Button } from "@semoss/ui/button";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@semoss/ui/input-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@semoss/ui/select";
import {
	APP_LOG_LEVELS,
	APP_LOG_SOURCES,
	type AppLogFilters,
} from "@/api/app-logs";

/** The select value that stands for no filter, since a select cannot hold "". */
const ALL = "ALL";

/** How far back the list can look, in hours. */
const HOURS = [1, 24, 168, 336] as const;

/** Props for {@link AppLogsFilterBar}. */
export interface AppLogsFilterBarProps {
	/** The filters in use. */
	filters: AppLogFilters;
	/** Changes the filters. */
	onFiltersChange: (filters: AppLogFilters) => void;
	/** The servers seen so far, which the Server filter lists. */
	pods: string[];
	/** Whether the list reads again every few seconds. */
	isLive: boolean;
	/** Turns live reading on or off. */
	onLiveChange: (isLive: boolean) => void;
	/** Reads the lines again. */
	onRefresh: () => void;
	/** Whether a read is in flight. */
	isLoading: boolean;
}

/** The filters over an app's log lines. The search runs when it is submitted. */
export const AppLogsFilterBar = ({
	filters,
	onFiltersChange,
	pods,
	isLive,
	onLiveChange,
	onRefresh,
	isLoading,
}: AppLogsFilterBarProps): ReactElement => {
	const { t } = useTranslation("appLogs");
	const [search, setSearch] = useState(filters.search);

	const handleSearch = (event: FormEvent) => {
		event.preventDefault();
		onFiltersChange({ ...filters, search });
	};

	/**
	 * One select of the bar.
	 * @param label - What it narrows by
	 * @param value - The choice
	 * @param options - The choices and their labels, in order
	 * @param onChange - Called with the choice picked
	 * @returns The select
	 */
	const choice = (
		label: string,
		value: string,
		options: { value: string; label: string }[],
		onChange: (value: string) => void,
	) => (
		<Select value={value} onValueChange={onChange}>
			<SelectTrigger className="w-44" aria-label={label}>
				<SelectValue />
			</SelectTrigger>
			<SelectContent>
				{options.map((option) => (
					<SelectItem key={option.value} value={option.value}>
						{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);

	return (
		<div className="flex flex-wrap items-center gap-2">
			<form className="min-w-56 flex-1" onSubmit={handleSearch}>
				<InputGroup>
					<InputGroupAddon>
						<Search className="size-4" aria-hidden />
					</InputGroupAddon>
					<InputGroupInput
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder={t("search")}
						aria-label={t("search")}
					/>
				</InputGroup>
			</form>
			{choice(
				t("time"),
				String(filters.hours),
				HOURS.map((hours) => ({
					value: String(hours),
					label: t(`hours.${hours}`),
				})),
				(value) =>
					onFiltersChange({ ...filters, hours: Number(value) }),
			)}
			{choice(
				t("level"),
				filters.level,
				APP_LOG_LEVELS.map((level) => ({
					value: level,
					label: t(`levels.${level}`),
				})),
				(value) => {
					const level = APP_LOG_LEVELS.find((item) => item === value);
					if (level) onFiltersChange({ ...filters, level });
				},
			)}
			{choice(
				t("source"),
				filters.source || ALL,
				[
					{ value: ALL, label: t("allSources") },
					...APP_LOG_SOURCES.map((source) => ({
						value: source as string,
						label: t(`sources.${source}`),
					})),
				],
				(value) =>
					onFiltersChange({
						...filters,
						source:
							APP_LOG_SOURCES.find((item) => item === value) ??
							"",
					}),
			)}
			{choice(
				t("server"),
				filters.pod || ALL,
				[
					{ value: ALL, label: t("allServers") },
					...pods.map((pod) => ({ value: pod, label: pod })),
				],
				(value) =>
					onFiltersChange({
						...filters,
						pod: value === ALL ? "" : value,
					}),
			)}
			<Button
				type="button"
				variant={isLive ? "default" : "outline"}
				aria-pressed={isLive}
				onClick={() => onLiveChange(!isLive)}
			>
				<Radio className="size-4" aria-hidden />
				{t("live")}
			</Button>
			<Button
				type="button"
				variant="outline"
				size="icon"
				aria-label={t("refresh")}
				disabled={isLoading}
				onClick={onRefresh}
			>
				<RefreshCw className="size-4" aria-hidden />
			</Button>
		</div>
	);
};
