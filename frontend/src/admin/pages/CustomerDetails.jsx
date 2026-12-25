import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

function CustomerDetails() {
    const { id } = useParams();

    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [statusFilter, setStatusFilter] = useState("All");
    const [orderSearch, setOrderSearch] = useState("");
    const [sortBy, setSortBy] = useState("newest");

    useEffect(() => {
        async function fetchCustomer() {
            try {
                setLoading(true);
                setError("");

                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in as admin.");
                }

                const response = await fetch(
                    `https://my-fullstack-website-039q.onrender.com/api/auth/customers/${id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load customer details."
                    );
                }

                setCustomer(data);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchCustomer();
    }, [id]);

    const money = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        })}`;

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

    function getOrderDate(order) {
        if (!order.createdAt) return null;

        const date = new Date(order.createdAt);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const allOrders = Array.isArray(customer?.orders)
        ? customer.orders
        : [];

    // Cancelled orders remain in order history but are excluded
    // from customer purchase and spending calculations.
    const validOrders = allOrders.filter(
        (order) => order.status !== "Cancelled"
    );

    const totalOrders = validOrders.length;

    const totalSpent = validOrders.reduce(
        (sum, order) => sum + Number(order.totalAmount || 0),
        0
    );

    const averageOrderValue = totalOrders > 0
        ? totalSpent / totalOrders
        : 0;

    const totalDiscounts = validOrders.reduce((sum, order) => {
        const discount = order.totalDiscount ??
            (
                Number(order.productDiscount || 0) +
                Number(order.couponDiscount || 0)
            );

        return sum + Number(discount || 0);
    }, 0);

    const totalUnitsPurchased = validOrders.reduce(
        (sum, order) =>
            sum + (order.items || []).reduce(
                (itemSum, item) =>
                    itemSum + Number(item.quantity || 0),
                0
            ),
        0
    );

    const statusCounts = {
        Pending: allOrders.filter(
            (order) => order.status === "Pending"
        ).length,
        Processing: allOrders.filter(
            (order) => order.status === "Processing"
        ).length,
        Shipped: allOrders.filter(
            (order) => order.status === "Shipped"
        ).length,
        Delivered: allOrders.filter(
            (order) => order.status === "Delivered"
        ).length,
        Cancelled: allOrders.filter(
            (order) => order.status === "Cancelled"
        ).length
    };

    const firstOrderDate = allOrders.length
        ? allOrders
            .map(getOrderDate)
            .filter(Boolean)
            .sort((a, b) => a - b)[0]
        : null;

    const lastOrderDate = allOrders.length
        ? allOrders
            .map(getOrderDate)
            .filter(Boolean)
            .sort((a, b) => b - a)[0]
        : null;

    // Search, filter and sort customer orders.
    const filteredOrders = useMemo(() => {
        const searchText = orderSearch.trim().toLowerCase();

        return [...allOrders]
            .filter((order) => {
                const matchesStatus =
                    statusFilter === "All" ||
                    order.status === statusFilter;

                const itemNames = (order.items || [])
                    .map((item) => item.name || "")
                    .join(" ");

                const orderId = String(order._id || "");

                const matchesSearch =
                    !searchText ||
                    orderId.toLowerCase().includes(searchText) ||
                    itemNames.toLowerCase().includes(searchText);

                return matchesStatus && matchesSearch;
            })
            .sort((a, b) => {
                if (sortBy === "newest") {
                    return (
                        (getOrderDate(b)?.getTime() || 0) -
                        (getOrderDate(a)?.getTime() || 0)
                    );
                }

                if (sortBy === "oldest") {
                    return (
                        (getOrderDate(a)?.getTime() || 0) -
                        (getOrderDate(b)?.getTime() || 0)
                    );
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
    }, [allOrders, orderSearch, statusFilter, sortBy]);

    // Export all customer order records, including cancelled orders.
    function exportOrderHistory() {
        const headers = [
            "Order ID",
            "Order Date",
            "Status",
            "Payment Method",
            "Products",
            "Quantity",
            "Subtotal",
            "Product Discount",
            "Coupon Code",
            "Coupon Discount",
            "Total Discount",
            "Final Amount"
        ];

        const rows = allOrders.map((order) => {
            const items = order.items || [];

            return [
                order._id || "",
                formatDate(order.createdAt),
                order.status || "Pending",
                order.paymentMethod || "COD",
                items.map((item) =>
                    `${item.name || "Product"} x ${item.quantity || 0}`
                ).join(" | "),
                items.reduce(
                    (sum, item) => sum + Number(item.quantity || 0),
                    0
                ),
                Number(order.subtotal || 0),
                Number(order.productDiscount || 0),
                order.couponCode || "",
                Number(order.couponDiscount || 0),
                Number(
                    order.totalDiscount ??
                    (
                        Number(order.productDiscount || 0) +
                        Number(order.couponDiscount || 0)
                    )
                ),
                Number(order.totalAmount || 0)
            ];
        });

        const escapeCSV = (value) => {
            let text = String(value ?? "");

            if (/^[=+\-@]/.test(text)) {
                text = `'${text}`;
            }

            return `"${text.replace(/"/g, '""')}"`;
        };

        const csvContent =
            "\uFEFF" +
            [headers, ...rows]
                .map((row) => row.map(escapeCSV).join(","))
                .join("\r\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `customer-orders-${customer?._id || "report"}-${new Date()
            .toISOString()
            .slice(0, 10)}.csv`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }

    if (loading) {
        return (
            <div className="customer-details-page">
                <p>Loading customer details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="customer-details-page">
                <Link to="/admin/customers" className="customer-back-link">
                    ← Back to Customers
                </Link>
                <p className="dashboard-error">{error}</p>
            </div>
        );
    }

    if (!customer) return null;

    return (
        <div className="customer-details-page">

            <Link to="/admin/customers" className="customer-back-link">
                ← Back to Customers
            </Link>

            {/* PROFILE HEADING */}
            <div className="customer-details-heading">
                <div>
                    <h1>Customer Details</h1>
                    <p>Customer profile and purchase insights.</p>
                </div>

                <button
                    className="customer-history-export"
                    onClick={exportOrderHistory}
                    disabled={allOrders.length === 0}
                >
                    ↓ Export Order History
                </button>
            </div>

            {/* CUSTOMER PROFILE */}
            <div className="customer-profile-card">
                <div className="customer-profile-avatar">
                    {customer.name?.charAt(0).toUpperCase() || "C"}
                </div>

                <div className="customer-profile-info">
                    <h2>{customer.name}</h2>
                    <p>{customer.email}</p>
                    <span>
                        Customer since {formatDate(customer.createdAt)}
                    </span>
                </div>
            </div>

            {/* CUSTOMER INSIGHTS */}
            <div className="customer-insight-grid">

                <div className="customer-insight-card">
                    <p>Total Orders</p>
                    <h2>{totalOrders}</h2>
                    <span>Excluding cancelled orders</span>
                </div>

                <div className="customer-insight-card">
                    <p>Total Spending</p>
                    <h2>{money(totalSpent)}</h2>
                    <span>Final payable amount</span>
                </div>

                <div className="customer-insight-card">
                    <p>Average Order Value</p>
                    <h2>{money(averageOrderValue)}</h2>
                    <span>Per non-cancelled order</span>
                </div>

                <div className="customer-insight-card">
                    <p>Units Purchased</p>
                    <h2>{totalUnitsPurchased}</h2>
                    <span>Across non-cancelled orders</span>
                </div>

                <div className="customer-insight-card">
                    <p>Total Discounts</p>
                    <h2>{money(totalDiscounts)}</h2>
                    <span>Product and coupon discounts</span>
                </div>

                <div className="customer-insight-card">
                    <p>All Order Records</p>
                    <h2>{allOrders.length}</h2>
                    <span>Including cancelled orders</span>
                </div>

            </div>

            {/* ORDER STATUS SUMMARY */}
            <div className="customer-order-status-section">
                <div className="customer-section-heading">
                    <div>
                        <h2>Order Status Summary</h2>
                        <p>Breakdown of this customer's order records.</p>
                    </div>
                </div>

                <div className="customer-status-summary-grid">

                    {Object.entries(statusCounts).map(([status, count]) => (
                        <div
                            className="customer-status-summary-card"
                            key={status}
                        >
                            <span
                                className={`customer-status-pill customer-status-${status.toLowerCase()}`}
                            >
                                {status}
                            </span>
                            <strong>{count}</strong>
                        </div>
                    ))}

                </div>
            </div>

            {/* PURCHASE ACTIVITY */}
            <div className="customer-activity-card">
                <div>
                    <span>First Order</span>
                    <strong>{formatDate(firstOrderDate)}</strong>
                </div>

                <div>
                    <span>Most Recent Order</span>
                    <strong>{formatDate(lastOrderDate)}</strong>
                </div>

                <div>
                    <span>Registered</span>
                    <strong>{formatDate(customer.createdAt)}</strong>
                </div>
            </div>

            {/* ORDER HISTORY */}
            <div className="customer-order-history">

                <div className="customer-section-heading">
                    <div>
                        <h2>Order History</h2>
                        <p>
                            Showing {filteredOrders.length} of{" "}
                            {allOrders.length} order records.
                        </p>
                    </div>
                </div>

                {/* ORDER SEARCH AND FILTERS */}
                <div className="customer-order-toolbar">

                    <input
                        type="text"
                        placeholder="Search order ID or product..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="highest">Highest Amount</option>
                        <option value="lowest">Lowest Amount</option>
                    </select>

                </div>

                {/* ORDER CARDS */}
                {filteredOrders.length === 0 ? (
                    <div className="customer-no-orders">
                        <h3>No matching orders</h3>
                        <p>Try changing your search or status filter.</p>

                        <button
                            onClick={() => {
                                setOrderSearch("");
                                setStatusFilter("All");
                                setSortBy("newest");
                            }}
                        >
                            Clear Filters
                        </button>
                    </div>
                ) : (
                    <div className="customer-orders-list">

                        {filteredOrders.map((order) => {
                            const items = order.items || [];

                            const productDiscount = Number(
                                order.productDiscount || 0
                            );

                            const couponDiscount = Number(
                                order.couponDiscount || 0
                            );

                            const totalDiscount = Number(
                                order.totalDiscount ??
                                productDiscount + couponDiscount
                            );

                            return (
                                <div
                                    className="customer-order-card"
                                    key={order._id}
                                >

                                    {/* ORDER HEADER */}
                                    <div className="customer-order-card-top">
                                        <div>
                                            <span className="customer-order-label">
                                                Order ID
                                            </span>

                                            <strong>
                                                #{String(order._id || "")
                                                    .slice(-8)
                                                    .toUpperCase()}
                                            </strong>
                                        </div>

                                        <span
                                            className={`customer-status-pill customer-status-${String(
                                                order.status || "Pending"
                                            ).toLowerCase()}`}
                                        >
                                            {order.status || "Pending"}
                                        </span>
                                    </div>

                                    {/* ORDER INFORMATION */}
                                    <div className="customer-order-meta">
                                        <div>
                                            <span>Order Date</span>
                                            <strong>
                                                {formatDate(order.createdAt)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Payment Method</span>
                                            <strong>
                                                {order.paymentMethod || "COD"}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Products</span>
                                            <strong>{items.length}</strong>
                                        </div>

                                        <div>
                                            <span>Total Quantity</span>
                                            <strong>
                                                {items.reduce(
                                                    (sum, item) =>
                                                        sum + Number(item.quantity || 0),
                                                    0
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                    {/* PRODUCTS */}
                                    <div className="customer-order-products">
                                        <h4>Products</h4>

                                        {items.map((item, index) => {
                                            const price = Number(item.price || 0);
                                            const originalPrice = Number(
                                                item.originalPrice ?? item.price ?? 0
                                            );
                                            const quantity = Number(item.quantity || 0);

                                            return (
                                                <div
                                                    className="customer-order-product"
                                                    key={item._id || index}
                                                >
                                                    <span>
                                                        {item.name || "Product"} × {quantity}
                                                    </span>

                                                    <div className="customer-order-item-prices">
                                                        {originalPrice > price && (
                                                            <span className="customer-order-original-price">
                                                                {money(originalPrice * quantity)}
                                                            </span>
                                                        )}

                                                        <strong>
                                                            {money(price * quantity)}
                                                        </strong>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* DISCOUNT AND PAYMENT BREAKDOWN */}
                                    <div className="customer-order-financials">

                                        {Number(order.subtotal || 0) > 0 && (
                                            <div>
                                                <span>Original Subtotal</span>
                                                <strong>
                                                    {money(order.subtotal)}
                                                </strong>
                                            </div>
                                        )}

                                        {productDiscount > 0 && (
                                            <div>
                                                <span>Product Discount</span>
                                                <strong className="customer-discount-value">
                                                    − {money(productDiscount)}
                                                </strong>
                                            </div>
                                        )}

                                        {couponDiscount > 0 && (
                                            <div>
                                                <span>
                                                    Coupon Discount
                                                    {order.couponCode
                                                        ? ` (${order.couponCode})`
                                                        : ""}
                                                </span>
                                                <strong className="customer-discount-value">
                                                    − {money(couponDiscount)}
                                                </strong>
                                            </div>
                                        )}

                                        {totalDiscount > 0 && (
                                            <div>
                                                <span>Total Savings</span>
                                                <strong className="customer-discount-value">
                                                    {money(totalDiscount)}
                                                </strong>
                                            </div>
                                        )}

                                        <div className="customer-order-final-total">
                                            <span>Final Amount</span>
                                            <strong>
                                                {money(order.totalAmount)}
                                            </strong>
                                        </div>

                                    </div>

                                    {/* SHIPPING ADDRESS */}
                                    {order.shippingAddress && (
                                        <div className="customer-shipping">
                                            <h4>Shipping Address</h4>

                                            <p>
                                                {[
                                                    order.shippingAddress.name,
                                                    order.shippingAddress.phone,
                                                    order.shippingAddress.address,
                                                    order.shippingAddress.city,
                                                    order.shippingAddress.state,
                                                    order.shippingAddress.pincode
                                                ]
                                                    .filter(Boolean)
                                                    .join(", ")}
                                            </p>
                                        </div>
                                    )}

                                </div>
                            );
                        })}

                    </div>
                )}

            </div>

        </div>
    );
}

export default CustomerDetails;