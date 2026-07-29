import type { Listing } from "../types";
import { useAuctionCountdown } from "../hooks/useAuctionCountdown";

interface Props {
	listing: Listing;
	isSelected: boolean;
	onClick: () => void;
}

export default function ListingCard({ listing, isSelected, onClick }: Props) {
	const { label, urgent, ended } = useAuctionCountdown(
		listing.endsAt,
		listing.status,
	);
	const closed = listing.status === "closed" || ended;

	return (
		<div
			className={`listing-card ${isSelected ? "listing-card--selected" : ""} ${closed ? "listing-card--closed" : ""}`}
			onClick={onClick}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => e.key === "Enter" && onClick()}
		>
			<img
				src={listing.imageUrl}
				alt={listing.title}
				className="listing-card__image"
			/>
			<div className="listing-card__body">
				<span className={`badge badge--${listing.category}`}>
					{listing.category}
				</span>
				<h3 className="listing-card__title">{listing.title}</h3>
				<div className="listing-card__bid">
					Current bid: <strong>${listing.currentBid.toLocaleString()}</strong>
					{listing.currentBidder ? (
						<span className="listing-card__bidder">
							{" "}
							by {listing.currentBidder}
						</span>
					) : (
						<span className="listing-card__bidder"> · No bids yet</span>
					)}
				</div>
				<div
					className={[
						"listing-card__time",
						ended || closed ? "listing-card__time--ended" : "",
						urgent ? "listing-card__time--urgent" : "",
					]
						.filter(Boolean)
						.join(" ")}
				>
					{label}
				</div>
			</div>
		</div>
	);
}
