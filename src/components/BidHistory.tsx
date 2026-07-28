import { useEffect, useState } from "react";
import { getBids } from "../api/listings";
import type { Bid, Listing } from "../types";

interface Props {
	listing: Listing;
}

function formatDate(iso: string): string {
	return new Date(iso).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export default function BidHistory({ listing }: Props) {
	const [bids, setBids] = useState<Bid[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		setBids([]);

		getBids(listing.id)
			.then((data) => {
				if (!cancelled) setBids([...data].reverse());
			})
			.catch((err) => {
				if (!cancelled) {
					setError(
						err instanceof Error ? err.message : "Failed to load bid history",
					);
				}
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [listing.id, listing.currentBid, listing.currentBidder]);

	return (
		<div className="bid-history">
			<h4 className="bid-history__title">Bid History</h4>
			{loading && <div className="bid-history__empty">Loading…</div>}
			{error && <div className="bid-form__error">{error}</div>}
			{!loading && !error && bids.length === 0 && (
				<div className="bid-history__empty">No bids placed yet.</div>
			)}
			{!loading && !error && bids.length > 0 && (
				<ul className="bid-history__list">
					{bids.map((bid) => (
						<li key={bid.id} className="bid-history__row">
							<div className="bid-history__bidder">{bid.bidder}</div>
							<div className="bid-history__meta">
								<span className="bid-history__amount">
									${bid.amount.toLocaleString()}
								</span>
								<span className="bid-history__time">
									{formatDate(bid.createdAt)}
								</span>
							</div>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
