import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingId, setUpdatingId] = useState(null);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [sortBy, setSortBy] = useState("newest");

    const statuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    async function fetchOrders() {
        try {
            setLoading(true);

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in again.");
            }

            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/orders",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const contentType = response.headers.get("content-type") || "";

            if (!contentType.includes("application/json")) {
                throw new Error(
                    "Backend returned HTML instead of JSON. Check the backend route and server."
                );
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load orders");
            }

            if (!Array.isArray(data)) {
                throw new Error("Invalid orders response from backend.");
            }

            setOrders(data);
            setError("");

        } catch (err) {
            console.error("Fetch orders error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchOrders();
    }, []);

    async function updateStatus(orderId, newStatus) {
        try {
            setUpdatingId(orderId);

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/orders/${orderId}/status`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Status update failed");
            }

            setOrders((currentOrders) =>
                currentOrders.map((order) =>
                    order._id === orderId ? data.order : order
                )
            );

        } catch (err) {
            alert(err.message);
        } finally {
            setUpdatingId(null);
        }
    }

    function formatDate(date) {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "—";
        }

        return parsedDate.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function money(amount) {
        return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
    }

    function getCustomerName(order) {
        return (
            order.shippingAddress?.name ||
            order.user?.name ||
            "Customer"
        );
    }

    function getOrderStatusClass(status) {
        return String(status || "Pending").toLowerCase();
    }

    // ORDER SUMMARY COUNTS
    const totalOrders = orders.length;

    const pendingOrders = orders.filter(
        (order) => order.status === "Pending"
    ).length;

    const processingOrders = orders.filter(
        (order) => order.status === "Processing"
    ).length;

    const shippedOrders = orders.filter(
        (order) => order.status === "Shipped"
    ).length;

    const deliveredOrders = orders.filter(
        (order) => order.status === "Delivered"
    ).length;

    const cancelledOrders = orders.filter(
        (order) => order.status === "Cancelled"
    ).length;

    // SEARCH, FILTER AND SORT
    const filteredOrders = [...orders]
        .filter((order) => {
            const customerName = getCustomerName(order);
            const email =
                order.shippingAddress?.email ||
                order.user?.email ||
                "";
            const phone = order.shippingAddress?.phone || "";

            const orderId = String(order._id || "").toLowerCase();

            const productNames = (order.items || [])
                .map((item) => item.name || "")
                .join(" ");

            const searchText = [
                customerName,
                email,
                phone,
                orderId,
                productNames
            ].join(" ").toLowerCase();

            return searchText.includes(search.toLowerCase().trim());
        })
        .filter((order) =>
            statusFilter === "All" || order.status === statusFilter
        )
        .sort((a, b) => {
            if (sortBy === "newest") {
                return new Date(b.createdAt) - new Date(a.createdAt);
            }

            if (sortBy === "oldest") {
                return new Date(a.createdAt) - new Date(b.createdAt);
            }

            if (sortBy === "highest") {
                return Number(b.totalAmount || 0) -
                    Number(a.totalAmount || 0);
            }

            if (sortBy === "lowest") {
                return Number(a.totalAmount || 0) -
                    Number(b.totalAmount || 0);
            }

            return 0;
        });

    if (loading) {
        return (
            <div className="admin-orders admin-orders-loading">
                <p>Loading orders...</p>
            </div>
        );
    }

    return (
        <div className="admin-orders">

            {/* PAGE HEADER */}

            <div className="admin-orders-header">
                <div>
                    <h1>Customer Orders</h1>
                    <p>Manage and track customer purchases.</p>
                </div>

                <button
                    onClick={fetchOrders}
                    className="orders-refresh"
                    disabled={loading}
                >
                    ↻ Refresh Orders
                </button>
            </div>

            {error && (
                <p className="admin-orders-error">{error}</p>
            )}

            {!error && (
                <>
                    {/* ORDER SUMMARY CARDS */}

                    <div className="admin-orders-summary">

                        <div className="admin-order-summary-card">
                            <p>Total Orders</p>
                            <h2>{totalOrders}</h2>
                            <span>All customer orders</span>
                        </div>

                        <div className="admin-order-summary-card">
                            <p>Pending</p>
                            <h2>{pendingOrders}</h2>
                            <span>Awaiting processing</span>
                        </div>

                        <div className="admin-order-summary-card">
                            <p>In Progress</p>
                            <h2>{processingOrders + shippedOrders}</h2>
                            <span>Processing and shipped</span>
                        </div>

                        <div className="admin-order-summary-card">
                            <p>Delivered</p>
                            <h2>{deliveredOrders}</h2>
                            <span>Successfully delivered</span>
                        </div>

                        <div className="admin-order-summary-card">
                            <p>Cancelled</p>
                            <h2>{cancelledOrders}</h2>
                            <span>Cancelled order records</span>
                        </div>

                    </div>

                    {/* SEARCH AND FILTERS */}

                    <div className="admin-orders-filter-card">

                        <div className="admin-orders-filter-heading">
                            <div>
                                <h2>All Orders</h2>
                                <p>
                                    Showing {filteredOrders.length} of {totalOrders} orders
                                </p>
                            </div>
                        </div>

                        <div className="admin-orders-toolbar">

                            <input
                                type="text"
                                placeholder="Search order ID, customer, email or product..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />

                            <select
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(event.target.value)
                                }
                            >
                                <option value="All">All Statuses</option>

                                {statuses.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={sortBy}
                                onChange={(event) =>
                                    setSortBy(event.target.value)
                                }
                            >
                                <option value="newest">Newest First</option>
                                <option value="oldest">Oldest First</option>
                                <option value="highest">Highest Amount</option>
                                <option value="lowest">Lowest Amount</option>
                            </select>

                        </div>

                    </div>

                    {/* ORDER LIST */}

                    {filteredOrders.length === 0 ? (
                        <div className="admin-no-orders">
                            <h2>No matching orders</h2>
                            <p>Try changing your search or filters.</p>

                            <button
                                type="button"
                                className="admin-orders-clear-button"
                                onClick={() => {
                                    setSearch("");
                                    setStatusFilter("All");
                                    setSortBy("newest");
                                }}
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        filteredOrders.map((order) => {

                            const address = order.shippingAddress || {};
                            const customerName = getCustomerName(order);

                            return (
                                <div
                                    className="admin-order-card"
                                    key={order._id}
                                >

                                    {/* ORDER HEADER */}

                                    <div className="admin-order-top">

                                        <div className="admin-order-heading-info">
                                            <h3>
                                                <Link
                                                    to={`/admin/orders/${order._id}`}
                                                    className="admin-order-id-link"
                                                >
                                                    Order #
                                                    {order._id.slice(-8).toUpperCase()}
                                                </Link>
                                            </h3>

                                            <p>
                                                Ordered on {formatDate(order.createdAt)}
                                            </p>
                                        </div>

                                        <div className="admin-order-header-right">

                                            <strong className="admin-order-total">
                                                {money(order.totalAmount)}
                                            </strong>

                                            <span
                                                className={`admin-order-status-badge admin-order-status-${getOrderStatusClass(order.status)}`}
                                            >
                                                {order.status || "Pending"}
                                            </span>

                                        </div>

                                    </div>

                                    {/* CUSTOMER INFORMATION */}

                                    <div className="admin-customer-info">

                                        <h4>Customer Information</h4>

                                        <div className="admin-customer-grid">

                                            <p>
                                                <span>Name</span>
                                                <strong>{customerName}</strong>
                                            </p>

                                            <p>
                                                <span>Email</span>
                                                <strong>
                                                    {address.email || order.user?.email || "N/A"}
                                                </strong>
                                            </p>

                                            <p>
                                                <span>Phone</span>
                                                <strong>{address.phone || "N/A"}</strong>
                                            </p>

                                            <p className="admin-customer-address">
                                                <span>Delivery Address</span>
                                                <strong>
                                                    {[
                                                        address.address,
                                                        address.city,
                                                        address.state,
                                                        address.pincode
                                                    ].filter(Boolean).join(", ") || "N/A"}
                                                </strong>
                                            </p>

                                        </div>

                                    </div>

                                    {/* PRODUCTS ORDERED */}

                                    <div className="admin-order-products">

                                        <h4>Products Ordered</h4>

                                        {(order.items || []).map((item, index) => (
                                            <div
                                                className="admin-order-product"
                                                key={`${order._id}-${index}`}
                                            >
                                                <span>
                                                    {item.name} × {item.quantity}
                                                </span>

                                                <strong>
                                                    {money(
                                                        Number(item.price || 0) *
                                                        Number(item.quantity || 0)
                                                    )}
                                                </strong>
                                            </div>
                                        ))}

                                    </div>

                                    {/* ORDER FOOTER */}

                                    <div className="admin-order-bottom">

                                        <div className="admin-order-payment">
                                            <span>Payment Method</span>
                                            <strong>
                                                {order.paymentMethod || "COD"}
                                            </strong>
                                        </div>

                                        <div className="admin-status-control">

                                            <label>Status</label>

                                            <select
                                                value={order.status || "Pending"}
                                                disabled={updatingId === order._id}
                                                onChange={(event) =>
                                                    updateStatus(
                                                        order._id,
                                                        event.target.value
                                                    )
                                                }
                                            >
                                                {statuses.map((status) => (
                                                    <option
                                                        key={status}
                                                        value={status}
                                                    >
                                                        {status}
                                                    </option>
                                                ))}
                                            </select>

                                            {updatingId === order._id && (
                                                <span>Saving...</span>
                                            )}

                                        </div>

                                    </div>

                                    {/* VIEW DETAILS */}

                                    <div className="admin-order-details-action">

                                        <Link
                                            to={`/admin/orders/${order._id}`}
                                            className="admin-view-order-btn"
                                        >
                                            View Order Details →
                                        </Link>

                                    </div>

                                </div>
                            );
                        })
                    )}
                </>
            )}

        </div>
    );
}

export default AdminOrders;