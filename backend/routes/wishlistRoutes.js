
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const User = require("../models/User");
const Product = require("../models/Product");
const { protect } = require("../middleware/authMiddleware");

// GET CUSTOMER WISHLIST
router.get("/", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate("wishlist");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            wishlist: user.wishlist || []
        });

    } catch (error) {
        console.error("Fetch wishlist error:", error);

        res.status(500).json({
            message: "Could not fetch wishlist"
        });
    }
});

// ADD PRODUCT TO WISHLIST
router.post("/", protect, async (req, res) => {
    try {
        const { productId } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const alreadySaved = user.wishlist.some(
            id => id.toString() === productId
        );

        if (!alreadySaved) {
            user.wishlist.push(product._id);
            await user.save();
        }

        await user.populate("wishlist");

        res.status(200).json({
            message: "Product added to wishlist",
            wishlist: user.wishlist
        });

    } catch (error) {
        console.error("Add wishlist error:", error);

        res.status(500).json({
            message: "Could not add product to wishlist"
        });
    }
});

// REMOVE PRODUCT FROM WISHLIST
router.delete("/:productId", protect, async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.wishlist = user.wishlist.filter(
            id => id.toString() !== productId
        );

        await user.save();
        await user.populate("wishlist");

        res.status(200).json({
            message: "Product removed from wishlist",
            wishlist: user.wishlist
        });

    } catch (error) {
        console.error("Remove wishlist error:", error);

        res.status(500).json({
            message: "Could not remove product from wishlist"
        });
    }
});

module.exports = router;
