
const express = require("express");
const router = express.Router();

const Notification = require("../models/Notification");
const { protect } = require("../middleware/authMiddleware");

// Get all notifications for logged-in customer
router.get("/", protect, async (req, res) => {
    try {
        const notifications = await Notification.find({
            user: req.user._id,
        })
            .populate("order", "status totalAmount")
            .sort({ createdAt: -1 });

        const unreadCount = await Notification.countDocuments({
            user: req.user._id,
            isRead: false,
        });

        res.json({
            notifications,
            unreadCount,
        });
    } catch (error) {
        res.status(500).json({
            message: "Could not fetch notifications.",
        });
    }
});

// Mark one notification as read
router.patch("/:id/read", protect, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user._id,
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found.",
            });
        }

        res.json({
            message: "Notification marked as read.",
            notification,
        });
    } catch (error) {
        res.status(500).json({
            message: "Could not update notification.",
        });
    }
});

// Mark all notifications as read
router.patch("/read-all", protect, async (req, res) => {
    try {
        await Notification.updateMany(
            {
                user: req.user._id,
                isRead: false,
            },
            { isRead: true }
        );

        res.json({
            message: "All notifications marked as read.",
        });
    } catch (error) {
        res.status(500).json({
            message: "Could not update notifications.",
        });
    }
});

// Delete one notification
router.delete("/:id", protect, async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found.",
            });
        }

        res.json({
            message: "Notification deleted successfully.",
        });
    } catch (error) {
        res.status(500).json({
            message: "Could not delete notification.",
        });
    }
});

module.exports = router;
