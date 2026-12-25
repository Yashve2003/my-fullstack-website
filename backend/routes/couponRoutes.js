
const express = require("express");
const mongoose = require("mongoose");

const Coupon = require("../models/Coupon");
const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

const roundMoney = (amount) =>
    Math.round((amount + Number.EPSILON) * 100) / 100;


// ======================================
// CREATE COUPON - ADMIN ONLY
// ======================================
router.post("/", protect, adminOnly, async (req, res) => {
    try {
        const {
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscountAmount,
            usageLimit,
            startsAt,
            expiresAt
        } = req.body;

        const normalizedCode = String(code || "").trim().toUpperCase();

        if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) {
            return res.status(400).json({
                message: "Coupon code must be 3–30 letters, numbers, hyphens or underscores."
            });
        }

        if (!["percentage", "fixed"].includes(discountType)) {
            return res.status(400).json({
                message: "Invalid discount type."
            });
        }

        const value = Number(discountValue);

        if (
            !Number.isFinite(value) ||
            value <= 0 ||
            (discountType === "percentage" && value > 100)
        ) {
            return res.status(400).json({
                message: "Enter a valid discount value."
            });
        }

        const minimum = Number(minOrderAmount ?? 0);

        if (!Number.isFinite(minimum) || minimum < 0) {
            return res.status(400).json({
                message: "Minimum order amount must be zero or more."
            });
        }

        const maximum = maxDiscountAmount === "" ||
            maxDiscountAmount === null ||
            maxDiscountAmount === undefined
            ? null
            : Number(maxDiscountAmount);

        if (
            maximum !== null &&
            (!Number.isFinite(maximum) || maximum < 0)
        ) {
            return res.status(400).json({
                message: "Invalid maximum discount amount."
            });
        }

        const limit = usageLimit === "" ||
            usageLimit === null ||
            usageLimit === undefined
            ? null
            : Number(usageLimit);

        if (
            limit !== null &&
            (!Number.isInteger(limit) || limit < 1)
        ) {
            return res.status(400).json({
                message: "Usage limit must be a positive whole number."
            });
        }

        const startDate = startsAt ? new Date(startsAt) : null;
        const expiryDate = expiresAt ? new Date(expiresAt) : null;

        if (
            (startsAt && Number.isNaN(startDate.getTime())) ||
            (expiresAt && Number.isNaN(expiryDate.getTime()))
        ) {
            return res.status(400).json({
                message: "Invalid coupon date."
            });
        }

        if (startDate && expiryDate && expiryDate <= startDate) {
            return res.status(400).json({
                message: "Expiry date must be after the start date."
            });
        }

        const coupon = await Coupon.create({
            code: normalizedCode,
            discountType,
            discountValue: value,
            minOrderAmount: minimum,
            maxDiscountAmount: maximum,
            usageLimit: limit,
            startsAt: startDate,
            expiresAt: expiryDate,
            isActive: true
        });

        return res.status(201).json({
            message: "Coupon created successfully.",
            coupon
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "This coupon code already exists."
            });
        }

        console.error("Create coupon error:", error);

        return res.status(500).json({
            message: "Could not create coupon."
        });
    }
});



/* ======================================
   GET ALL COUPONS - ADMIN ONLY
====================================== */
router.get("/", protect, adminOnly, async (req, res) => {
    try {
        const coupons = await Coupon.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            coupons
        });

    } catch (error) {
        console.error("Get coupons error:", error);

        return res.status(500).json({
            message: "Could not load coupons."
        });
    }
});


/* ======================================
   UPDATE COUPON - ADMIN ONLY
====================================== */
router.put("/:id", protect, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid coupon ID."
            });
        }

        const coupon = await Coupon.findById(id);

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found."
            });
        }

        const {
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscountAmount,
            usageLimit,
            startsAt,
            expiresAt
        } = req.body;

        const normalizedCode = String(code || "")
            .trim()
            .toUpperCase();

        if (!/^[A-Z0-9_-]{3,30}$/.test(normalizedCode)) {
            return res.status(400).json({
                message: "Coupon code must be 3–30 letters, numbers, hyphens or underscores."
            });
        }

        if (!["percentage", "fixed"].includes(discountType)) {
            return res.status(400).json({
                message: "Invalid discount type."
            });
        }

        const value = Number(discountValue);

        if (
            !Number.isFinite(value) ||
            value <= 0 ||
            (discountType === "percentage" && value > 100)
        ) {
            return res.status(400).json({
                message: "Enter a valid discount value."
            });
        }

        const minimum = Number(minOrderAmount ?? 0);

        if (!Number.isFinite(minimum) || minimum < 0) {
            return res.status(400).json({
                message: "Minimum order amount must be zero or more."
            });
        }

        const maximum =
            maxDiscountAmount === "" ||
            maxDiscountAmount === null ||
            maxDiscountAmount === undefined
                ? null
                : Number(maxDiscountAmount);

        if (
            maximum !== null &&
            (!Number.isFinite(maximum) || maximum < 0)
        ) {
            return res.status(400).json({
                message: "Invalid maximum discount amount."
            });
        }

        const limit =
            usageLimit === "" ||
            usageLimit === null ||
            usageLimit === undefined
                ? null
                : Number(usageLimit);

        if (
            limit !== null &&
            (!Number.isInteger(limit) || limit < 1)
        ) {
            return res.status(400).json({
                message: "Usage limit must be a positive whole number."
            });
        }

        if (limit !== null && limit < coupon.usedCount) {
            return res.status(400).json({
                message: `Usage limit cannot be less than the ${coupon.usedCount} times this coupon has already been used.`
            });
        }

        const startDate = startsAt ? new Date(startsAt) : null;
        const expiryDate = expiresAt ? new Date(expiresAt) : null;

        if (
            (startsAt && Number.isNaN(startDate.getTime())) ||
            (expiresAt && Number.isNaN(expiryDate.getTime()))
        ) {
            return res.status(400).json({
                message: "Invalid coupon date."
            });
        }

        if (startDate && expiryDate && expiryDate <= startDate) {
            return res.status(400).json({
                message: "Expiry date must be after the start date."
            });
        }

        const duplicateCoupon = await Coupon.findOne({
            code: normalizedCode,
            _id: { $ne: coupon._id }
        });

        if (duplicateCoupon) {
            return res.status(409).json({
                message: "Another coupon already uses this code."
            });
        }

        coupon.code = normalizedCode;
        coupon.discountType = discountType;
        coupon.discountValue = value;
        coupon.minOrderAmount = minimum;
        coupon.maxDiscountAmount = maximum;
        coupon.usageLimit = limit;
        coupon.startsAt = startDate;
        coupon.expiresAt = expiryDate;

        await coupon.save();

        return res.status(200).json({
            message: "Coupon updated successfully.",
            coupon
        });

    } catch (error) {
        console.error("Update coupon error:", error);

        return res.status(500).json({
            message: "Could not update coupon."
        });
    }
});


/* ======================================
   ACTIVATE / DEACTIVATE COUPON - ADMIN
====================================== */
router.patch("/:id/status", protect, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid coupon ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Please provide a valid active status."
            });
        }

        const coupon = await Coupon.findByIdAndUpdate(
            id,
            { $set: { isActive } },
            { new: true, runValidators: true }
        );

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found."
            });
        }

        return res.status(200).json({
            message: isActive
                ? "Coupon activated successfully."
                : "Coupon deactivated successfully.",
            coupon
        });

    } catch (error) {
        console.error("Coupon status error:", error);

        return res.status(500).json({
            message: "Could not update coupon status."
        });
    }
});


/* ======================================
   DELETE COUPON - ADMIN ONLY
====================================== */
router.delete("/:id", protect, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid coupon ID."
            });
        }

        const coupon = await Coupon.findById(id);

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found."
            });
        }

        // Keep used coupons for historical records.
        if (coupon.usedCount > 0) {
            return res.status(409).json({
                message: "This coupon has already been used. Deactivate it instead of deleting it."
            });
        }

        await Coupon.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Coupon deleted successfully."
        });

    } catch (error) {
        console.error("Delete coupon error:", error);

        return res.status(500).json({
            message: "Could not delete coupon."
        });
    }
});


// ======================================
// VALIDATE COUPON - LOGGED-IN CUSTOMER
// ======================================
router.post("/validate", protect, async (req, res) => {
    try {
        const code = String(req.body.code || "").trim().toUpperCase();
        const items = req.body.items;

        if (!code) {
            return res.status(400).json({
                message: "Please enter a coupon code."
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Your cart is empty."
            });
        }

        const productIds = [];

        for (const item of items) {
            if (
                !mongoose.isValidObjectId(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({
                    message: "Invalid product or quantity."
                });
            }

            productIds.push(item.productId);
        }

        const products = await Product.find({
            _id: { $in: productIds }
        });

        if (products.length !== new Set(productIds).size) {
            return res.status(400).json({
                message: "One or more products could not be found."
            });
        }

        const productMap = new Map(
            products.map(product => [
                product._id.toString(),
                product
            ])
        );

        let originalSubtotal = 0;
        let subtotalAfterProductDiscount = 0;

        for (const item of items) {
            const product = productMap.get(item.productId);

            if (item.quantity > product.stock) {
                return res.status(400).json({
                    message: `${product.name} has insufficient stock.`
                });
            }

            const price = Number(product.price);
            const percentage = Number(product.discountPercentage || 0);

            const discountedPrice = roundMoney(
                price * (1 - percentage / 100)
            );

            originalSubtotal += price * item.quantity;
            subtotalAfterProductDiscount +=
                discountedPrice * item.quantity;
        }

        originalSubtotal = roundMoney(originalSubtotal);
        subtotalAfterProductDiscount =
            roundMoney(subtotalAfterProductDiscount);

        const coupon = await Coupon.findOne({ code });

        if (!coupon || !coupon.isActive) {
            return res.status(404).json({
                message: "Invalid or inactive coupon code."
            });
        }

        const now = new Date();

        if (coupon.startsAt && now < coupon.startsAt) {
            return res.status(400).json({
                message: "This coupon is not active yet."
            });
        }

        if (coupon.expiresAt && now > coupon.expiresAt) {
            return res.status(400).json({
                message: "This coupon has expired."
            });
        }

        if (
            coupon.usageLimit !== null &&
            coupon.usedCount >= coupon.usageLimit
        ) {
            return res.status(400).json({
                message: "This coupon usage limit has been reached."
            });
        }

        if (subtotalAfterProductDiscount < coupon.minOrderAmount) {
            return res.status(400).json({
                message: `Minimum order amount is ₹${coupon.minOrderAmount}.`
            });
        }

        let couponDiscount = coupon.discountType === "percentage"
            ? subtotalAfterProductDiscount * coupon.discountValue / 100
            : coupon.discountValue;

        if (coupon.maxDiscountAmount !== null) {
            couponDiscount = Math.min(
                couponDiscount,
                coupon.maxDiscountAmount
            );
        }

        couponDiscount = roundMoney(
            Math.min(couponDiscount, subtotalAfterProductDiscount)
        );

        const productDiscount = roundMoney(
            originalSubtotal - subtotalAfterProductDiscount
        );

        const finalTotal = roundMoney(
            subtotalAfterProductDiscount - couponDiscount
        );

        return res.status(200).json({
            message: "Coupon applied successfully!",
            coupon: {
                code: coupon.code,
                discountType: coupon.discountType,
                discountValue: coupon.discountValue
            },
            originalSubtotal,
            productDiscount,
            subtotalAfterProductDiscount,
            couponDiscount,
            totalDiscount: roundMoney(productDiscount + couponDiscount),
            finalTotal
        });

    } catch (error) {
        console.error("Validate coupon error:", error);

        return res.status(500).json({
            message: "Could not validate coupon."
        });
    }
});

module.exports = router;
