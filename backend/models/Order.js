
const mongoose = require("mongoose");

// ORDER STATUS HISTORY
const statusHistorySchema = new mongoose.Schema(
    {
        status: {
            type: String,
            enum: [
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled"
            ],
            required: true
        },

        changedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        items: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Product",
                    required: true
                },
                name: {
                    type: String,
                    required: true
                },
                price: {
                    type: Number,
                    required: true
                },
                originalPrice: {
                    type: Number,
                    default: 0
                },
                discountPercentage: {
                    type: Number,
                    default: 0
                },
                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ],

        shippingAddress: {
            name: { type: String, required: true },
            phone: { type: String, required: true },
            email: { type: String, required: true },
            address: { type: String, required: true },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true }
        },

        paymentMethod: {
            type: String,
            enum: ["COD", "Razorpay"],
            default: "COD"
        },

        // PAYMENT STATUS
        paymentStatus: {
            type: String,
            enum: [
                "Not Required",
                "Pending",
                "Paid",
                "Failed",
                "Refunded"
            ],
            default: "Not Required"
        },

        // RAZORPAY TRANSACTION DETAILS
        razorpayOrderId: {
            type: String,
            default: null
        },

        razorpayPaymentId: {
            type: String,
            default: null
        },

        paymentPaidAt: {
            type: Date,
            default: null
        },

        paymentFailureReason: {
            type: String,
            default: ""
        },

        // ORIGINAL PRODUCT TOTAL BEFORE DISCOUNTS
        subtotal: {
            type: Number,
            default: 0,
            min: 0
        },

        // DISCOUNT FROM PRODUCT SALE PRICES
        productDiscount: {
            type: Number,
            default: 0,
            min: 0
        },

        // APPLIED COUPON CODE
        couponCode: {
            type: String,
            default: ""
        },

        // DISCOUNT FROM COUPON
        couponDiscount: {
            type: Number,
            default: 0,
            min: 0
        },

        // TOTAL SAVINGS
        totalDiscount: {
            type: Number,
            default: 0,
            min: 0
        },

        // FINAL PAYABLE AMOUNT
        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Processing",
                "Shipped",
                "Delivered",
                "Cancelled"
            ],
            default: "Pending"
        },

        // TRACKING STATUS HISTORY
        statusHistory: {
            type: [statusHistorySchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Order", orderSchema);
