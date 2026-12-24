import { ChevronDown, ChevronRight } from "lucide-react";
import { type ReactElement, useState } from "react";
import { useTranslation } from "@semoss/i18n";
import { Badge } from "@semoss/ui/badge";
import { Button } from "@semoss/ui/button";
import { TableCell, TableRow } from "@semoss/ui/table";
import { formatLocalDateTime } from "@semoss/utility/date";
import type { AppLogLine } from "@/api/app-logs";

const LEVEL_VARIANTS: Readonly<
	Record<string, "outline" | "secondary" | "destructive">
> = { WARN: "secondary", ERROR: "destructive", FATAL: "destructive" };

/** Props for {@link AppLogRow}. */
export interface AppLogRowProps {
	/** The line. */
	line: AppLogLine;
	/** Narrows the list to the request the line was logged in. */
	onRequestSelect: (requestId: string) => void;
}

/** One log line, which opens to its details, its person and its request. */
export const AppLogRow = ({
	line,
	onRequestSelect,
}: AppLogRowProps): ReactElement => {
	const { t } = useTranslation("appLogs");
	const [isOpen, setIsOpen] = useState(false);
	const { requestId } = line;

	return (
		<>
			<TableRow>
				<TableCell className="w-10 align-top">
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-expanded={isOpen}
						aria-label={t("showDetails")}
						onClick={() => setIsOpen((open) => !open)}
					>
						{isOpen ? (
							<ChevronDown className="size-4" aria-hidden />
						) : (
							<ChevronRight className="size-4" aria-hidden />
						)}
					</Button>
				</TableCell>
				<TableCell className="text-muted-foreground align-top text-sm whitespace-nowrap">
					{formatLocalDateTime(line.timestamp, "MMM D, HH:mm:ss.SSS")}
				</TableCell>
				<TableCell className="align-top">
					<Badge variant={LEVEL_VARIANTS[line.level] ?? "outline"}>
						{line.level}
					</Badge>
				</TableCell>
				<TableCell className="align-top text-sm">
					{t(`sources.${line.source}`, { defaultValue: line.source })}
				</TableCell>
				<TableCell className="align-top text-sm whitespace-nowrap">
					{line.pod}
				</TableCell>
				<TableCell className="w-full align-top font-mono text-sm break-words whitespace-pre-wrap">
					{line.message}
				</TableCell>
			</TableRow>
			{isOpen ? (
				<TableRow>
					<TableCell />
					<TableCell colSpan={5} className="text-sm">
						{line.details ? (
							<pre className="bg-muted mb-3 max-h-96 overflow-auto rounded-md p-3 font-mono text-sm">
								{line.details}
							</pre>
						) : null}
						<div className="text-muted-foreground flex flex-wrap items-center gap-3">
							{line.userId ? (
								<span>
									{t("person", { name: line.userId })}
								</span>
							) : null}
							{requestId ? (
								<Button
									type="button"
									variant="link"
									size="sm"
									onClick={() => onRequestSelect(requestId)}
								>
									{t("showRequest")}
								</Button>
							) : null}
						</div>
					</TableCell>
				</TableRow>
			) : null}
		</>
	);
};
