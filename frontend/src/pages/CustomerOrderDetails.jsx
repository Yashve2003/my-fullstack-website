
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { jsPDF } from "jspdf";

function CustomerOrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const { addMultipleToCart } = useCart();

    const [reordering, setReordering] = useState(false);
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");


    useEffect(() => {
        async function fetchOrder() {
            try {
                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in to view this order.");
                }

                const response = await fetch(
                    `https://my-fullstack-website-039q.onrender.com/api/orders/my-orders/${id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load order details."
                    );
                }

                setOrder(data.order || data);
                setError("");
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchOrder();

        const interval = setInterval(() => {
            fetchOrder();
        }, 30000);

        return () => clearInterval(interval);
    }, [id]);


    async function handleReorder() {
        try {
            setReordering(true);

            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/products"
            );

            if (!response.ok) {
                throw new Error("Could not load current products.");
            }

            const products = await response.json();

            const unavailableProducts = addMultipleToCart(
                order.items || [],
                products
            );

            if (unavailableProducts.length > 0) {
                alert(
                    "Some products are unavailable or out of stock: " +
                    unavailableProducts.join(", ")
                );
            }

            navigate("/");
        } catch (err) {
            alert(err.message || "Could not reorder products.");
        } finally {
            setReordering(false);
        }
    }

    function formatDate(date) {
        if (!date) return "Not available";

        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Kolkata",
        });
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


        // TOTALS AND DISCOUNT SUMMARY

        // TOTALS AND DISCOUNT SUMMARY

        const subtotal = Number(order.subtotal) > 0
            ? Number(order.subtotal)
            : (order.items || []).reduce(
                (sum, item) =>
                    sum +
                    Number(item.originalPrice ?? item.price ?? 0) *
                    Number(item.quantity || 0),
                0
            );

        const productDiscount = Number(order.productDiscount || 0);
        const couponDiscount = Number(order.couponDiscount || 0);

        const totalDiscount = Number(
            order.totalDiscount ?? (productDiscount + couponDiscount)
        );

        y += 5;
        ensureSpace(85);

        const summaryX = margin + contentWidth * 0.48;
        const summaryLabelX = summaryX;
        const summaryValueX = right - 2;

        const drawTotalRow = (label, value, color = [90, 95, 105]) => {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            doc.setTextColor(...color);
            doc.text(label, summaryLabelX, y);
            doc.text(value, summaryValueX, y, { align: "right" });
            y += 7;
        };

        drawTotalRow("Original Subtotal", money(subtotal));

        if (productDiscount > 0) {
            drawTotalRow(
                "Product Discount",
                `-${money(productDiscount)}`,
                [22, 128, 60]
            );
        }

        if (order.couponCode) {
            drawTotalRow(`Coupon: ${order.couponCode}`, "");
        }

        if (couponDiscount > 0) {
            drawTotalRow(
                "Coupon Discount",
                `-${money(couponDiscount)}`,
                [22, 128, 60]
            );
        }

        if (totalDiscount > 0) {
            drawTotalRow(
                "Total Savings",
                money(totalDiscount),
                [22, 128, 60]
            );
        }

        drawTotalRow(
            "Payment method",
            safeText(order.paymentMethod, "COD")
        );

        doc.setDrawColor(0, 173, 181);
        doc.setLineWidth(0.7);
        doc.line(summaryLabelX, y - 3, right, y - 3);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(0, 139, 145);
        doc.text("GRAND TOTAL", summaryLabelX, y + 4);
        doc.text(
            money(order.totalAmount),
            summaryValueX,
            y + 4,
            { align: "right" }
        );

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

    if (loading) {
        return <div className="customer-order-details-page">
            <p>Loading order details...</p>
        </div>;
    }

    if (error) {
        return (
            <div className="customer-order-details-page">
                <h2>Unable to load order</h2>
                <p>{error}</p>
                <Link to="/my-orders">← Back to My Orders</Link>
            </div>
        );
    }

    if (!order) return null;

    const address = order.shippingAddress || {};

    // ORDER DISCOUNT DETAILS
    const orderItems = order.items || [];

    const calculatedSubtotal = orderItems.reduce(
        (sum, item) =>
            sum +
            Number(item.originalPrice ?? item.price ?? 0) *
            Number(item.quantity || 0),
        0
    );

    const subtotal = Number(order.subtotal) > 0
        ? Number(order.subtotal)
        : calculatedSubtotal;

    const productDiscount = Number(order.productDiscount || 0);
    const couponDiscount = Number(order.couponDiscount || 0);

    const totalDiscount = Number(
        order.totalDiscount ?? (productDiscount + couponDiscount)
    );

    const formatPrice = (amount) =>
        Number(amount || 0).toLocaleString("en-IN");

    const trackingSteps = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
    ];

    const statusMessages = {
        Pending: "Your order has been received and is waiting for confirmation.",
        Processing: "Your order is being prepared for dispatch.",
        Shipped: "Your order has been marked as shipped and is on its way.",
        Delivered: "Your order has been marked as successfully delivered.",
        Cancelled: "This order has been cancelled and will not proceed further."
    };

    const currentStatusMessage =
        statusMessages[order.status] || "Your order status is being updated.";

    const latestStatusUpdate =
        order.statusHistory?.length > 0
            ? order.statusHistory[order.statusHistory.length - 1].changedAt
            : order.createdAt;
    const estimatedDeliveryDate = new Date(order.createdAt);
    estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + 5);
    const currentStep = trackingSteps.indexOf(order.status);
    return (
        <div className="customer-order-details-page">
            <header className="customer-order-details-header">
                <Link to="/" className="checkout-logo">
                    MY<span>STORE</span>
                </Link>

                <h1>Order Details</h1>

                <Link to="/my-orders" className="orders-back">
                    ← Back to My Orders
                </Link>
            </header>

            <main className="customer-order-details-container">
                <section className="customer-order-details-card">
                    <h2>
                        Order #{order._id.slice(-8).toUpperCase()}
                    </h2>

                    <p>Placed on: {formatDate(order.createdAt)}</p>

                    <p>
                        Status: <strong>{order.status}</strong>
                    </p>

                    <p>
                        Payment: {order.paymentMethod || "COD"}
                    </p>
                </section>

                <section className="customer-order-details-card">
                    <h2>Order Tracking</h2>

                    {order.status === "Cancelled" ? (
                        <div className="order-cancelled-message">
                            <strong>✕ Order Cancelled</strong>
                            <p>This order has been cancelled.</p>
                        </div>
                    ) : (
                        <div
                            className="order-progress"
                            style={{
                                "--progress": `${Math.max(0, currentStep) / 3 * 100}%`
                            }}
                        >
                            {trackingSteps.map((step, index) => (
                                <div
                                    className={`order-progress-step ${index <= currentStep ? "completed" : ""
                                        }`}
                                    key={step}
                                >
                                    <div className="order-progress-circle">
                                        {index <= currentStep ? "✓" : index + 1}
                                    </div>

                                    <span>{step}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className={`order-status-update ${order.status === "Cancelled" ? "cancelled" : ""}`}>
                        <div className="order-status-update-icon">
                            {order.status === "Delivered" ? "✓" :
                                order.status === "Cancelled" ? "✕" : "↗"}
                        </div>

                        <div className="order-status-update-content">
                            <span>Current Order Status</span>
                            <h3>{order.status}</h3>
                            <p>{currentStatusMessage}</p>
                            <small>Last updated: {formatDate(latestStatusUpdate)}</small>
                        </div>
                    </div>
                    {order.status !== "Cancelled" && (
                        <div className="estimated-delivery">
                            <span>📦 Estimated Delivery</span>
                            <strong>
                                {order.status === "Delivered"
                                    ? "Delivered"
                                    : formatDate(estimatedDeliveryDate)}
                            </strong>
                        </div>
                    )}
                    <div className="customer-order-history">
                        <h3>Order Activity History</h3>

                        {(order.statusHistory || []).map((entry, index) => (
                            <div className="customer-order-activity" key={index}>
                                <strong>{entry.status}</strong>
                                <p>{formatDate(entry.changedAt)}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="customer-order-details-card">
                    <h2>Products Purchased</h2>

                    {(order.items || []).map((item, index) => (
                        <div
                            className="customer-order-product-row"
                            key={index}
                        >
                            <div className="customer-order-product-info">
                                <img
                                    src={
                                        item.product?.image ||
                                        "https://placehold.co/100x100?text=Product"
                                    }
                                    alt={item.name}
                                    className="customer-order-product-image"
                                />

                                <div>
                                    <strong>{item.name}</strong>
                                    <p>Quantity: {item.quantity}</p>
                                    <p>
                                        Price: ₹{Number(item.price).toLocaleString("en-IN")}
                                    </p>
                                </div>
                            </div>

                            <strong>
                                ₹{(
                                    Number(item.price) *
                                    Number(item.quantity)
                                ).toLocaleString("en-IN")}
                            </strong>
                        </div>
                    ))}
                    {/* ORDER DISCOUNT SUMMARY */}
                    <div className="customer-order-discount-summary">

                        <h3>Payment Summary</h3>

                        <div className="customer-order-price-row">
                            <span>Original Subtotal</span>
                            <strong>₹{formatPrice(subtotal)}</strong>
                        </div>

                        {productDiscount > 0 && (
                            <div className="customer-order-price-row">
                                <span>Product Discount</span>
                                <strong className="customer-order-saving">
                                    -₹{formatPrice(productDiscount)}
                                </strong>
                            </div>
                        )}

                        {order.couponCode && (
                            <div className="customer-order-coupon">
                                🎟️ Coupon Applied: <strong>{order.couponCode}</strong>
                            </div>
                        )}

                        {couponDiscount > 0 && (
                            <div className="customer-order-price-row">
                                <span>Coupon Discount</span>
                                <strong className="customer-order-saving">
                                    -₹{formatPrice(couponDiscount)}
                                </strong>
                            </div>
                        )}

                        {totalDiscount > 0 && (
                            <div className="customer-order-savings">
                                🎉 You saved ₹{formatPrice(totalDiscount)}!
                            </div>
                        )}

                        <div className="customer-order-final-total">
                            <strong>Final Amount</strong>
                            <strong>₹{formatPrice(order.totalAmount)}</strong>
                        </div>

                    </div>
                    <button
                        type="button"
                        className="download-invoice-button"
                        onClick={() => downloadInvoice(order)}
                    >
                        ↓ Download Invoice PDF
                    </button>
                    <button
                        type="button"
                        className="view-order-details-button"
                        onClick={handleReorder}
                        disabled={reordering}
                    >
                        {reordering ? "Adding Products..." : "↻ Reorder"}
                    </button>
                </section>

                <section className="customer-order-details-card">
                    <h2>Delivery Information</h2>

                    <p><strong>Name:</strong> {address.name}</p>
                    <p><strong>Email:</strong> {address.email}</p>
                    <p><strong>Phone:</strong> {address.phone}</p>
                    <p>
                        <strong>Address:</strong>{" "}
                        {[address.address, address.city, address.state, address.pincode]
                            .filter(Boolean)
                            .join(", ")}
                    </p>
                </section>

                <Link to="/my-orders" className="view-order-details-button">
                    ← Back to My Orders
                </Link>
            </main>
        </div>
    );
}

export default CustomerOrderDetails;
