import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectCatalog } from "./project-catalog";

const sdk = vi.hoisted(() => ({ queries: [] as string[] }));

vi.mock("@semoss/sdk/react", () => ({
	useConfig: () => [],
	useSession: () => () => false,
	useSessionInsight: () => ({ run: vi.fn() }),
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
vi.mock("../shared/navbar-header", () => ({ NavbarHeader: () => null }));
vi.mock("../shared/navbar-left", () => ({ NavbarLeft: () => null }));

/** The catalog as its route draws it: moving between types keeps it mounted. */
const page = (type: "CODE" | "SKILL") => (
	<MemoryRouter>
		<ProjectCatalog type={type} />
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
	vi.restoreAllMocks();
	localStorage.clear();
});

describe("ProjectCatalog sorting", () => {
	it("opens on Name, ascending, when the catalog was never sorted", () => {
		render(page("CODE"));
		expect(sortField()).toHaveTextContent("Name");
		expect(loadedSorts()).toEqual(['{"PROJECTNAME" : "ASC"}']);
	});

	it("loads in the saved order from the first request on a later visit", () => {
		render(page("CODE"));
		sortBy("Date Last Edited");
		descending();
		cleanup();
		sdk.queries.length = 0;

		render(page("CODE"));
		expect(sortField()).toHaveTextContent("Date Last Edited");
		expect(loadedSorts()).toEqual(['{"DATELASTEDITED" : "DESC"}']);
	});

	it("shows each type its own sorting when moving straight between them", () => {
		const view = render(page("CODE"));
		sortBy("Date Created");
		descending();

		sdk.queries.length = 0;
		view.rerender(page("SKILL"));
		expect(sortField()).toHaveTextContent("Name");
		expect(loadedSorts()).toEqual(['{"PROJECTNAME" : "ASC"}']);

		sortBy("Date Last Edited");
		sdk.queries.length = 0;
		view.rerender(page("CODE"));
		expect(sortField()).toHaveTextContent("Date Created");
		expect(loadedSorts()).toEqual(['{"DATECREATED" : "DESC"}']);
	});

	it("still clears the search and list view, which are not remembered", () => {
		const view = render(page("CODE"));
		const search = () => screen.getByTestId("search-bar");
		const gridButton = () =>
			screen.getByRole("button", { name: "Grid view" });
		const unselected = gridButton().className;
		fireEvent.change(search(), { target: { value: "sales" } });
		fireEvent.click(gridButton());

		view.rerender(page("SKILL"));
		expect(search()).toHaveValue("");
		expect(gridButton().className).toBe(unselected);

		fireEvent.change(search(), { target: { value: "sales" } });
		fireEvent.click(gridButton());
		cleanup();
		render(page("SKILL"));
		expect(search()).toHaveValue("");
		expect(gridButton().className).toBe(unselected);
	});

	it("sorts for the visit when the browser blocks storage", () => {
		vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
			throw new DOMException("blocked", "SecurityError");
		});
		render(page("CODE"));
		sortBy("Date Created");
		sdk.queries.length = 0;
		descending();
		expect(sortField()).toHaveTextContent("Date Created");
		expect(loadedSorts()).toEqual(['{"DATECREATED" : "DESC"}']);
	});
});
