import { useState } from "react";
import { z } from "zod";

/** localStorage key prefix; each catalog saves its sorting under its own key. */
const STORAGE_KEY_PREFIX = "semoss.catalogSort.v1.";

const catalogSortSchema = z.object({
	value: z.string(),
	order: z.enum(["ASC", "DESC"]),
});

/** A catalog's sorting: the field its list is sorted on, and the direction. */
type CatalogSort = z.infer<typeof catalogSortSchema>;

/**
 * The saved sorting, or nothing when there is none, storage is blocked, the
 * entry cannot be read, or it names a field the catalog no longer offers.
 */
function readStoredSort(
	key: string,
	options: readonly { value: string }[],
): CatalogSort | undefined {
	try {
		const { data } = catalogSortSchema.safeParse(
			JSON.parse(window.localStorage.getItem(key) ?? "null"),
		);
		return options.some((option) => option.value === data?.value)
			? data
			: undefined;
	} catch {
		return undefined;
	}
}

/**
 * A catalog's sorting, remembered in the browser. Read during render rather
 * than only as initial state, because one mounted page can move between
 * catalogs and its first load of each must already be in that catalog's order.
 *
 * @param catalog - Names the catalog, such as `engine.MODEL`.
 * @param options - The fields the catalog offers. The first is the default,
 * sorted ascending.
 */
export function useCatalogSort(
	catalog: string,
	options: readonly { value: string }[],
): {
	sortValue: string;
	sortOrder: CatalogSort["order"];
	setSort: (value: string, order: CatalogSort["order"]) => void;
} {
	const key = `${STORAGE_KEY_PREFIX}${catalog}`;
	// what was picked on this visit, which holds even if it cannot be saved
	const [picked, setPicked] = useState<Partial<Record<string, CatalogSort>>>(
		{},
	);
	const sort = picked[key] ??
		readStoredSort(key, options) ?? {
			value: options[0].value,
			order: "ASC",
		};

	const setSort = (value: string, order: CatalogSort["order"]) => {
		setPicked((previous) => ({ ...previous, [key]: { value, order } }));
		try {
			window.localStorage.setItem(key, JSON.stringify({ value, order }));
		} catch {
			// remembering is optional: a blocked or full storage is not an error
		}
	};

	return { sortValue: sort.value, sortOrder: sort.order, setSort };
}
