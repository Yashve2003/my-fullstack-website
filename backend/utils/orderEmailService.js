const { sendEmail } = require("./emailService");

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(amount) {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

async function sendOrderEmail(order, event) {
    const email = order.shippingAddress?.email;

    if (!email) {
        throw new Error("Customer email address is missing.");
    }

    const orderId = order._id.toString().slice(-8).toUpperCase();
    const customerName = escapeHtml(
        order.shippingAddress?.name || "Customer"
    );

    const events = {
        placed: {
            subject: `MY STORE - Order #${orderId} Confirmed`,
            heading: "Thank you for your order!",
            message: "Your order has been placed successfully."
        },
        Processing: {
            subject: `MY STORE - Order #${orderId} Processing`,
            heading: "Your order is being processed!",
            message: "We're preparing your order."
        },
        Shipped: {
            subject: `MY STORE - Order #${orderId} Shipped`,
            heading: "Your order has been shipped!",
            message: "Your order is on its way."
        },
        Delivered: {
            subject: `MY STORE - Order #${orderId} Delivered`,
            heading: "Your order has been delivered!",
            message: "We hope you enjoy your purchase."
        },
        Cancelled: {
            subject: `MY STORE - Order #${orderId} Cancelled`,
            heading: "Your order has been cancelled.",
            message: "Your order has been cancelled successfully."
        }
    };

    const details = events[event];

    if (!details) {
        throw new Error("Invalid order email event.");
    }

    const productRows = (order.items || []).map((item) => `
        <tr>
            <td style="padding:12px;border-bottom:1px solid #eeeeee;">
                ${escapeHtml(item.name)} × ${Number(item.quantity)}
            </td>
            <td style="padding:12px;border-bottom:1px solid #eeeeee;text-align:right;">
                ${money(Number(item.price) * Number(item.quantity))}
            </td>
        </tr>
    `).join("");

    const html = `
        <div style="font-family:Arial,sans-serif;background:#f5f6fa;padding:25px;">
            <div style="max-width:600px;margin:auto;background:#ffffff;padding:30px;border-radius:12px;">

                <h1 style="color:#008f87;text-align:center;">MY STORE</h1>

                <h2>Hello ${customerName},</h2>

                <h3>${details.heading}</h3>

                <p>${details.message}</p>

                <p><strong>Order ID:</strong> #${orderId}</p>

                <p><strong>Order Status:</strong> ${escapeHtml(order.status)}</p>

                <h3>Order Items</h3>

                <table style="width:100%;border-collapse:collapse;">
                    ${productRows}
                </table>

                <div style="margin-top:20px;">
                    <p>Original Subtotal: <strong>${money(order.subtotal)}</strong></p>
                    <p>Product Discount: <strong>${money(order.productDiscount)}</strong></p>
                    <p>Coupon Discount: <strong>${money(order.couponDiscount)}</strong></p>
                    <p style="font-size:18px;color:#008f87;">
                        <strong>Final Amount: ${money(order.totalAmount)}</strong>
                    </p>
                </div>

                <h3>Delivery Address</h3>

                <p>
                    ${escapeHtml(order.shippingAddress.address)},
                    ${escapeHtml(order.shippingAddress.city)},
                    ${escapeHtml(order.shippingAddress.state)}
                    - ${escapeHtml(order.shippingAddress.pincode)}
                </p>

                <hr style="border:none;border-top:1px solid #eeeeee;margin:25px 0;">

                <p style="color:#777777;text-align:center;">
                    Thank you for shopping with MY STORE!
                </p>

            </div>
        </div>
    `;

    return sendEmail({
        to: email,
        subject: details.subject,
        text: `${details.message} Order #${orderId}. Final amount: ${money(order.totalAmount)}.`,
        html
    });
}

module.exports = { sendOrderEmail };