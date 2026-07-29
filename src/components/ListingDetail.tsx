import BidForm from "./BidForm";
import BidHistory from "./BidHistory";
import { useAuctionCountdown } from "../hooks/useAuctionCountdown";
import type { Listing, ListingStatus } from "../types";

interface Props {
	listing: Listing;
	onBidSuccess: (updated: Listing) => void;
}

function formatDate(iso: string): string {
	return new Date(iso).toLocaleString(undefined, {
		year: "numeric",
		month: "long",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

function displayStatus(
	status: ListingStatus,
	ended: boolean,
): ListingStatus {
	if (ended || status === "closed") return "closed";
	return status;
}

export default function ListingDetail({ listing, onBidSuccess }: Props) {
	const { label, urgent, ended } = useAuctionCountdown(
		listing.endsAt,
		listing.status,
	);
	const status = displayStatus(listing.status, ended);
	const canBid = status === "active";

	return (
		<div className="listing-detail">
			<img
				src={listing.imageUrl}
				alt={listing.title}
				className="listing-detail__image"
			/>
			<div className="listing-detail__header">
				<span className={`badge badge--${listing.category}`}>
					{listing.category}
				</span>
				<span className={`status-badge status-badge--${status}`}>
					{status}
				</span>
			</div>
			<h2 className="listing-detail__title">{listing.title}</h2>
			<p className="listing-detail__description">{listing.description}</p>

			<div className="listing-detail__meta">
				<div className="meta-row">
					<span className="meta-label">Starting Price</span>
					<span className="meta-value">
						${listing.startingPrice.toLocaleString()}
					</span>
				</div>
				<div className="meta-row">
					<span className="meta-label">Current Bid</span>
					<span className="meta-value meta-value--highlight">
						${listing.currentBid.toLocaleString()}
					</span>
				</div>
				<div className="meta-row">
					<span className="meta-label">Current Bidder</span>
					<span className="meta-value">
						{listing.currentBidder ?? "No bids yet"}
					</span>
				</div>
				<div className="meta-row">
					<span className="meta-label">Auction Ends</span>
					<span className="meta-value">{formatDate(listing.endsAt)}</span>
				</div>
				<div className="meta-row">
					<span className="meta-label">Time Remaining</span>
					<span
						className={[
							"meta-value",
							"listing-detail__countdown",
							ended ? "listing-detail__countdown--ended" : "",
							urgent ? "listing-detail__countdown--urgent" : "",
						]
							.filter(Boolean)
							.join(" ")}
					>
						{label}
					</span>
				</div>
			</div>

			{canBid && <BidForm listing={listing} onBidSuccess={onBidSuccess} />}
			{!canBid && listing.status === "active" && ended && (
				<div className="listing-detail__ended-note">
					This auction has ended. Bidding is closed.
				</div>
			)}
			<BidHistory listing={listing} />
		</div>
	);
}
