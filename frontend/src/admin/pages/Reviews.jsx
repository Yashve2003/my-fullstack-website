import { useEffect, useMemo, useState } from "react";

function Reviews() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [search, setSearch] = useState("");
    const [ratingFilter, setRatingFilter] = useState("all");
    const [purchaseFilter, setPurchaseFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");

    async function fetchReviews() {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in as admin.");
            }

            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/reviews/admin/all",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not load reviews."
                );
            }

            setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchReviews();
    }, []);

    const money = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    function formatDate(date) {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    const averageRating = reviews.length
        ? reviews.reduce(
            (total, review) => total + Number(review.rating || 0),
            0
        ) / reviews.length
        : 0;

    const verifiedReviews = reviews.filter(
        (review) => review.verifiedPurchase
    ).length;

    const ratingCounts = {
        5: reviews.filter((review) => Number(review.rating) === 5).length,
        4: reviews.filter((review) => Number(review.rating) === 4).length,
        3: reviews.filter((review) => Number(review.rating) === 3).length,
        2: reviews.filter((review) => Number(review.rating) === 2).length,
        1: reviews.filter((review) => Number(review.rating) === 1).length
    };

    const filteredReviews = useMemo(() => {
        const searchText = search.trim().toLowerCase();

        return [...reviews]
            .filter((review) => {
                const customerName = review.user?.name || "";
                const customerEmail = review.user?.email || "";
                const productName = review.product?.name || "";
                const comment = review.comment || "";

                const matchesSearch =
                    !searchText ||
                    customerName.toLowerCase().includes(searchText) ||
                    customerEmail.toLowerCase().includes(searchText) ||
                    productName.toLowerCase().includes(searchText) ||
                    comment.toLowerCase().includes(searchText);

                const matchesRating =
                    ratingFilter === "all" ||
                    Number(review.rating) === Number(ratingFilter);

                const matchesPurchase =
                    purchaseFilter === "all" ||
                    (purchaseFilter === "verified" && review.verifiedPurchase) ||
                    (purchaseFilter === "unverified" && !review.verifiedPurchase);

                return matchesSearch && matchesRating && matchesPurchase;
            })
            .sort((a, b) => {
                if (sortBy === "newest") {
                    return new Date(b.createdAt || 0) -
                        new Date(a.createdAt || 0);
                }

                if (sortBy === "oldest") {
                    return new Date(a.createdAt || 0) -
                        new Date(b.createdAt || 0);
                }

                if (sortBy === "highest") {
                    return Number(b.rating || 0) -
                        Number(a.rating || 0);
                }

                if (sortBy === "lowest") {
                    return Number(a.rating || 0) -
                        Number(b.rating || 0);
                }

                return 0;
            });
    }, [reviews, search, ratingFilter, purchaseFilter, sortBy]);

    async function handleDeleteReview(reviewId) {
        const confirmed = window.confirm(
            "Are you sure you want to permanently delete this customer review?"
        );

        if (!confirmed) return;

        try {
            setError("");
            setMessage("");

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in as admin.");
            }

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/reviews/admin/${reviewId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not delete review."
                );
            }

            setReviews((previousReviews) =>
                previousReviews.filter(
                    (review) => review._id !== reviewId
                )
            );

            setMessage("Review deleted successfully.");

        } catch (err) {
            setError(err.message);
        }
    }

    function clearFilters() {
        setSearch("");
        setRatingFilter("all");
        setPurchaseFilter("all");
        setSortBy("newest");
    }

    return (
        <div className="reviews-page">

            {/* PAGE HEADING */}
            <div className="reviews-page-heading">
                <div>
                    <h1>Review Management</h1>
                    <p>
                        Monitor customer feedback and manage product reviews.
                    </p>
                </div>

                <button
                    className="reviews-refresh-button"
                    onClick={fetchReviews}
                    disabled={loading}
                >
                    {loading ? "Loading..." : "↻ Refresh Reviews"}
                </button>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {message && (
                <p className="reviews-success-message">{message}</p>
            )}

            {/* REVIEW STATISTICS */}
            <div className="reviews-stats-grid">

                <div className="reviews-stat-card">
                    <p>Total Reviews</p>
                    <h2>{loading ? "..." : reviews.length}</h2>
                    <span>All customer reviews</span>
                </div>

                <div className="reviews-stat-card">
                    <p>Average Rating</p>
                    <h2>
                        {loading ? "..." : averageRating.toFixed(1)}
                        {!loading && <span className="reviews-stat-star"> ★</span>}
                    </h2>
                    <span>Out of 5 stars</span>
                </div>

                <div className="reviews-stat-card">
                    <p>Verified Purchases</p>
                    <h2>{loading ? "..." : verifiedReviews}</h2>
                    <span>Reviews from delivered purchases</span>
                </div>

                <div className="reviews-stat-card">
                    <p>Five-Star Reviews</p>
                    <h2>{loading ? "..." : ratingCounts[5]}</h2>
                    <span>Highest customer ratings</span>
                </div>

            </div>

            {/* RATING BREAKDOWN */}
            <div className="reviews-rating-section">
                <h2>Rating Breakdown</h2>
                <p>Customer ratings across all products.</p>

                <div className="reviews-rating-breakdown">
                    {[5, 4, 3, 2, 1].map((rating) => {
                        const count = ratingCounts[rating];

                        const percentage = reviews.length
                            ? (count / reviews.length) * 100
                            : 0;

                        return (
                            <div
                                className="reviews-rating-row"
                                key={rating}
                            >
                                <span>{rating} ★</span>

                                <div className="reviews-rating-track">
                                    <div
                                        className="reviews-rating-fill"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>

                                <strong>{count}</strong>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* FILTERS AND REVIEW LIST */}
            <div className="reviews-list-section">

                <div className="reviews-list-heading">
                    <div>
                        <h2>All Customer Reviews</h2>
                        <p>
                            Showing {filteredReviews.length} of{" "}
                            {reviews.length} reviews.
                        </p>
                    </div>
                </div>

                <div className="reviews-toolbar">

                    <input
                        type="text"
                        placeholder="Search customer, product or comment..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select
                        value={ratingFilter}
                        onChange={(e) => setRatingFilter(e.target.value)}
                    >
                        <option value="all">All Ratings</option>
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                    </select>

                    <select
                        value={purchaseFilter}
                        onChange={(e) => setPurchaseFilter(e.target.value)}
                    >
                        <option value="all">All Purchases</option>
                        <option value="verified">Verified Purchase</option>
                        <option value="unverified">Not Verified</option>
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="highest">Highest Rating</option>
                        <option value="lowest">Lowest Rating</option>
                    </select>

                </div>

                {loading ? (
                    <p>Loading customer reviews...</p>
                ) : filteredReviews.length === 0 ? (
                    <div className="reviews-empty-state">
                        <h3>
                            {reviews.length === 0
                                ? "No reviews yet"
                                : "No matching reviews"}
                        </h3>

                        <p>
                            {reviews.length === 0
                                ? "Customer reviews will appear here."
                                : "Try changing your search or filters."}
                        </p>

                        {reviews.length > 0 && (
                            <button onClick={clearFilters}>
                                Clear Filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="reviews-list">

                        {filteredReviews.map((review) => (
                            <div
                                className="admin-review-card"
                                key={review._id}
                            >

                                <div className="admin-review-top">

                                    <div className="admin-review-customer">
                                        <div className="admin-review-avatar">
                                            {(review.user?.name || "C")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <strong>
                                                {review.user?.name || "Customer"}
                                            </strong>

                                            <span>
                                                {review.user?.email || "Email unavailable"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="admin-review-actions">
                                        <span className="admin-review-date">
                                            {formatDate(review.createdAt)}
                                        </span>

                                        <button
                                            className="admin-review-delete"
                                            onClick={() =>
                                                handleDeleteReview(review._id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </div>

                                </div>

                                <div className="admin-review-product">
                                    <span>Product</span>
                                    <strong>
                                        {review.product?.name || "Product unavailable"}
                                    </strong>
                                </div>

                                <div className="admin-review-rating">
                                    <span className="admin-review-stars">
                                        {"★".repeat(
                                            Math.max(
                                                0,
                                                Math.min(5, Number(review.rating || 0))
                                            )
                                        )}
                                        {"☆".repeat(
                                            5 - Math.max(
                                                0,
                                                Math.min(5, Number(review.rating || 0))
                                            )
                                        )}
                                    </span>

                                    <strong>
                                        {Number(review.rating || 0)} / 5
                                    </strong>

                                    {review.verifiedPurchase && (
                                        <span className="admin-verified-badge">
                                            ✓ Verified Purchase
                                        </span>
                                    )}
                                </div>

                                <p className="admin-review-comment">
                                    {review.comment}
                                </p>

                            </div>
                        ))}

                    </div>
                )}

            </div>

        </div>
    );
}

export default Reviews;