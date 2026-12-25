
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

function OrderDetails() {
    const { id } = useParams();

    const [order, setOrder] = useState(null);
    const [status, setStatus] = useState("Pending");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const statuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    const trackingSteps = [
        {
            status: "Pending",
            title: "Order Placed",
            description: "Your order has been received."
        },
        {
            status: "Processing",
            title: "Processing",
            description: "Your order is being prepared."
        },
        {
            status: "Shipped",
            title: "Shipped",
            description: "Your order is on its way."
        },
        {
            status: "Delivered",
            title: "Delivered",
            description: "Your order has been delivered."
        }
    ];

    const money = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    function formatDate(date) {
        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata"
        });
    }

    function getTrackingIndex(currentStatus) {
        return trackingSteps.findIndex(
            (step) => step.status === currentStatus
        );
    }

    function getStatusDate(currentOrder, targetStatus) {
        const history = Array.isArray(currentOrder.statusHistory)
            ? currentOrder.statusHistory
            : [];

        const historyEntry = history.find(
            (entry) => entry.status === targetStatus
        );

        // Fallback for older orders that don't have statusHistory.
        if (!historyEntry && targetStatus === "Pending") {
            return currentOrder.createdAt;
        }

        return historyEntry?.changedAt || null;
    }

    useEffect(() => {
        async function fetchOrder() {
            try {
                setLoading(true);

                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in as admin.");
                }

                const response = await fetch(
                    `https://my-fullstack-website-039q.onrender.com/api/orders/${id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load order."
                    );
                }

                setOrder(data);
                setStatus(data.status || "Pending");
                setError("");

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchOrder();
    }, [id]);

    async function updateStatus() {
        try {
            setSaving(true);
            setError("");
            setMessage("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/orders/${id}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not update order status."
                );
            }

            setOrder(data.order);
            setStatus(data.order.status);
            setMessage("Order status updated successfully!");

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="order-details-page">
                <p>Loading order details...</p>
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="order-details-page">
                <Link to="/admin/orders" className="order-details-back">
                    ← Back to Orders
                </Link>
                <p className="dashboard-error">{error}</p>
            </div>
        );
    }

    if (!order) return null;

    const shipping = order.shippingAddress || {};
    const activityHistory = Array.isArray(order.statusHistory)
    ? [...order.statusHistory].sort(
        (a, b) => new Date(a.changedAt) - new Date(b.changedAt)
    )
    : [];

const activityLabels = {
    Pending: "Order Placed",
    Processing: "Order Processing",
    Shipped: "Order Shipped",
    Delivered: "Order Delivered",
    Cancelled: "Order Cancelled"
};
    const isCancelled = order.status === "Cancelled";
    const currentStep = getTrackingIndex(order.status);
// ORDER DISCOUNT SUMMARY
const calculatedSubtotal = (order.items || []).reduce(
    (total, item) =>
        total +
        Number(item.originalPrice ?? item.price ?? 0) *
        Number(item.quantity || 0),
    0
);

const originalSubtotal =
    Number(order.subtotal) > 0
        ? Number(order.subtotal)
        : calculatedSubtotal;

const productDiscountAmount = Number(order.productDiscount || 0);
const couponDiscountAmount = Number(order.couponDiscount || 0);

const totalSavings = Number(
    order.totalDiscount ??
    productDiscountAmount + couponDiscountAmount
);
    return (
        <div className="order-details-page">

            <Link to="/admin/orders" className="order-details-back">
                ← Back to Orders
            </Link>

            <div className="order-details-heading">
                <div>
                    <h1>Order Details</h1>
                    <p>
                        Order #{order._id.slice(-8).toUpperCase()}
                    </p>
                </div>

                <span
                    className={`customer-status ${String(order.status || "Pending").toLowerCase()}`}
                >
                    {order.status || "Pending"}
                </span>
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {message && (
                <p className="order-update-success">{message}</p>
            )}

            <div className="order-details-grid">

                <section className="order-details-card">
                    <h2>Customer Information</h2>

                    <div className="order-detail-row">
                        <span>Customer Name</span>
                        <strong>{order.user?.name || shipping.name || "—"}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Email Address</span>
                        <strong>{order.user?.email || shipping.email || "—"}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Phone Number</span>
                        <strong>{shipping.phone || "—"}</strong>
                    </div>
                </section>

                <section className="order-details-card">
                    <h2>Order Information</h2>

                    <div className="order-detail-row">
                        <span>Order ID</span>
                        <strong>{order._id}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Order Date</span>
                        <strong>{formatDate(order.createdAt)}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Payment Method</span>
                        <strong>{order.paymentMethod || "COD"}</strong>
                    </div>

                    <div className="order-detail-row">
                        <span>Total Amount</span>
                        <strong className="order-detail-total">
                            {money(order.totalAmount)}
                        </strong>
                    </div>
                </section>

            </div>

            {/* ORDER TRACKING TIMELINE */}
            <section className="order-details-card admin-tracking-card">

                <h2>Order Tracking Timeline</h2>
                <p className="admin-tracking-subtitle">
                    Complete history of this order's status changes.
                </p>

                {isCancelled ? (
                    <div className="order-cancelled-message">
                        <strong>Order Cancelled</strong>
                        <p>This order has been cancelled.</p>
                        <span className="tracking-step-time">
                            {formatDate(
                                getStatusDate(order, "Cancelled")
                            )}
                        </span>
                    </div>
                ) : (
                    <div className="order-tracking-timeline">

                        {trackingSteps.map((step, index) => {
                            const completed = index <= currentStep;
                            const active = index === currentStep;

                            const statusDate = getStatusDate(
                                order,
                                step.status
                            );

                            return (
                                <div
                                    className={`tracking-step ${completed ? "completed" : ""} ${active ? "active" : ""}`}
                                    key={step.status}
                                >
                                    <div className="tracking-step-marker">
                                        {completed ? "✓" : index + 1}
                                    </div>

                                    <div className="tracking-step-content">
                                        <strong>{step.title}</strong>
                                        <p>{step.description}</p>

                                        <span className="tracking-step-time">
                                            {statusDate
                                                ? formatDate(statusDate)
                                                : "Awaiting update"}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

            </section>
{/* ORDER ACTIVITY HISTORY */}
<section className="order-details-card order-activity-card">
    <div className="order-section-heading">
        <div>
            <h2>Order Activity History</h2>
            <p>Complete record of all order status changes.</p>
        </div>
    </div>

    {activityHistory.length === 0 ? (
        <p className="order-activity-empty">
            No activity history available.
        </p>
    ) : (
        <div className="order-activity-list">
            {activityHistory.map((activity, index) => (
                <div
                    className="order-activity-item"
                    key={`${activity.status}-${activity.changedAt}-${index}`}
                >
                    <div className="order-activity-marker">✓</div>

                    <div className="order-activity-content">
                        <strong>
                            {activityLabels[activity.status] || activity.status}
                        </strong>
                        <span>{formatDate(activity.changedAt)}</span>
                    </div>
                </div>
            ))}
        </div>
    )}
</section>
            <section className="order-details-card order-products-card">
                <h2>Purchased Products</h2>

                <div className="order-products-table-wrapper">
                    <table className="order-products-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Price</th>
                                <th>Quantity</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>

                        <tbody>
                            {order.items?.map((item, index) => (
                                <tr key={item._id || index}>
                                    <td>{item.name}</td>
                                    <td>{money(item.price)}</td>
                                    <td>{item.quantity}</td>
                                    <td>
                                        {money(
                                            Number(item.price || 0) *
                                            Number(item.quantity || 0)
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
{(productDiscountAmount > 0 || couponDiscountAmount > 0) && (
    <div className="order-discount-breakdown">

        <div>
            <span>Original Subtotal</span>
            <strong>{money(originalSubtotal)}</strong>
        </div>

        {productDiscountAmount > 0 && (
            <div>
                <span>Product Discount</span>
                <strong className="order-saving-amount">
                    − {money(productDiscountAmount)}
                </strong>
            </div>
        )}

        {order.couponCode && (
            <div>
                <span>Coupon Applied</span>
                <strong className="order-coupon-code">
                    {order.couponCode}
                </strong>
            </div>
        )}

        {couponDiscountAmount > 0 && (
            <div>
                <span>Coupon Discount</span>
                <strong className="order-saving-amount">
                    − {money(couponDiscountAmount)}
                </strong>
            </div>
        )}

        <div className="order-total-savings">
            <span>Total Savings</span>
            <strong>{money(totalSavings)}</strong>
        </div>

    </div>
)}
                <div className="order-grand-total">
                    <span>Grand Total</span>
                    <strong>{money(order.totalAmount)}</strong>
                </div>
            </section>

            <section className="order-details-card">
                <h2>Shipping Address</h2>

                <div className="order-shipping-address">
                    <strong>{shipping.name || "—"}</strong>
                    <p>{shipping.address || "—"}</p>
                    <p>
                        {[shipping.city, shipping.state, shipping.pincode]
                            .filter(Boolean)
                            .join(", ")}
                    </p>
                    <p>Phone: {shipping.phone || "—"}</p>
                    <p>Email: {shipping.email || "—"}</p>
                </div>
            </section>

            <section className="order-details-card order-status-section">
                <h2>Manage Order Status</h2>
                <p>Update the current delivery status of this order.</p>

                <div className="order-status-controls">
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setMessage("");
                        }}
                        disabled={saving}
                    >
                        {statuses.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>

                    <button
                        onClick={updateStatus}
                        disabled={saving || status === order.status}
                    >
                        {saving ? "Saving..." : "Save Status"}
                    </button>
                </div>
            </section>

        </div>
    );
}

export default OrderDetails;
