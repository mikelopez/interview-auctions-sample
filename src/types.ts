export interface Listing {
	id: string;
	title: string;
	description: string;
	category: "tractor" | "combine" | "implement" | "attachment";
	startingPrice: number;
	currentBid: number;
	currentBidder: string | null;
	status: "active" | "closed" | "pending";
	endsAt: string;
	imageUrl: string;
}

export interface Bid {
	id: string;
	listingId: string;
	bidder: string;
	amount: number;
	createdAt: string;
}

export interface PaginatedListings {
	items: Listing[];
	page: number;
	amount: number;
	total: number;
	totalPages: number;
}

export type ListingCategory = Listing["category"];
export type ListingStatus = Listing["status"];
export type ListingSort = "default" | "ending_soon";

export interface ListingFilters {
	category?: ListingCategory | "";
	title?: string;
	minPrice?: number | "";
	maxPrice?: number | "";
	status?: ListingStatus | "";
	sort?: ListingSort;
}
