
import { Link, useLocation, useNavigate } from "react-router-dom";

function OrderConfirmation() {
    const location = useLocation();
    const navigate = useNavigate();

    const order = location.state?.order;

    if (!order) {
        return (
            <main className="confirmation-page">
                <div className="confirmation-card">
                    <h2>Order information not found</h2>
                    <p>Please check your order history.</p>
                    <Link
                        to="/my-orders"
                        className="confirmation-primary-button"
                    >
                        View My Orders
                    </Link>
                </div>
            </main>
        );
    }

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatPrice = (amount) =>
        Number(amount || 0).toLocaleString("en-IN");

    const address = order.shippingAddress || {};
    const items = order.items || [];

    // Calculate fallback subtotal for older orders
    const calculatedSubtotal = items.reduce(
        (sum, item) =>
            sum +
            Number(item.originalPrice ?? item.price) *
            Number(item.quantity),
        0
    );

    const subtotal =
        Number(order.subtotal) > 0
            ? Number(order.subtotal)
            : calculatedSubtotal;

    const productDiscount = Number(order.productDiscount || 0);
    const couponDiscount = Number(order.couponDiscount || 0);

    const totalDiscount = Number(
        order.totalDiscount ??
        productDiscount + couponDiscount
    );

    return (
        <main className="confirmation-page">
            <div className="confirmation-container">

                <div className="confirmation-success-icon">✓</div>

                <h1>Order Placed Successfully!</h1>

                <p className="confirmation-subtitle">
                    Thank you for shopping with MY STORE.
                    Your order has been received.
                </p>

                <section className="confirmation-card">

                    <div className="confirmation-order-header">
                        <div>
                            <span>Order Number</span>
                            <strong>#{order._id}</strong>
                        </div>

                        <span className="confirmation-status">
                            {order.status || "Pending"}
                        </span>
                    </div>

                    <div className="confirmation-info-grid">
                        <div>
                            <span>Order Date</span>
                            <strong>{formatDate(order.createdAt)}</strong>
                        </div>

                        <div>
                            <span>Payment Method</span>
                            <strong>
                                {order.paymentMethod === "COD"
                                    ? "Cash on Delivery"
                                    : order.paymentMethod}
                            </strong>
                        </div>
                    </div>

                    <div className="confirmation-divider" />

                    <h2>Delivery Address</h2>

                    <div className="confirmation-address">
                        <strong>{address.name}</strong>
                        <p>{address.phone}</p>
                        <p>{address.email}</p>
                        <p>{address.address}</p>
                        <p>
                            {address.city}, {address.state} - {address.pincode}
                        </p>
                    </div>

                    <div className="confirmation-divider" />

                    <h2>Order Summary</h2>

                    <div className="confirmation-items">
                        {items.map((item, index) => {
                            const originalPrice = Number(
                                item.originalPrice ?? item.price
                            );

                            const sellingPrice = Number(item.price);
                            const quantity = Number(item.quantity);

                            return (
                                <div
                                    className="confirmation-item"
                                    key={item._id || index}
                                >
                                    <div>
                                        <strong>{item.name}</strong>
                                        <p>Quantity: {quantity}</p>

                                        {originalPrice > sellingPrice && (
                                            <p className="confirmation-old-price">
                                                Original: ₹{formatPrice(
                                                    originalPrice * quantity
                                                )}
                                            </p>
                                        )}
                                    </div>

                                    <strong>
                                        ₹{formatPrice(
                                            sellingPrice * quantity
                                        )}
                                    </strong>
                                </div>
                            );
                        })}
                    </div>

                    <div className="confirmation-divider" />

                    {/* DISCOUNT BREAKDOWN */}
                    <div className="confirmation-price-breakdown">

                        <div className="confirmation-price-row">
                            <span>Original Subtotal</span>
                            <strong>₹{formatPrice(subtotal)}</strong>
                        </div>

                        {productDiscount > 0 && (
                            <div className="confirmation-price-row">
                                <span>Product Discount</span>
                                <strong className="confirmation-saving">
                                    -₹{formatPrice(productDiscount)}
                                </strong>
                            </div>
                        )}

                        {order.couponCode && (
                            <div className="confirmation-coupon-code">
                                🎟️ Coupon Applied: <strong>
                                    {order.couponCode}
                                </strong>
                            </div>
                        )}

                        {couponDiscount > 0 && (
                            <div className="confirmation-price-row">
                                <span>Coupon Discount</span>
                                <strong className="confirmation-saving">
                                    -₹{formatPrice(couponDiscount)}
                                </strong>
                            </div>
                        )}

                        {totalDiscount > 0 && (
                            <div className="confirmation-savings">
                                🎉 You saved ₹{formatPrice(totalDiscount)}!
                            </div>
                        )}

                        <div className="confirmation-total">
                            <span>Final Amount</span>
                            <strong>
                                ₹{formatPrice(order.totalAmount)}
                            </strong>
                        </div>

                    </div>

                </section>

                <div className="confirmation-actions">
                    <button
                        type="button"
                        className="confirmation-primary-button"
                        onClick={() => navigate(`/my-orders/${order._id}`)}
                    >
                        View Order Details
                    </button>

                    <Link
                        to="/"
                        className="confirmation-secondary-button"
                    >
                        Continue Shopping
                    </Link>
                </div>

                <p className="confirmation-footer">
                    Thank you for choosing MY STORE ❤️
                </p>

            </div>
        </main>
    );
}

export default OrderConfirmation;
