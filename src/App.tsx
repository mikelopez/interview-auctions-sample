import { useCallback, useEffect, useState } from "react";
import { getListings } from "./api/listings";
import CreateListingForm from "./components/CreateListingForm";
import ListingCard from "./components/ListingCard";
import ListingDetail from "./components/ListingDetail";
import ListingFiltersBar from "./components/ListingFiltersBar";
import type { Listing, ListingFilters } from "./types";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 25];

export default function App() {
	const [listings, setListings] = useState<Listing[]>([]);
	const [page, setPage] = useState(1);
	const [amount, setAmount] = useState(10);
	const [totalPages, setTotalPages] = useState(0);
	const [total, setTotal] = useState(0);
	const [filters, setFilters] = useState<ListingFilters>({ sort: "default" });
	const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
	const [showCreateForm, setShowCreateForm] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const loadListings = useCallback(
		async (
			nextPage: number,
			nextAmount: number,
			nextFilters: ListingFilters,
		) => {
			setLoading(true);
			setError(null);
			try {
				const data = await getListings(nextPage, nextAmount, nextFilters);
				setListings(data.items);
				setPage(data.page);
				setAmount(data.amount);
				setTotalPages(data.totalPages);
				setTotal(data.total);
			} catch (err) {
				setError(
					err instanceof Error ? err.message : "Failed to load listings",
				);
			} finally {
				setLoading(false);
			}
		},
		[],
	);

	useEffect(() => {
		void loadListings(page, amount, filters);
	}, [page, amount, filters, loadListings]);

	const handleBidSuccess = (updated: Listing) => {
		setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
		setSelectedListing(updated);
	};

	const handleListingCreated = (listing: Listing) => {
		setSelectedListing(listing);
		setShowCreateForm(false);
		void loadListings(page, amount, filters);
	};

	const handleAmountChange = (nextAmount: number) => {
		setPage(1);
		setAmount(nextAmount);
	};

	const handleFiltersChange = useCallback((nextFilters: ListingFilters) => {
		setPage(1);
		setFilters(nextFilters);
	}, []);

	return (
		<div className="app">
			<header className="app-header">
				<h1>Interview Auctions</h1>
				<p className="app-header__subtitle">Farm Equipment Marketplace</p>
			</header>
			<div className="app-body">
				<aside className="panel panel--left">
					<div className="panel__heading-row">
						<h2 className="panel__heading">Listings</h2>
						<button
							type="button"
							className="panel__heading-action"
							onClick={() => {
								setShowCreateForm(true);
								setSelectedListing(null);
							}}
						>
							+ New
						</button>
					</div>

					<ListingFiltersBar
						filters={filters}
						onChange={handleFiltersChange}
					/>

					{loading && <div className="state-message">Loading listings…</div>}
					{error && (
						<div className="state-message state-message--error">{error}</div>
					)}
					{!loading && !error && listings.length === 0 && (
						<div className="state-message">No listings match these filters.</div>
					)}
					{!loading && !error && listings.length > 0 && (
						<div className="listing-grid">
							{listings.map((listing) => (
								<ListingCard
									key={listing.id}
									listing={listing}
									isSelected={listing.id === selectedListing?.id}
									onClick={() => {
										setSelectedListing(listing);
										setShowCreateForm(false);
									}}
								/>
							))}
						</div>
					)}

					{!loading && !error && (
						<div className="pagination-controls pagination-controls--bottom">
							<label className="pagination-controls__field">
								<span>Page</span>
								<select
									value={page}
									disabled={totalPages === 0}
									onChange={(e) => setPage(Number(e.target.value))}
								>
									{totalPages === 0 ? (
										<option value={1}>1</option>
									) : (
										Array.from({ length: totalPages }, (_, i) => i + 1).map(
											(n) => (
												<option key={n} value={n}>
													{n}
												</option>
											),
										)
									)}
								</select>
							</label>
							<label className="pagination-controls__field">
								<span>Per page</span>
								<select
									value={amount}
									onChange={(e) =>
										handleAmountChange(Number(e.target.value))
									}
								>
									{PAGE_SIZE_OPTIONS.map((n) => (
										<option key={n} value={n}>
											{n}
										</option>
									))}
								</select>
							</label>
							<div className="pagination-controls__meta">
								{totalPages > 0
									? `Page ${page} of ${totalPages} · ${total} total`
									: "0 listings"}
							</div>
							<div className="pagination-controls__nav">
								<button
									type="button"
									disabled={page <= 1}
									onClick={() => setPage((p) => Math.max(1, p - 1))}
								>
									Prev
								</button>
								<button
									type="button"
									disabled={page >= totalPages || totalPages === 0}
									onClick={() => setPage((p) => p + 1)}
								>
									Next
								</button>
							</div>
						</div>
					)}
				</aside>
				<main className="panel panel--right">
					{showCreateForm ? (
						<CreateListingForm onSuccess={handleListingCreated} />
					) : selectedListing ? (
						<ListingDetail
							listing={selectedListing}
							onBidSuccess={handleBidSuccess}
						/>
					) : (
						<div className="empty-state">
							<p>Select a listing to view details and place a bid.</p>
						</div>
					)}
				</main>
			</div>
		</div>
	);
}
