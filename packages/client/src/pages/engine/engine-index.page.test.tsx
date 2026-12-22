import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EngineIndexPage } from "./engine-index.page";

const sdk = vi.hoisted(() => ({ queries: [] as string[] }));

vi.mock("@semoss/sdk/react", () => ({
	runPixel: vi.fn(),
	useConfig: () => [],
	usePixel: (query: string) => {
		sdk.queries.push(query);
		return { data: [], status: "SUCCESS", refresh: vi.fn() };
	},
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

/** An engine catalog as its route draws it: moving between types keeps it mounted. */
const page = (type: "MODEL" | "DATABASE") => (
	<MemoryRouter>
		<EngineIndexPage
			name={type}
			path={type.toLowerCase()}
			type={type}
			description=""
		/>
	</MemoryRouter>
);

/** Every order the list was asked for since the last clear. */
const loadedSorts = () => [
	...new Set(
		sdk.queries
			.filter(Boolean)
			.map((query) => query.match(/sort=\[(.*?)\]/)?.[1]),
	),
];

const sortBy = (label: string) => {
	fireEvent.keyDown(screen.getByRole("combobox", { name: "Sort By" }), {
		key: "Enter",
	});
	fireEvent.click(screen.getByRole("option", { name: label }));
};

const descending = () =>
	fireEvent.click(screen.getByRole("button", { name: "Descending Order" }));

const sortField = () => screen.getByRole("combobox", { name: "Sort By" });

beforeEach(() => {
	Element.prototype.scrollIntoView = vi.fn();
	sdk.queries.length = 0;
});

afterEach(() => {
	cleanup();
	localStorage.clear();
});

describe("EngineIndexPage sorting", () => {
	it("remembers each engine type's sorting and loads in that order", () => {
		const view = render(page("MODEL"));
		expect(loadedSorts()).toEqual(['{"ENGINENAME" : "ASC"}']);
		sortBy("Date Created");
		descending();

		sdk.queries.length = 0;
		view.rerender(page("DATABASE"));
		expect(sortField()).toHaveTextContent("Name");
		expect(loadedSorts()).toEqual(['{"ENGINENAME" : "ASC"}']);

		cleanup();
		sdk.queries.length = 0;
		render(page("MODEL"));
		expect(sortField()).toHaveTextContent("Date Created");
		expect(loadedSorts()).toEqual(['{"DATECREATED" : "DESC"}']);
	});
});
