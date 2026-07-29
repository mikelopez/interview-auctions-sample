import { useEffect, useState } from "react";

const DAY_MS = 86_400_000;

export interface AuctionTimeRemaining {
	label: string;
	urgent: boolean;
	ended: boolean;
}

export function formatTimeRemaining(
	endsAt: string,
	status: string,
	now: number,
): AuctionTimeRemaining {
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

/** Live auction clock — ticks once/sec when under a day remains. */
export function useAuctionCountdown(endsAt: string, status: string) {
	const [now, setNow] = useState(() => Date.now());
	const remaining = formatTimeRemaining(endsAt, status, now);

	useEffect(() => {
		if (status === "closed") return;

		const endsAtMs = new Date(endsAt).getTime();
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

		const untilEnd = endsAtMs - Date.now();
		if (untilEnd <= 0) {
			setNow(Date.now());
		} else if (untilEnd <= DAY_MS) {
			startTicking();
		} else {
			timeoutId = window.setTimeout(startTicking, untilEnd - DAY_MS);
		}

		return () => {
			if (timeoutId !== undefined) window.clearTimeout(timeoutId);
			if (intervalId !== undefined) window.clearInterval(intervalId);
		};
	}, [endsAt, status]);

	return remaining;
}
