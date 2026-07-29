import json
import math
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

# ============================================================
# Models
# ============================================================


class Listing(BaseModel):
    """Wire JSON matches the TypeScript server (camelCase keys)."""

    model_config = ConfigDict(
        populate_by_name=True,
        alias_generator=to_camel,
    )

    id: str
    title: str
    description: str
    category: Literal["tractor", "combine", "implement", "attachment"]
    starting_price: float
    current_bid: float
    current_bidder: Optional[str]
    status: Literal["active", "closed", "pending"]
    ends_at: str
    image_url: str


class Bid(BaseModel):
    """A single placed bid, kept for listing history."""

    model_config = ConfigDict(
        populate_by_name=True,
        alias_generator=to_camel,
    )

    id: str
    listing_id: str
    bidder: str
    amount: float
    created_at: str


class BidRequest(BaseModel):
    bidder: str
    amount: float


class CreateListingRequest(BaseModel):
    title: str


class PaginatedListings(BaseModel):
    model_config = ConfigDict(
        populate_by_name=True,
        alias_generator=to_camel,
    )

    items: list[Listing]
    page: int
    amount: int
    total: int
    total_pages: int


# ============================================================
# In-memory store — seeded from data/listings.json
# ============================================================

_data_file = Path(__file__).parent / "data" / "listings.json"
listings: list[Listing] = [
    Listing(**item) for item in json.loads(_data_file.read_text())
]
# Bid history keyed by listing id (newest last)
bids_by_listing: dict[str, list[Bid]] = {listing.id: [] for listing in listings}

# ============================================================
# App
# ============================================================

app = FastAPI(title="Interview Auctions")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(
    "/api/listings",
    response_model=PaginatedListings,
    response_model_by_alias=True,
)
def get_listings(
    page: int = Query(1, ge=1, description="Page number (1-based)"),
    amount: int = Query(10, ge=1, le=100, description="Items per page"),
    category: Optional[Literal["tractor", "combine", "implement", "attachment"]] = Query(
        None
    ),
    title: Optional[str] = Query(None, description="Case-insensitive title substring"),
    min_price: Optional[float] = Query(
        None, alias="minPrice", ge=0, description="Minimum starting price"
    ),
    max_price: Optional[float] = Query(
        None, alias="maxPrice", ge=0, description="Maximum starting price"
    ),
    status: Optional[Literal["active", "closed", "pending"]] = Query(None),
    sort: Literal["default", "ending_soon"] = Query(
        "default", description="ending_soon sorts by ends_at ascending"
    ),
):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=400, detail="minPrice cannot be greater than maxPrice"
        )

    filtered = list(listings)

    if category is not None:
        filtered = [l for l in filtered if l.category == category]

    if title and title.strip():
        needle = title.strip().lower()
        filtered = [l for l in filtered if needle in l.title.lower()]

    if min_price is not None:
        filtered = [l for l in filtered if l.starting_price >= min_price]

    if max_price is not None:
        filtered = [l for l in filtered if l.starting_price <= max_price]

    if status is not None:
        filtered = [l for l in filtered if l.status == status]

    if sort == "ending_soon":
        # Ending soon only applies to auctions that haven't ended.
        filtered = [l for l in filtered if l.status != "closed"]
        filtered.sort(key=lambda l: l.ends_at)

    total = len(filtered)
    total_pages = math.ceil(total / amount) if total > 0 else 0

    if total_pages == 0:
        page = 1
    elif page > total_pages:
        page = total_pages

    start = (page - 1) * amount
    end = start + amount

    return PaginatedListings(
        items=filtered[start:end],
        page=page,
        amount=amount,
        total=total,
        total_pages=total_pages,
    )


@app.get("/api/listings/titles")
def get_title_suggestions(
    q: str = Query("", description="Title autocomplete query"),
):
    needle = q.strip().lower()
    if not needle:
        return []

    seen: set[str] = set()
    suggestions: list[str] = []
    for listing in listings:
        if needle in listing.title.lower() and listing.title not in seen:
            seen.add(listing.title)
            suggestions.append(listing.title)
            if len(suggestions) >= 10:
                break
    return suggestions


@app.post(
    "/api/listings",
    response_model=Listing,
    status_code=201,
    response_model_by_alias=True,
)
def create_listing(body: CreateListingRequest):
    if not body.title or not body.title.strip():
        raise HTTPException(status_code=400, detail="Title is required")

    listing = Listing(
        id=str(uuid.uuid4()),
        title=body.title.strip(),
        description="",
        category="implement",
        starting_price=0,
        current_bid=0,
        current_bidder=None,
        status="active",
        ends_at=(datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        image_url="",
    )
    listings.append(listing)
    bids_by_listing[listing.id] = []
    return listing


@app.get(
    "/api/listings/{listing_id}",
    response_model=Listing,
    response_model_by_alias=True,
)
def get_listing(listing_id: str):
    listing = next((l for l in listings if l.id == listing_id), None)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing


@app.get(
    "/api/listings/{listing_id}/bids",
    response_model=list[Bid],
    response_model_by_alias=True,
)
def get_bids(listing_id: str):
    listing = next((l for l in listings if l.id == listing_id), None)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    # Stored oldest-first; the endpoint contract is reverse chronological.
    return list(reversed(bids_by_listing.get(listing_id, [])))


@app.post(
    "/api/listings/{listing_id}/bids",
    response_model=Listing,
    status_code=201,
    response_model_by_alias=True,
)
def place_bid(listing_id: str, bid: BidRequest):
    listing = next((l for l in listings if l.id == listing_id), None)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")

    if listing.status != "active":
        raise HTTPException(
            status_code=400, detail="This listing is not currently active"
        )

    ends_at = datetime.fromisoformat(listing.ends_at.replace("Z", "+00:00"))
    if ends_at.tzinfo is None:
        ends_at = ends_at.replace(tzinfo=timezone.utc)

    if ends_at <= datetime.now(timezone.utc):
        listing.status = "closed"
        raise HTTPException(status_code=400, detail="This auction has ended")

    if not bid.bidder or not bid.bidder.strip():
        raise HTTPException(status_code=400, detail="Bidder name is required")

    if bid.amount <= 0:
        raise HTTPException(
            status_code=400, detail="Bid amount must be a positive number"
        )

    if bid.amount <= listing.current_bid:
        raise HTTPException(
            status_code=400,
            detail=f"Bid must be greater than the current bid of ${listing.current_bid:,.0f}",
        )

    bidder = bid.bidder.strip()
    listing.current_bid = bid.amount
    listing.current_bidder = bidder

    record = Bid(
        id=str(uuid.uuid4()),
        listing_id=listing_id,
        bidder=bidder,
        amount=bid.amount,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    bids_by_listing.setdefault(listing_id, []).append(record)

    return listing
