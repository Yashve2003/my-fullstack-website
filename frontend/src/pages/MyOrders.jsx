
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { jsPDF } from "jspdf";


function MyOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [cancelMessage, setCancelMessage] = useState("");
    const [cancellingId, setCancellingId] = useState(null);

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

    useEffect(() => {
        async function fetchOrders() {
            try {
                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in to view your orders.");
                }

                const response = await fetch(
                    "https://my-fullstack-website-039q.onrender.com/api/orders/my-orders",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Could not load orders.");
                }

                setOrders(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchOrders();
    }, []);

    function formatDate(date) {
        if (!date) return "Date unavailable";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata"
        });
    }

    function formatDateTime(date) {
        if (!date) return "Time not recorded";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Time not recorded";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata"
        });
    }

    function getTrackingIndex(status) {
        return trackingSteps.findIndex(
            (step) => step.status === status
        );
    }

    function getStatusDate(order, status) {
        const history = Array.isArray(order.statusHistory)
            ? order.statusHistory
            : [];

        const historyEntry = history.find(
            (entry) => entry.status === status
        );

        if (!historyEntry && status === "Pending") {
            return order.createdAt;
        }

        return historyEntry?.changedAt || null;
    }

    function downloadInvoice(order) {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 16;
        const right = pageWidth - margin;
        const contentWidth = pageWidth - margin * 2;
        let y = 20;

        const money = (amount) =>
            `INR ${Number(amount || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`;

        const safeText = (value, fallback = "—") =>
            value === undefined || value === null || String(value).trim() === ""
                ? fallback
                : String(value);

        const ensureSpace = (height = 10) => {
            if (y + height > pageHeight - 18) {
                doc.addPage();
                y = 20;
            }
        };

        const drawSectionHeading = (heading) => {
            ensureSpace(16);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.setTextColor(30, 30, 47);
            doc.text(heading.toUpperCase(), margin, y);
            y += 3;
            doc.setDrawColor(0, 173, 181);
            doc.setLineWidth(0.6);
            doc.line(margin, y, right, y);
            y += 8;
        };

        const drawInfoBox = (x, top, width, title, lines) => {
            const lineHeight = 5.5;
            const boxHeight = 15 + lines.length * lineHeight + 5;
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(228, 233, 238);
            doc.roundedRect(x, top, width, boxHeight, 2, 2, "FD");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9);
            doc.setTextColor(0, 139, 145);
            doc.text(title.toUpperCase(), x + 5, top + 8);

            let lineY = top + 16;
            lines.forEach((line, index) => {
                doc.setFont("helvetica", index === 0 ? "bold" : "normal");
                doc.setFontSize(8.5);
                doc.setTextColor(55, 60, 70);
                const wrapped = doc.splitTextToSize(String(line), width - 10);
                doc.text(wrapped, x + 5, lineY);
                lineY += wrapped.length * 4.2 + 1;
            });
            return boxHeight;
        };

        const shipping = order.shippingAddress || {};
        const customerName = safeText(shipping.name, "Customer");
        const customerEmail = safeText(shipping.email || order.user?.email);
        const customerPhone = safeText(shipping.phone);
        const address = [
            shipping.address,
            shipping.city,
            shipping.state,
            shipping.pincode
        ].filter(Boolean).join(", ") || "—";
        const invoiceNumber = `INV-${order._id.slice(-8).toUpperCase()}`;
        const orderStatus = safeText(order.status, "Pending");

        // Branded header band and wordmark (no external logo asset required).
        doc.setFillColor(30, 30, 47);
        doc.roundedRect(margin, 14, contentWidth, 31, 3, 3, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(21);
        doc.setTextColor(255, 255, 255);
        doc.text("MY STORE", margin + 7, 27);
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(205, 220, 225);
        doc.text("ORDER INVOICE", margin + 7, 36);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.setTextColor(255, 255, 255);
        doc.text("INVOICE", right - 7, 29, { align: "right" });

        y = 56;

        // Invoice metadata in two columns.
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(115, 120, 130);
        doc.text("INVOICE NUMBER", margin, y);
        doc.text("ISSUE DATE", margin + 91, y);
        y += 6;
        doc.setFontSize(10);
        doc.setTextColor(35, 40, 50);
        doc.text(invoiceNumber, margin, y);
        doc.text(formatDate(new Date()), margin + 91, y);
        y += 7;
        doc.setFontSize(8);
        doc.setTextColor(115, 120, 130);
        doc.text("ORDER ID", margin, y);
        doc.text("ORDER DATE", margin + 91, y);
        y += 6;
        doc.setFontSize(9);
        doc.setTextColor(45, 50, 60);
        doc.text(String(order._id), margin, y);
        doc.text(formatDate(order.createdAt), margin + 91, y);
        y += 9;

        // Billing and shipping information cards.
        drawSectionHeading("Customer & delivery information");
        const gap = 6;
        const boxWidth = (contentWidth - gap) / 2;
        const customerBoxHeight = drawInfoBox(margin, y, boxWidth, "Bill to", [
            customerName,
            customerEmail,
            `Phone: ${customerPhone}`
        ]);
        const addressLines = doc.splitTextToSize(address, boxWidth - 10);
        const shippingBoxHeight = drawInfoBox(margin + boxWidth + gap, y, boxWidth, "Ship to", [
            customerName,
            ...addressLines
        ]);
        y += Math.max(customerBoxHeight, shippingBoxHeight) + 9;

        // Product table.
        drawSectionHeading("Items purchased");
        const columns = {
            product: margin + 3,
            qty: margin + 112,
            price: margin + 143,
            amount: right - 3
        };

        const drawTableHeader = () => {
            ensureSpace(14);
            doc.setFillColor(242, 245, 248);
            doc.roundedRect(margin, y - 5, contentWidth, 11, 1.5, 1.5, "F");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);
            doc.setTextColor(65, 70, 80);
            doc.text("PRODUCT", columns.product, y + 2);
            doc.text("QTY", columns.qty, y + 2, { align: "center" });
            doc.text("UNIT PRICE", columns.price, y + 2, { align: "right" });
            doc.text("AMOUNT", columns.amount, y + 2, { align: "right" });
            y += 13;
        };

        drawTableHeader();
        (order.items || []).forEach((item) => {
            const nameLines = doc.splitTextToSize(safeText(item.name, "Product"), 88);
            const rowHeight = Math.max(10, nameLines.length * 4.5 + 4);
            if (y + rowHeight > pageHeight - 35) {
                doc.addPage();
                y = 20;
                drawTableHeader();
            }

            const quantity = Number(item.quantity || 0);
            const price = Number(item.price || 0);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(45, 50, 60);
            doc.text(nameLines, columns.product, y);
            doc.text(String(quantity), columns.qty, y, { align: "center" });
            doc.text(money(price), columns.price, y, { align: "right" });
            doc.setFont("helvetica", "bold");
            doc.text(money(price * quantity), columns.amount, y, { align: "right" });
            y += rowHeight;
            doc.setDrawColor(232, 236, 240);
            doc.setLineWidth(0.2);
            doc.line(margin, y - 2, right, y - 2);
        });

        // Totals and payment summary.
        y += 5;
        ensureSpace(48);
        const summaryX = margin + contentWidth * 0.48;
        const summaryLabelX = summaryX;
        const summaryValueX = right - 2;
        const subtotal = (order.items || []).reduce(
            (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
            0
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(90, 95, 105);
        doc.text("Subtotal", summaryLabelX, y);
        doc.text(money(subtotal), summaryValueX, y, { align: "right" });
        y += 7;
        doc.text("Payment method", summaryLabelX, y);
        doc.text(safeText(order.paymentMethod, "COD"), summaryValueX, y, { align: "right" });
        y += 7;
        doc.setDrawColor(0, 173, 181);
        doc.setLineWidth(0.7);
        doc.line(summaryLabelX, y - 3, right, y - 3);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(0, 139, 145);
        doc.text("GRAND TOTAL", summaryLabelX, y + 4);
        doc.text(money(order.totalAmount), summaryValueX, y + 4, { align: "right" });
        y += 15;

        // Status note, cancellation clarity and footer.
        ensureSpace(32);
        doc.setFillColor(orderStatus === "Cancelled" ? 255 : 241, orderStatus === "Cancelled" ? 242 : 250, orderStatus === "Cancelled" ? 242 : 250);
        doc.roundedRect(margin, y, contentWidth, 13, 2, 2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(orderStatus === "Cancelled" ? 170 : 0, orderStatus === "Cancelled" ? 55 : 115, orderStatus === "Cancelled" ? 55 : 120);
        doc.text(`ORDER STATUS: ${orderStatus.toUpperCase()}`, margin + 5, y + 8);
        y += 22;

        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(105, 110, 120);
        doc.text(
            orderStatus === "Cancelled"
                ? "This cancelled order invoice is retained for your records."
                : "Thank you for shopping with MY STORE!",
            pageWidth / 2,
            y,
            { align: "center" }
        );
        y += 7;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(140, 145, 150);
        doc.text("This is a computer-generated invoice.", pageWidth / 2, y, { align: "center" });

        // Subtle footer line on every page.
        const pageCount = doc.internal.getNumberOfPages();
        for (let page = 1; page <= pageCount; page += 1) {
            doc.setPage(page);
            doc.setDrawColor(225, 230, 235);
            doc.setLineWidth(0.3);
            doc.line(margin, pageHeight - 12, right, pageHeight - 12);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7);
            doc.setTextColor(130, 135, 145);
            doc.text("MY STORE  |  Invoice copy", margin, pageHeight - 7);
            doc.text(`Page ${page} of ${pageCount}`, right, pageHeight - 7, { align: "right" });
        }

        doc.save(`MY-STORE-Invoice-${order._id.slice(-8).toUpperCase()}.pdf`);
    }

    async function cancelOrder(orderId) {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this order? The product stock will be restored."
        );

        if (!confirmed) return;

        try {
            setCancellingId(orderId);
            setError("");
            setCancelMessage("");

            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/orders/${orderId}/cancel`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not cancel your order."
                );
            }

            setOrders((previousOrders) =>
                previousOrders.map((order) =>
                    order._id === orderId ? data.order : order
                )
            );

            setCancelMessage(
                `Order #${orderId.slice(-8).toUpperCase()} cancelled successfully.`
            );

        } catch (err) {
            setError(err.message);
        } finally {
            setCancellingId(null);
        }
    }

    return (
        <div className="my-orders-page">

            <header className="orders-header">
                <Link to="/" className="checkout-logo">
                    MY<span>STORE</span>
                </Link>

                <h1>My Orders</h1>
                <p>Track and manage your purchases.</p>

                <Link to="/" className="orders-back">
                    ← Back to Store
                </Link>
            </header>

            <main className="orders-container">

                {loading && (
                    <p className="orders-loading">
                        Loading your orders...
                    </p>
                )}

                {error && (
                    <p className="orders-error">{error}</p>
                )}

                {cancelMessage && (
                    <p className="order-cancel-success">
                        {cancelMessage}
                    </p>
                )}

                {!loading && !error && orders.length === 0 && (
                    <div className="no-orders">
                        <h2>No orders yet!</h2>
                        <p>Your purchases will appear here.</p>

                        <Link to="/" className="shop-button">
                            Start Shopping
                        </Link>
                    </div>
                )}

                {!loading && orders.map((order) => {
                    const isCancelled = order.status === "Cancelled";
                    const canCancel = ["Pending", "Processing"].includes(
                        order.status
                    );

                    const currentStep = getTrackingIndex(order.status);

                    return (
                        <div className="order-card" key={order._id}>

                            <div className="order-card-header">
                                <div>
                                    <h3>
                                        Order #{order._id.slice(-8).toUpperCase()}
                                    </h3>

                                    <p>
                                        Ordered on {formatDate(order.createdAt)}
                                    </p>
                                </div>

                                <span className={`order-status ${order.status?.toLowerCase()}`}>
                                    {order.status}
                                </span>
                            </div>

                            {/* ORDER TRACKING TIMELINE */}
                            <div className="order-tracking-section">

                                <h3>Track Your Order</h3>

                                {isCancelled ? (
                                    <div className="order-cancelled-message">
                                        <strong>Order Cancelled</strong>
                                        <p>This order has been cancelled.</p>
                                        <span className="tracking-step-time">
                                            {formatDateTime(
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
                                                                ? formatDateTime(statusDate)
                                                                : "Awaiting update"}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}

                                    </div>
                                )}

                            </div>

                            <div className="order-card-products">
                                {order.items.map((item, index) => (
                                    <div
                                        className="order-history-item"
                                        key={`${order._id}-${index}`}
                                    >
                                        <div>
                                            <h4>{item.name}</h4>
                                            <p>Quantity: {item.quantity}</p>
                                        </div>

                                        <strong>
                                            ₹{(
                                                item.price * item.quantity
                                            ).toLocaleString("en-IN")}
                                        </strong>
                                    </div>
                                ))}
                            </div>

                            <div className="order-card-footer">
                                <span>
                                    Payment: {order.paymentMethod}
                                </span>

                                <strong>
                                    Total: ₹{Number(
                                        order.totalAmount
                                    ).toLocaleString("en-IN")}
                                </strong>
                            </div>

                            <p className="order-delivery-address">
                                <strong>Delivery Address:</strong>{" "}
                                {order.shippingAddress.address},{" "}
                                {order.shippingAddress.city},{" "}
                                {order.shippingAddress.state} -{" "}
                                {order.shippingAddress.pincode}
                            </p>
                            <div className="view-order-details-section">
                                <Link
                                    to={`/my-orders/${order._id}`}
                                    className="view-order-details-button"
                                >
                                    View Order Details →
                                </Link>
                            </div>


                            {/* DOWNLOAD ORDER INVOICE */}
                            <div className="order-invoice-section">
                                <button
                                    type="button"
                                    className="download-invoice-button"
                                    onClick={() => downloadInvoice(order)}
                                >
                                    ↓ Download Invoice PDF
                                </button>
                            </div>

                            {/* CUSTOMER CANCEL ORDER */}
                            {canCancel && (
                                <div className="customer-cancel-section">
                                    <button
                                        type="button"
                                        className="customer-cancel-button"
                                        onClick={() => cancelOrder(order._id)}
                                        disabled={cancellingId === order._id}
                                    >
                                        {cancellingId === order._id
                                            ? "Cancelling..."
                                            : "Cancel Order"}
                                    </button>

                                    <p>
                                        You can cancel this order before it is shipped.
                                    </p>
                                </div>
                            )}

                        </div>
                    );
                })}

            </main>
        </div>
    );
}

export default MyOrders;
