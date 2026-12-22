import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCatalogSort } from "./use-catalog-sort";

const OPTIONS = [{ value: "NAME" }, { value: "DATECREATED" }];
const KEY = "semoss.catalogSort.v1.apps";

/** The sorting a fresh visit to the `apps` catalog opens on. */
function visit(): { sortValue: string; sortOrder: string } {
	const { result, unmount } = renderHook(() =>
		useCatalogSort("apps", OPTIONS),
	);
	const { sortValue, sortOrder } = result.current;
	unmount();
	return { sortValue, sortOrder };
}

afterEach(() => {
	vi.restoreAllMocks();
	localStorage.clear();
});

describe("useCatalogSort", () => {
	it("opens on the first field, ascending, when nothing is saved", () => {
		expect(visit()).toEqual({ sortValue: "NAME", sortOrder: "ASC" });
		expect(localStorage.getItem(KEY)).toBeNull();
	});

	it.each([
		["a field the catalog does not offer", '{"value":"X","order":"DESC"}'],
		["an unknown direction", '{"value":"DATECREATED","order":"UP"}'],
		["a missing direction", '{"value":"DATECREATED"}'],
		["another shape", '"DATECREATED"'],
		["null", "null"],
		["text that is not JSON", "DATECREATED"],
	])("falls back to the default for %s", (_, saved) => {
		localStorage.setItem(KEY, saved);
		expect(visit()).toEqual({ sortValue: "NAME", sortOrder: "ASC" });
	});

	it("keeps each catalog's sorting apart as one instance moves between them", () => {
		const { result, rerender } = renderHook(
			({ catalog }) => useCatalogSort(catalog, OPTIONS),
			{ initialProps: { catalog: "apps" } },
		);
		act(() => result.current.setSort("DATECREATED", "DESC"));
		rerender({ catalog: "models" });
		expect(result.current.sortValue).toBe("NAME");
		expect(result.current.sortOrder).toBe("ASC");
		rerender({ catalog: "apps" });
		expect(result.current.sortValue).toBe("DATECREATED");
		expect(result.current.sortOrder).toBe("DESC");
	});

	it.each([
		[
			"cannot be reached",
			() =>
				vi
					.spyOn(window, "localStorage", "get")
					.mockImplementation(() => {
						throw new DOMException("blocked", "SecurityError");
					}),
		],
		[
			"is full",
			() =>
				vi
					.spyOn(Storage.prototype, "setItem")
					.mockImplementation(() => {
						throw new DOMException("full", "QuotaExceededError");
					}),
		],
	])("still sorts for the visit when storage %s", (_, breakStorage) => {
		breakStorage();
		const { result } = renderHook(() => useCatalogSort("apps", OPTIONS));
		act(() => result.current.setSort("DATECREATED", "DESC"));
		expect(result.current.sortValue).toBe("DATECREATED");
		expect(result.current.sortOrder).toBe("DESC");
	});
});
