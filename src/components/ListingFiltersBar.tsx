import { useEffect, useId, useRef, useState } from "react";
import { getTitleSuggestions } from "../api/listings";
import type { ListingFilters } from "../types";

const CATEGORIES = ["tractor", "combine", "implement", "attachment"] as const;
const STATUSES = ["active", "closed", "pending"] as const;

interface Props {
	filters: ListingFilters;
	onChange: (filters: ListingFilters) => void;
}

export default function ListingFiltersBar({ filters, onChange }: Props) {
	const listId = useId();
	const [titleInput, setTitleInput] = useState(filters.title ?? "");
	const [suggestions, setSuggestions] = useState<string[]>([]);
	const filtersRef = useRef(filters);
	filtersRef.current = filters;

	useEffect(() => {
		setTitleInput(filters.title ?? "");
	}, [filters.title]);

	useEffect(() => {
		const handle = window.setTimeout(() => {
			const current = filtersRef.current.title ?? "";
			if (current !== titleInput) {
				onChange({ ...filtersRef.current, title: titleInput });
			}
		}, 250);
		return () => window.clearTimeout(handle);
	}, [titleInput, onChange]);

	useEffect(() => {
		const q = titleInput.trim();
		if (q.length < 2) {
			setSuggestions([]);
			return;
		}

		const handle = window.setTimeout(() => {
			getTitleSuggestions(q)
				.then(setSuggestions)
				.catch(() => setSuggestions([]));
		}, 200);

		return () => window.clearTimeout(handle);
	}, [titleInput]);

	const patch = (partial: Partial<ListingFilters>) => {
		onChange({ ...filters, ...partial });
	};

	return (
		<div className="listing-filters">
			<label className="listing-filters__field listing-filters__field--grow">
				<span>Title</span>
				<input
					type="text"
					list={listId}
					value={titleInput}
					placeholder="Search titles…"
					onChange={(e) => setTitleInput(e.target.value)}
				/>
				<datalist id={listId}>
					{suggestions.map((title) => (
						<option key={title} value={title} />
					))}
				</datalist>
			</label>

			<label className="listing-filters__field">
				<span>Category</span>
				<select
					value={filters.category ?? ""}
					onChange={(e) =>
						patch({
							category: e.target.value as ListingFilters["category"],
						})
					}
				>
					<option value="">All</option>
					{CATEGORIES.map((c) => (
						<option key={c} value={c}>
							{c}
						</option>
					))}
				</select>
			</label>

			<label className="listing-filters__field">
				<span>Status</span>
				<select
					value={filters.status ?? ""}
					onChange={(e) =>
						patch({ status: e.target.value as ListingFilters["status"] })
					}
				>
					<option value="">All</option>
					{STATUSES.map((s) => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
			</label>

			<label className="listing-filters__field">
				<span>Min price</span>
				<input
					type="number"
					min={0}
					step={100}
					placeholder="0"
					value={filters.minPrice ?? ""}
					onChange={(e) =>
						patch({
							minPrice: e.target.value === "" ? "" : Number(e.target.value),
						})
					}
				/>
			</label>

			<label className="listing-filters__field">
				<span>Max price</span>
				<input
					type="number"
					min={0}
					step={100}
					placeholder="Any"
					value={filters.maxPrice ?? ""}
					onChange={(e) =>
						patch({
							maxPrice: e.target.value === "" ? "" : Number(e.target.value),
						})
					}
				/>
			</label>

			<label className="listing-filters__field">
				<span>Sort</span>
				<select
					value={filters.sort ?? "default"}
					onChange={(e) =>
						patch({ sort: e.target.value as ListingFilters["sort"] })
					}
				>
					<option value="default">Default</option>
					<option value="ending_soon">Ending soon</option>
				</select>
			</label>
		</div>
	);
}
