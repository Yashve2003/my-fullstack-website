
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();


const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// ADMIN: Get all customer reviews
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name email")
      .populate("product", "name")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      reviews,
      totalReviews: reviews.length,
    });

  } catch (error) {
    console.error("Admin review fetch error:", error);

    res.status(500).json({
      message: "Could not fetch customer reviews.",
    });
  }
});

// ADMIN: Delete any customer review
router.delete("/admin/:reviewId", protect, adminOnly, async (req, res) => {
  try {
    const { reviewId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        message: "Invalid review ID.",
      });
    }

    const review = await Review.findByIdAndDelete(reviewId);

    if (!review) {
      return res.status(404).json({
        message: "Review not found.",
      });
    }

    res.status(200).json({
      message: "Review deleted successfully.",
    });

  } catch (error) {
    console.error("Admin review deletion error:", error);

    res.status(500).json({
      message: "Could not delete review.",
    });
  }
});

// Get all reviews for one product
router.get("/:productId", async (req, res) => {
  try {
    const reviews = await Review.find({
      product: req.params.productId,
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;

    const averageRating =
      totalReviews === 0
        ? 0
        : reviews.reduce((total, review) => total + review.rating, 0) /
          totalReviews;

    res.json({
      reviews,
      totalReviews,
      averageRating: Number(averageRating.toFixed(1)),
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch product reviews.",
    });
  }
});

// Submit a verified-purchase product review
router.post("/:productId", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5 stars.",
      });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({
        message: "Please write your review.",
      });
    }

    const product = await Product.findById(req.params.productId);

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    // Check whether this customer has a delivered order
    // containing this product.
    const deliveredOrder = await Order.findOne({
      user: req.user._id,
      status: "Delivered",
      "items.product": product._id,
    });

    if (!deliveredOrder) {
      return res.status(403).json({
        message: "You can review this product only after your order has been delivered.",
      });
    }

    const existingReview = await Review.findOne({
      product: product._id,
      user: req.user._id,
    });

    if (existingReview) {
      return res.status(400).json({
        message: "You have already reviewed this product.",
      });
    }

const review = await Review.create({
  product: product._id,
  user: req.user._id,
  rating: Number(rating),
  comment: comment.trim(),
  verifiedPurchase: true,
});

    const populatedReview = await Review.findById(review._id)
      .populate("user", "name");

    res.status(201).json({
      message: "Verified purchase review submitted successfully.",
      review: populatedReview,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You have already reviewed this product.",
      });
    }

    console.error("Review submission error:", error);

    res.status(500).json({
      message: "Could not submit review.",
    });
  }
});

// Edit your own review
router.put("/:reviewId", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5 stars.",
      });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({
        message: "Please write a review.",
      });
    }

    const review = await Review.findOne({
      _id: req.params.reviewId,
      user: req.user._id,
    });

    if (!review) {
      return res.status(404).json({
        message: "Review not found.",
      });
    }

    review.rating = Number(rating);
    review.comment = comment.trim();

    await review.save();

    const updatedReview = await Review.findById(review._id)
      .populate("user", "name");

    res.json({
      message: "Review updated successfully.",
      review: updatedReview,
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not update review.",
    });
  }
});

// Delete your own review
router.delete("/:reviewId", protect, async (req, res) => {
  try {
    const review = await Review.findOneAndDelete({
      _id: req.params.reviewId,
      user: req.user._id,
    });

    if (!review) {
      return res.status(404).json({
        message: "Review not found.",
      });
    }

    res.json({
      message: "Review deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not delete review.",
    });
  }
});

module.exports = router;
