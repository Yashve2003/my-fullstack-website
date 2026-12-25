
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import "../App.css";

function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { cart, setCart } = useCart();

    const [product, setProduct] = useState(null);

    // PRODUCT SALE PRICE
const originalProductPrice = Number(product?.price || 0);

const productDiscountPercentage = Math.min(
    100,
    Math.max(0, Number(product?.discountPercentage || 0))
);

const productSalePrice = Math.round(
    (originalProductPrice *
        (1 - productDiscountPercentage / 100) +
        Number.EPSILON) * 100
) / 100;

    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [addedToCart, setAddedToCart] = useState(false);

    // Review states
    const [reviews, setReviews] = useState([]);
    const [averageRating, setAverageRating] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);
    const [reviewError, setReviewError] = useState("");
    const [editingReviewId, setEditingReviewId] = useState(null);

    const token = localStorage.getItem("token");

    let currentUser = null;
    try {
        currentUser = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        currentUser = null;
    }

    // Load product
    useEffect(() => {
        async function fetchProduct() {
            try {
                const response = await fetch("https://my-fullstack-website-039q.onrender.com/api/products");

                if (!response.ok) {
                    throw new Error("Could not load product.");
                }

                const products = await response.json();
                const foundProduct = products.find((item) => item._id === id);

                if (!foundProduct) {
                    throw new Error("Product not found.");
                }

                setProduct(foundProduct);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchProduct();
    }, [id]);

    // Load product reviews
    async function fetchReviews() {
        try {
            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/reviews/${id}`
            );

            if (!response.ok) {
                throw new Error("Could not load reviews.");
            }

            const data = await response.json();

            setReviews(data.reviews || []);
            setAverageRating(data.averageRating || 0);
            setTotalReviews(data.totalReviews || 0);
        } catch (err) {
            console.error("Review loading error:", err);
        }
    }

    useEffect(() => {
        fetchReviews();
    }, [id]);

    // Add or update a review
    async function handleSubmitReview(event) {
        event.preventDefault();

        if (!token) {
            alert("Please log in to submit a review.");
            navigate("/login");
            return;
        }

        if (!reviewComment.trim()) {
            setReviewError("Please write your review.");
            return;
        }

        setReviewLoading(true);
        setReviewError("");

        try {
            const url = editingReviewId
                ? `https://my-fullstack-website-039q.onrender.com/api/reviews/${editingReviewId}`
                : `https://my-fullstack-website-039q.onrender.com/api/reviews/${id}`;

            const response = await fetch(url, {
                method: editingReviewId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    rating: reviewRating,
                    comment: reviewComment,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not submit review.");
            }

            alert(data.message);

            setReviewComment("");
            setReviewRating(5);
            setEditingReviewId(null);

            await fetchReviews();
        } catch (err) {
            setReviewError(err.message);
        } finally {
            setReviewLoading(false);
        }
    }

    // Edit your review
    function handleEditReview(review) {
        setEditingReviewId(review._id);
        setReviewRating(review.rating);
        setReviewComment(review.comment);

        document.getElementById("review-form")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });
    }

    // Cancel editing
    function handleCancelEdit() {
        setEditingReviewId(null);
        setReviewRating(5);
        setReviewComment("");
        setReviewError("");
    }

    // Delete your review
    async function handleDeleteReview(reviewId) {
        if (!window.confirm("Are you sure you want to delete this review?")) {
            return;
        }

        try {
            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/reviews/${reviewId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not delete review.");
            }

            alert(data.message);

            if (editingReviewId === reviewId) {
                handleCancelEdit();
            }

            await fetchReviews();
        } catch (err) {
            alert(err.message);
        }
    }

   function handleAddToCart() {
    if (!product || product.stock <= 0) {
        return;
    }

    const existingItem = cart.find(
        (item) => item._id === product._id
    );

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (currentQuantity + quantity > product.stock) {
        alert("You have reached the available stock limit.");
        return;
    }

    if (existingItem) {
        setCart((currentCart) =>
            currentCart.map((item) =>
                item._id === product._id
                    ? {
                        ...item,
                        price: productSalePrice,
                        originalPrice: originalProductPrice,
                        discountPercentage: productDiscountPercentage,
                        quantity: item.quantity + quantity
                    }
                    : item
            )
        );
    } else {
        setCart((currentCart) => [
            ...currentCart,
            {
                ...product,
                price: productSalePrice,
                originalPrice: originalProductPrice,
                discountPercentage: productDiscountPercentage,
                quantity
            }
        ]);
    }

    setAddedToCart(true);
}

    function handleViewCart() {
        navigate("/", { state: { openCart: true } });
    }

    if (loading) {
        return (
            <div className="product-details-page">
                <h2>Loading product...</h2>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="product-details-page">
                <h2>{error || "Product not found."}</h2>
                <Link to="/">Back to Shopping</Link>
            </div>
        );
    }

    return (
        <main className="product-details-page">
            <div className="product-details-container">

                <Link to="/" className="product-back-link">
                    ← Back to Shopping
                </Link>

                <div className="product-details-card">

                    <div className="product-details-image">
                        <img
                            src={
                                product.image ||
                                "https://placehold.co/600x600?text=Product"
                            }
                            alt={product.name}
                            onError={(event) => {
                                event.currentTarget.src =
                                    "https://placehold.co/600x600?text=Product";
                            }}
                        />
                    </div>

                    <div className="product-details-info">

                        <p className="product-details-category">
                            {product.category}
                        </p>

                        <h1>{product.name}</h1>

                  <div className="product-details-price-wrapper">

    {productDiscountPercentage > 0 ? (
        <>
            <span className="product-original-price">
                ₹{originalProductPrice.toLocaleString("en-IN")}
            </span>

            <h2 className="product-details-price product-sale-price">
                ₹{productSalePrice.toLocaleString("en-IN")}
            </h2>

            <span className="product-discount-badge">
                {productDiscountPercentage}% OFF
            </span>
        </>
    ) : (
        <h2 className="product-details-price">
            ₹{originalProductPrice.toLocaleString("en-IN")}
        </h2>
    )}

</div>

                        <div className="product-details-stock">
                            {product.stock > 0
                                ? `✓ In Stock (${product.stock} available)`
                                : "Out of Stock"}
                        </div>

                        <div className="product-details-description">
                            <h3>Product Description</h3>
                            <p>
                                {product.description || "No description available."}
                            </p>
                        </div>

                        {product.stock > 0 && (
                            <div className="product-details-quantity">
                                <span>Quantity</span>

                                <div className="quantity-selector">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQuantity((value) =>
                                                Math.max(1, value - 1)
                                            );
                                            setAddedToCart(false);
                                        }}
                                        disabled={quantity <= 1}
                                    >
                                        −
                                    </button>

                                    <strong>{quantity}</strong>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQuantity((value) =>
                                                Math.min(product.stock, value + 1)
                                            );
                                            setAddedToCart(false);
                                        }}
                                        disabled={quantity >= product.stock}
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        )}

                        {addedToCart && (
                            <div className="product-added-message">
                                <span>✓</span>
                                <div>
                                    <strong>Added to cart successfully!</strong>
                                    <p>
                                        {quantity} × {product.name} added to your cart.
                                    </p>
                                </div>
                            </div>
                        )}

                        <button
                            type="button"
                            className="product-details-add-button"
                            onClick={handleAddToCart}
                            disabled={product.stock <= 0}
                        >
                            {product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                        </button>

                        {addedToCart && (
                            <button
                                type="button"
                                className="product-view-cart-button"
                                onClick={handleViewCart}
                            >
                                View Cart
                            </button>
                        )}

                        <button
                            type="button"
                            className="product-details-continue-button"
                            onClick={() => navigate("/")}
                        >
                            Continue Shopping
                        </button>

                    </div>
                </div>

                {/* PRODUCT REVIEWS */}
                <section className="product-reviews-section">
                    <h2>Customer Reviews ⭐</h2>

                    <div className="review-summary">
                        <h3>
                            {averageRating.toFixed(1)} / 5 ⭐
                        </h3>
                        <p>{totalReviews} customer reviews</p>
                    </div>

                    {/* REVIEW FORM */}
                    <div className="review-form-container" id="review-form">
                        <h3>
                            {editingReviewId ? "Edit Your Review" : "Write a Review"}
                        </h3>

                        {!token ? (
                            <p>
                                Please <Link to="/login">log in</Link> to write a review.
                            </p>
                        ) : (
                            <form onSubmit={handleSubmitReview}>
                                <label>Your Rating</label>

                                <div className="review-star-selector">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            className={
                                                star <= reviewRating
                                                    ? "review-star selected"
                                                    : "review-star"
                                            }
                                            onClick={() => setReviewRating(star)}
                                            aria-label={`Rate ${star} stars`}
                                        >
                                            ★
                                        </button>
                                    ))}
                                </div>

                                <label htmlFor="review-comment">
                                    Your Review
                                </label>

                                <textarea
                                    id="review-comment"
                                    value={reviewComment}
                                    onChange={(event) =>
                                        setReviewComment(event.target.value)
                                    }
                                    placeholder="Share your experience with this product..."
                                    maxLength={1000}
                                    rows={4}
                                    required
                                />

                                <p className="review-character-count">
                                    {reviewComment.length}/1000 characters
                                </p>

                                {reviewError && (
                                    <p className="review-error">{reviewError}</p>
                                )}

                                <button
                                    type="submit"
                                    className="review-submit-button"
                                    disabled={reviewLoading}
                                >
                                    {reviewLoading
                                        ? "Please wait..."
                                        : editingReviewId
                                            ? "Update Review"
                                            : "Submit Review"}
                                </button>

                                {editingReviewId && (
                                    <button
                                        type="button"
                                        className="review-cancel-button"
                                        onClick={handleCancelEdit}
                                    >
                                        Cancel
                                    </button>
                                )}
                            </form>
                        )}
                    </div>

                    {/* CUSTOMER REVIEW LIST */}
                    <div className="customer-reviews-list">
                        <h3>What Customers Say</h3>

                        {reviews.length === 0 ? (
                            <p className="no-reviews">
                                No reviews yet. Be the first to review this product!
                            </p>
                        ) : (
                            reviews.map((review) => {
                                const reviewUserId =
                                    review.user?._id?.toString();

                                const loggedInUserId =
                                    currentUser?._id?.toString() ||
                                    currentUser?.id?.toString();

                                const isOwner =
                                    loggedInUserId &&
                                    reviewUserId === loggedInUserId;

                                return (
                                    <div className="customer-review-card" key={review._id}>

                                        <div className="customer-review-header">
                                            <div className="customer-review-user">
                                                <strong>
                                                    {review.user?.name || "Customer"}
                                                </strong>

                                                {review.verifiedPurchase && (
                                                    <span className="verified-purchase-badge">
                                                        ✓ Verified Purchase
                                                    </span>
                                                )}
                                            </div>

                                            <span className="customer-review-stars">
                                                {"★".repeat(review.rating)}
                                                {"☆".repeat(5 - review.rating)}
                                            </span>
                                        </div>


                                        <p>{review.comment}</p>

                                        <small>
                                            {new Date(review.createdAt).toLocaleDateString("en-IN")}
                                        </small>

                                        {isOwner && (
                                            <div className="review-actions">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditReview(review)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteReview(review._id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>

            </div>
        </main>
    );
}

export default ProductDetails;
