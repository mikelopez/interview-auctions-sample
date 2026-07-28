import type {
	Bid,
	Listing,
	ListingFilters,
	PaginatedListings,
} from "../types";

export async function getListings(
	page = 1,
	amount = 10,
	filters: ListingFilters = {},
): Promise<PaginatedListings> {
	const params = new URLSearchParams({
		page: String(page),
		amount: String(amount),
	});

	if (filters.category) params.set("category", filters.category);
	if (filters.title?.trim()) params.set("title", filters.title.trim());
	if (filters.minPrice !== undefined && filters.minPrice !== "") {
		params.set("minPrice", String(filters.minPrice));
	}
	if (filters.maxPrice !== undefined && filters.maxPrice !== "") {
		params.set("maxPrice", String(filters.maxPrice));
	}
	if (filters.status) params.set("status", filters.status);
	if (filters.sort && filters.sort !== "default") {
		params.set("sort", filters.sort);
	}

	const res = await fetch(`/api/listings?${params}`);
	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.detail || body.error || "Failed to fetch listings");
	}
	return res.json();
}

export async function getTitleSuggestions(q: string): Promise<string[]> {
	const params = new URLSearchParams({ q });
	const res = await fetch(`/api/listings/titles?${params}`);
	if (!res.ok) throw new Error("Failed to fetch title suggestions");
	return res.json();
}

export async function getListing(id: string): Promise<Listing> {
	const res = await fetch(`/api/listings/${id}`);
	if (!res.ok) throw new Error("Failed to fetch listing");
	return res.json();
}

export async function createListing(data: { title: string }): Promise<Listing> {
	const res = await fetch("/api/listings", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});
	if (!res.ok) {
		const body = await res.json().catch(() => ({}));
		throw new Error(body.error || body.detail || "Failed to create listing");
	}
	return res.json();
}

export async function placeBid(
	listingId: string,
	bidder: string,
	amount: number,
): Promise<Listing> {
	const res = await fetch(`/api/listings/${listingId}/bids`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ bidder, amount }),
	});
	if (!res.ok) {
		const data = await res.json().catch(() => ({}));
		throw new Error(data.error || data.detail || "Failed to place bid");
	}
	return res.json();
}

export async function getBids(listingId: string): Promise<Bid[]> {
	const res = await fetch(`/api/listings/${listingId}/bids`);
	if (!res.ok) throw new Error("Failed to fetch bid history");
	return res.json();
}
