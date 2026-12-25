
const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/Product");
const Notification = require("../models/Notification");
const Coupon = require("../models/Coupon");
const { sendOrderEmail } = require("../utils/orderEmailService");

const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// CREATE CUSTOMER ORDER WITH PRODUCT AND COUPON DISCOUNTS
router.post("/", protect, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const {
            items,
            shippingAddress,
            paymentMethod,
            couponCode
        } = req.body;

        const roundMoney = (amount) =>
            Math.round((amount + Number.EPSILON) * 100) / 100;

        const requiredFields = [
            "name", "phone", "email", "address",
            "city", "state", "pincode"
        ];

        for (const field of requiredFields) {
            if (!shippingAddress?.[field]) {
                return res.status(400).json({
                    message: `Please provide ${field}`
                });
            }
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty"
            });
        }

        if (paymentMethod !== "COD") {
            return res.status(400).json({
                message: "Invalid payment method"
            });
        }

        let createdOrder = null;
        let subtotal = 0;
        let productDiscount = 0;
        let couponDiscount = 0;
        let totalAmount = 0;
        let appliedCouponCode = "";

        await session.withTransaction(async () => {
            const orderItems = [];

            subtotal = 0;
            productDiscount = 0;
            couponDiscount = 0;

            // CHECK STOCK AND CALCULATE PRODUCT DISCOUNTS
            for (const item of items) {
                if (
                    !mongoose.isValidObjectId(item.productId) ||
                    !Number.isInteger(item.quantity) ||
                    item.quantity < 1
                ) {
                    throw new Error("Invalid product or quantity");
                }

                const product = await Product.findOneAndUpdate(
                    {
                        _id: item.productId,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: {
                            stock: -item.quantity
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!product) {
                    throw new Error(
                        "A product is unavailable or has insufficient stock"
                    );
                }

                const originalPrice = Number(product.price);
                const percentage = Number(
                    product.discountPercentage || 0
                );

                const sellingPrice = roundMoney(
                    originalPrice * (1 - percentage / 100)
                );

                subtotal += originalPrice * item.quantity;

                const discountedSubtotal =
                    sellingPrice * item.quantity;

                productDiscount +=
                    (originalPrice - sellingPrice) * item.quantity;

                orderItems.push({
                    product: product._id,
                    name: product.name,
                    price: sellingPrice,
                    originalPrice,
                    discountPercentage: percentage,
                    quantity: item.quantity
                });
            }

            subtotal = roundMoney(subtotal);
            productDiscount = roundMoney(productDiscount);

            const subtotalAfterProductDiscount = roundMoney(
                subtotal - productDiscount
            );

            // VALIDATE AND RESERVE COUPON USAGE
            if (couponCode && String(couponCode).trim()) {
                const normalizedCode = String(couponCode)
                    .trim()
                    .toUpperCase();

                const coupon = await Coupon.findOne({
                    code: normalizedCode
                }).session(session);

                if (!coupon || !coupon.isActive) {
                    throw new Error("Invalid or inactive coupon.");
                }

                const now = new Date();

                if (coupon.startsAt && now < coupon.startsAt) {
                    throw new Error("Coupon is not active yet.");
                }

                if (coupon.expiresAt && now > coupon.expiresAt) {
                    throw new Error("Coupon has expired.");
                }

                if (
                    coupon.usageLimit !== null &&
                    coupon.usedCount >= coupon.usageLimit
                ) {
                    throw new Error("Coupon usage limit reached.");
                }

                if (
                    subtotalAfterProductDiscount <
                    coupon.minOrderAmount
                ) {
                    throw new Error(
                        `Minimum order amount is ₹${coupon.minOrderAmount}.`
                    );
                }

                // CALCULATE COUPON DISCOUNT
                let calculatedDiscount =
                    coupon.discountType === "percentage"
                        ? subtotalAfterProductDiscount *
                          coupon.discountValue / 100
                        : coupon.discountValue;

                if (coupon.maxDiscountAmount !== null) {
                    calculatedDiscount = Math.min(
                        calculatedDiscount,
                        coupon.maxDiscountAmount
                    );
                }

                couponDiscount = roundMoney(
                    Math.min(
                        calculatedDiscount,
                        subtotalAfterProductDiscount
                    )
                );

                // INCREMENT USAGE SAFELY INSIDE TRANSACTION
                const updatedCoupon = await Coupon.findOneAndUpdate(
                    {
                        _id: coupon._id,
                        isActive: true,
                        $or: [
                            { usageLimit: null },
                            {
                                $expr: {
                                    $lt: [
                                        "$usedCount",
                                        "$usageLimit"
                                    ]
                                }
                            }
                        ]
                    },
                    {
                        $inc: {
                            usedCount: 1
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!updatedCoupon) {
                    throw new Error(
                        "Coupon usage limit has been reached."
                    );
                }

                appliedCouponCode = coupon.code;
            }

            // FINAL CUSTOMER PAYABLE AMOUNT
            const totalDiscount = roundMoney(
                productDiscount + couponDiscount
            );

            totalAmount = roundMoney(
                subtotalAfterProductDiscount - couponDiscount
            );

            // CREATE ORDER
            const orders = await Order.create(
                [{
                    user: req.user._id,
                    items: orderItems,
                    shippingAddress,
                    paymentMethod: "COD",
                    subtotal,
                    productDiscount,
                    couponCode: appliedCouponCode,
                    couponDiscount,
                    totalDiscount,
                    totalAmount,
                    status: "Pending",
                    statusHistory: [{
                        status: "Pending",
                        changedAt: new Date()
                    }]
                }],
                { session }
            );

            createdOrder = orders[0];

            // CREATE CUSTOMER ORDER NOTIFICATION
            await Notification.create(
                [{
                    user: req.user._id,
                    order: createdOrder._id,
                    title: "Order Placed Successfully",
                    message: `Your order #${createdOrder._id
                        .toString().slice(-8)} has been placed successfully.`,
                    type: "order_placed"
                }],
                { session }
            );
        });
        // SEND ORDER CONFIRMATION EMAIL
        // Email failure must not undo a successfully placed order.
        try {
            await sendOrderEmail(createdOrder, "placed");
            console.log("Order confirmation email sent successfully.");
        } catch (emailError) {
            console.error(
                "Order confirmation email failed:",
                emailError.message
            );
        }
        return res.status(201).json({
            message: "Order placed successfully!",
            subtotal,
            productDiscount,
            couponCode: appliedCouponCode,
            couponDiscount,
            totalDiscount: roundMoney(
                productDiscount + couponDiscount
            ),
            totalAmount,
            order: createdOrder
        });

    } catch (error) {
        console.error("Create order error:", error);

        return res.status(400).json({
            message: error.message || "Could not place order"
        });

    } finally {
        await session.endSession();
    }
});


// GET ORDERS FOR THE LOGGED-IN CUSTOMER
router.get("/my-orders", protect, async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        res.status(500).json({
            message: "Could not fetch your orders"
        });
    }
});


// GET SINGLE ORDER DETAILS - LOGGED-IN CUSTOMER ONLY
router.get("/my-orders/:id", protect, async (req, res) => {
    try {
        const orderId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        // Only allow the owner of this order to view it.
        const order = await Order.findOne({
            _id: orderId,
            user: req.user._id
        })
            .populate("items.product", "name image")
            .lean();

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        return res.status(200).json(order);

    } catch (error) {
        console.error("Customer order details error:", error);

        return res.status(500).json({
            message: "Could not fetch order details"
        });
    }
});


// CANCEL ORDER - LOGGED-IN CUSTOMER ONLY
router.put("/:id/cancel", protect, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const orderId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        let updatedOrder = null;
        let statusChanged = false;

        await session.withTransaction(async () => {
            const order = await Order.findOne({
                _id: orderId,
                user: req.user._id
            }).session(session);

            if (!order) {
                const error = new Error("Order not found.");
                error.statusCode = 404;
                throw error;
            }

            if (!["Pending", "Processing"].includes(order.status)) {
                const error = new Error(
                    "This order can no longer be cancelled."
                );
                error.statusCode = 400;
                throw error;
            }

            // Restore stock for every purchased product.
            for (const item of order.items) {
                const result = await Product.updateOne(
                    { _id: item.product },
                    {
                        $inc: { stock: item.quantity }
                    },
                    { session }
                );

                if (result.matchedCount === 0) {
                    throw new Error(
                        `Could not restore stock for ${item.name}.`
                    );
                }
            }

            // Update order and save cancellation timestamp.
            order.status = "Cancelled";

            order.statusHistory.push({
                status: "Cancelled",
                changedAt: new Date()
            });

            await order.save({ session });
            
            updatedOrder = order;
            statusChanged = true;
        });

        // Notify customer about order cancellation.
        try {
            if (statusChanged) {
                await Notification.create({
                    user: req.user._id,
                    order: updatedOrder._id,
                    title: "Order Cancelled",
                    message: `Your order #${updatedOrder._id.toString().slice(-8)} has been cancelled successfully.`,
                    type: "order_cancelled",
                });
            }
        } catch (notificationError) {
            console.error("Cancellation notification error:", notificationError);
        }
// SEND CUSTOMER CANCELLATION EMAIL
if (statusChanged) {
    try {
        await sendOrderEmail(updatedOrder, "Cancelled");

        console.log(
            "Customer cancellation email sent successfully."
        );
    } catch (emailError) {
        console.error(
            "Customer cancellation email failed:",
            emailError.message
        );
    }
}
        return res.status(200).json({
            message: "Order cancelled successfully.",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Customer order cancellation error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "Could not cancel order."
        });

    } finally {
        await session.endSession();
    }
});


// GET ALL CUSTOMER ORDERS - ADMIN ONLY
router.get("/", protect, adminOnly, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(orders);

    } catch (error) {
        console.error("Fetch all orders error:", error);

        res.status(500).json({
            message: "Could not fetch orders"
        });
    }
});

// GET DASHBOARD ORDER STATISTICS - ADMIN ONLY
router.get("/stats", protect, adminOnly, async (req, res) => {
    try {
        const result = await Order.aggregate([
            {
                $group: {
                    _id: null,

                    totalOrders: {
                        $sum: 1
                    },

                    totalSales: {
                        $sum: {
                            $cond: [
                                { $ne: ["$status", "Cancelled"] },
                                "$totalAmount",
                                0
                            ]
                        }
                    },

                    pendingOrders: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Pending"] },
                                1,
                                0
                            ]
                        }
                    },

                    deliveredOrders: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "Delivered"] },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalOrders: 1,
                    totalSales: 1,
                    pendingOrders: 1,
                    deliveredOrders: 1
                }
            }
        ]);

        res.status(200).json(
            result[0] || {
                totalOrders: 0,
                totalSales: 0,
                pendingOrders: 0,
                deliveredOrders: 0
            }
        );

    } catch (error) {
        res.status(500).json({
            message: "Could not fetch order statistics"
        });
    }
});


// GET SALES ANALYTICS - ADMIN ONLY
router.get("/analytics", protect, adminOnly, async (req, res) => {
    try {
        const period = req.query.period || "year";

        const allowedPeriods = [
            "today",
            "month",
            "year",
            "all",
            "custom"
        ];

        if (!allowedPeriods.includes(period)) {
            return res.status(400).json({
                message: "Invalid analytics period"
            });
        }

        // Indian Standard Time offset: UTC + 5:30
        const IST_OFFSET = 330 * 60 * 1000;

        const now = new Date();
        const istNow = new Date(now.getTime() + IST_OFFSET);

        const year = istNow.getUTCFullYear();
        const month = istNow.getUTCMonth();
        const day = istNow.getUTCDate();

        const istDate = (y, m, d) =>
            new Date(Date.UTC(y, m, d) - IST_OFFSET);

        // Validate YYYY-MM-DD and convert to IST midnight.
        const parseISTDate = (value) => {
            if (typeof value !== "string") return null;

            const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

            if (!match) return null;

            const y = Number(match[1]);
            const m = Number(match[2]);
            const d = Number(match[3]);

            const check = new Date(Date.UTC(y, m - 1, d));

            if (
                check.getUTCFullYear() !== y ||
                check.getUTCMonth() !== m - 1 ||
                check.getUTCDate() !== d
            ) {
                return null;
            }

            return {
                year: y,
                month: m - 1,
                day: d,
                date: istDate(y, m - 1, d)
            };
        };

        let startDate;
        let endDate;
        let bucketUnit;
        let dateFormat;

        if (period === "today") {
            startDate = istDate(year, month, day);
            endDate = istDate(year, month, day + 1);
            bucketUnit = "hour";
            dateFormat = "%H:00";

        } else if (period === "month") {
            startDate = istDate(year, month, 1);
            endDate = istDate(year, month + 1, 1);
            bucketUnit = "day";
            dateFormat = "%d %b";

        } else if (period === "year") {
            startDate = istDate(year, 0, 1);
            endDate = istDate(year + 1, 0, 1);
            bucketUnit = "month";
            dateFormat = "%b";

        } else if (period === "custom") {
            const from = parseISTDate(req.query.from);
            const to = parseISTDate(req.query.to);

            if (!from || !to) {
                return res.status(400).json({
                    message: "Please provide valid start and end dates in YYYY-MM-DD format."
                });
            }

            startDate = from.date;

            // Include the entire selected end date.
            endDate = istDate(to.year, to.month, to.day + 1);

            if (startDate >= endDate) {
                return res.status(400).json({
                    message: "Start date must be before or equal to end date."
                });
            }

            const rangeDays = Math.ceil(
                (endDate.getTime() - startDate.getTime()) /
                (24 * 60 * 60 * 1000)
            );

            if (rangeDays <= 1) {
                bucketUnit = "hour";
                dateFormat = "%H:00";
            } else if (rangeDays <= 90) {
                bucketUnit = "day";
                dateFormat = "%d %b";
            } else {
                bucketUnit = "month";
                dateFormat = "%b %Y";
            }

        } else {
            // All Time
            bucketUnit = "month";
            dateFormat = "%b %Y";
        }

        // Exclude cancelled orders from sales calculations.
        const match = {
            status: { $ne: "Cancelled" }
        };

        if (startDate && endDate) {
            match.createdAt = {
                $gte: startDate,
                $lt: endDate
            };
        }

        // Revenue chart
        const chartData = await Order.aggregate([
            { $match: match },
            {
                $group: {
                    _id: {
                        $dateTrunc: {
                            date: "$createdAt",
                            unit: bucketUnit,
                            timezone: "Asia/Kolkata"
                        }
                    },
                    sales: { $sum: "$totalAmount" },
                    orders: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    label: {
                        $dateToString: {
                            date: "$_id",
                            format: dateFormat,
                            timezone: "Asia/Kolkata"
                        }
                    },
                    sales: 1,
                    orders: 1
                }
            }
        ]);

        // Sales and order summary
        const summary = await Order.aggregate([
            { $match: match },
            {
                $group: {
                    _id: null,
                    totalSales: { $sum: "$totalAmount" },
                    totalOrders: { $sum: 1 }
                }
            }
        ]);

        // Best-selling products
        const bestSellingProducts = await Order.aggregate([
            { $match: match },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.name",
                    quantitySold: {
                        $sum: "$items.quantity"
                    },
                    revenue: {
                        $sum: {
                            $multiply: [
                                "$items.price",
                                "$items.quantity"
                            ]
                        }
                    }
                }
            },
            { $sort: { quantitySold: -1 } },
            { $limit: 5 },
            {
                $project: {
                    _id: 0,
                    productName: "$_id",
                    quantitySold: 1,
                    revenue: 1
                }
            }
        ]);

        res.status(200).json({
            period,
            year,
            totalSales: summary[0]?.totalSales || 0,
            totalOrders: summary[0]?.totalOrders || 0,
            chartData,
            bestSellingProducts
        });

    } catch (error) {
        console.error("Sales analytics error:", error);

        res.status(500).json({
            message: "Could not fetch sales analytics"
        });
    }
});


// GET SINGLE ORDER DETAILS - ADMIN ONLY
router.get("/:id", protect, adminOnly, async (req, res) => {
    try {
        const orderId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(orderId)
            .populate("user", "name email")
            .lean();

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.status(200).json(order);

    } catch (error) {
        console.error("Single order fetch error:", error);

        res.status(500).json({
            message: "Could not fetch order details"
        });
    }
});




// UPDATE ORDER STATUS AND SAVE TIMESTAMP HISTORY - ADMIN ONLY
router.put("/:id/status", protect, adminOnly, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        let updatedOrder = null;
        let statusChanged = false;

        await session.withTransaction(async () => {
            const order = await Order.findById(req.params.id).session(session);

            if (!order) {
                const error = new Error("Order not found");
                error.statusCode = 404;
                throw error;
            }

            // Do not allow a cancelled order to be reopened.
            if (order.status === "Cancelled" && status !== "Cancelled") {
                const error = new Error(
                    "A cancelled order cannot be reopened."
                );
                error.statusCode = 400;
                throw error;
            }

            // Cancellation is allowed only before shipping.
            if (
                status === "Cancelled" &&
                !["Pending", "Processing"].includes(order.status)
            ) {
                const error = new Error(
                    "Only Pending or Processing orders can be cancelled."
                );
                error.statusCode = 400;
                throw error;
            }

            // Update only when the status actually changes.
            if (order.status !== status) {

                // Restore stock once when cancelling.
                if (status === "Cancelled") {
                    for (const item of order.items) {
                        const result = await Product.updateOne(
                            { _id: item.product },
                            {
                                $inc: { stock: item.quantity }
                            },
                            { session }
                        );

                        if (result.matchedCount === 0) {
                            throw new Error(
                                `Could not restore stock for ${item.name}.`
                            );
                        }
                    }
                }

                order.status = status;

                order.statusHistory.push({
                    status,
                    changedAt: new Date()
                });

                await order.save({ session });
                statusChanged = true;
            }

            updatedOrder = order;
        });

// Create customer notification only when the order status changes.
if (statusChanged) {
    const notificationDetails = {
        Processing: {
            title: "Order Processing",
            message: `Your order #${updatedOrder._id.toString().slice(-8)} is now being processed.`,
            type: "order_processing",
        },
        Shipped: {
            title: "Order Shipped",
            message: `Great news! Your order #${updatedOrder._id.toString().slice(-8)} has been shipped.`,
            type: "order_shipped",
        },
        Delivered: {
            title: "Order Delivered",
            message: `Your order #${updatedOrder._id.toString().slice(-8)} has been delivered.`,
            type: "order_delivered",
        },
        Cancelled: {
            title: "Order Cancelled",
            message: `Your order #${updatedOrder._id.toString().slice(-8)} has been cancelled.`,
            type: "order_cancelled",
        },
    };

    const notification = notificationDetails[updatedOrder.status];

    if (notification) {
        await Notification.create({
            user: updatedOrder.user,
            order: updatedOrder._id,
            ...notification,
        });
    }
    // SEND ORDER STATUS EMAIL
if (
    statusChanged &&
    ["Processing", "Shipped", "Delivered", "Cancelled"]
        .includes(updatedOrder.status)
) {
    try {
        await sendOrderEmail(updatedOrder, updatedOrder.status);

        console.log(
            `${updatedOrder.status} email sent successfully.`
        );
    } catch (emailError) {
        console.error(
            `${updatedOrder.status} email failed:`,
            emailError.message
        );
    }

}
// SEND CUSTOMER CANCELLATION EMAIL

}
        await updatedOrder.populate("user", "name email");

        return res.status(200).json({
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        console.error("Order status update error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.message || "Could not update order status"
        });

    } finally {
        await session.endSession();
    }
});


module.exports = router;
