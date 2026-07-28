import { useEffect, useState } from "react";
import type { Listing } from "../types";

interface Props {
	listing: Listing;
	isSelected: boolean;
	onClick: () => void;
}

const DAY_MS = 86_400_000;

function formatTimeRemaining(
	endsAt: string,
	status: string,
	now: number,
): { label: string; urgent: boolean; ended: boolean } {
	if (status === "closed") {
		return { label: "Ended", urgent: false, ended: true };
	}

	const diff = new Date(endsAt).getTime() - now;
	if (diff <= 0) {
		return { label: "Ended", urgent: false, ended: true };
	}

	if (diff >= DAY_MS) {
		const days = Math.floor(diff / DAY_MS);
		return {
			label: `${days} day${days === 1 ? "" : "s"} left`,
			urgent: false,
			ended: false,
		};
	}

	const totalSec = Math.floor(diff / 1000);
	const hours = Math.floor(totalSec / 3600);
	const minutes = Math.floor((totalSec % 3600) / 60);
	const seconds = totalSec % 60;
	const pad = (n: number) => String(n).padStart(2, "0");

	if (hours > 0) {
		return {
			label: `${hours}:${pad(minutes)}:${pad(seconds)} left`,
			urgent: true,
			ended: false,
		};
	}
	if (minutes > 0) {
		return {
			label: `${minutes}:${pad(seconds)} left`,
			urgent: true,
			ended: false,
		};
	}
	return {
		label: `${seconds}s left`,
		urgent: true,
		ended: false,
	};
}

export default function ListingCard({ listing, isSelected, onClick }: Props) {
	const [now, setNow] = useState(() => Date.now());
	const closed = listing.status === "closed";
	const { label, urgent, ended } = formatTimeRemaining(
		listing.endsAt,
		listing.status,
		now,
	);

	useEffect(() => {
		if (listing.status === "closed") return;

		const endsAtMs = new Date(listing.endsAt).getTime();
		let intervalId: number | undefined;
		let timeoutId: number | undefined;

		const startTicking = () => {
			setNow(Date.now());
			intervalId = window.setInterval(() => {
				const next = Date.now();
				setNow(next);
				if (endsAtMs - next <= 0 && intervalId !== undefined) {
					window.clearInterval(intervalId);
				}
			}, 1000);
		};

		const remaining = endsAtMs - Date.now();
		if (remaining <= 0) {
			setNow(Date.now());
		} else if (remaining <= DAY_MS) {
			startTicking();
		} else {
			timeoutId = window.setTimeout(startTicking, remaining - DAY_MS);
		}

		return () => {
			if (timeoutId !== undefined) window.clearTimeout(timeoutId);
			if (intervalId !== undefined) window.clearInterval(intervalId);
		};
	}, [listing.endsAt, listing.status]);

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
