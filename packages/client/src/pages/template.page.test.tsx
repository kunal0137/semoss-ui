import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TemplatePage } from "./template.page";

const sdk = vi.hoisted(() => ({ queries: [] as string[] }));

vi.mock("@semoss/sdk/react", () => ({
	useConfig: () => [],
	useIteratorPixel: (query: (limit: number, offset: number) => string) => {
		sdk.queries.push(query(15, 0));
		return {
			data: [],
			isLoading: false,
			hasMore: false,
			next: vi.fn(),
			reset: vi.fn(),
		};
	},
}));
vi.mock("@/components/catalog/catalog-filter-box", () => ({
	CatalogFilterBox: () => null,
}));
vi.mock("@/components/shared/navbar-header", () => ({
	NavbarHeader: () => null,
}));
vi.mock("@/components/shared/navbar-left", () => ({ NavbarLeft: () => null }));

const page = (
	<MemoryRouter>
		<TemplatePage />
	</MemoryRouter>
);

/** Every order the list was asked for since the last clear. */
const loadedSorts = () => [
	...new Set(sdk.queries.map((query) => query.match(/sort=\[(.*?)\]/)?.[1])),
];

beforeEach(() => {
	Element.prototype.scrollIntoView = vi.fn();
	sdk.queries.length = 0;
});

afterEach(() => {
	cleanup();
	localStorage.clear();
});

describe("TemplatePage sorting", () => {
	it("loads in the saved order from the first request on a later visit", () => {
		render(page);
		expect(loadedSorts()).toEqual(['{"PROJECTNAME" : "ASC"}']);
		fireEvent.keyDown(screen.getByRole("combobox", { name: "Sort By" }), {
			key: "Enter",
		});
		fireEvent.click(screen.getByRole("option", { name: "Date Created" }));
		fireEvent.click(
			screen.getByRole("button", { name: "Descending Order" }),
		);
		cleanup();
		sdk.queries.length = 0;

		render(page);
		expect(
			screen.getByRole("combobox", { name: "Sort By" }),
		).toHaveTextContent("Date Created");
		expect(loadedSorts()).toEqual(['{"DATECREATED" : "DESC"}']);
	});
});
