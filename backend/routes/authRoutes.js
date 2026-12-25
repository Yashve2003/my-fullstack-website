
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

const User = require("../models/User");
const Order = require("../models/Order");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// REGISTER
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "customer"
        });

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role || "customer"
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Enter email and password"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});
// GET LOGGED-IN CUSTOMER PROFILE
router.get("/profile", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("name email phone role createdAt")
            .lean();

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile fetched successfully",
            user
        });

    } catch (error) {
        console.error("Profile fetch error:", error);

        res.status(500).json({
            message: "Could not fetch profile"
        });
    }
});


// UPDATE LOGGED-IN CUSTOMER PROFILE
router.put("/profile", protect, async (req, res) => {
    try {
        const { name, phone } = req.body;

        // Validate name
        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Name is required"
            });
        }

        // Validate phone number
        const cleanPhone = String(phone || "").trim();

        if (cleanPhone) {
            const digitsOnly = cleanPhone.replace(/\D/g, "");

            if (digitsOnly.length < 7 || digitsOnly.length > 15) {
                return res.status(400).json({
                    message: "Enter a valid phone number"
                });
            }
        }

        // Update only the logged-in user's profile
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            {
                name: name.trim(),
                phone: cleanPhone
            },
            {
                new: true,
                runValidators: true
            }
        ).select("name email phone role createdAt");

        if (!updatedUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile updated successfully!",
            user: updatedUser
        });

    } catch (error) {
        console.error("Profile update error:", error);

        res.status(500).json({
            message: "Could not update profile"
        });
    }
});


// ==========================================
// CUSTOMER SAVED ADDRESS APIs
// ==========================================

// GET ALL SAVED ADDRESSES
router.get("/addresses", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("addresses")
            .lean();

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user.addresses || []);

    } catch (error) {
        console.error("Fetch addresses error:", error);

        res.status(500).json({
            message: "Could not fetch addresses"
        });
    }
});


// ADD NEW ADDRESS
router.post("/addresses", protect, async (req, res) => {
    try {
        const {
            label,
            name,
            phone,
            email,
            address,
            city,
            state,
            pincode
        } = req.body;

        if (
            !name?.trim() ||
            !phone?.trim() ||
            !address?.trim() ||
            !city?.trim() ||
            !state?.trim() ||
            !pincode?.trim()
        ) {
            return res.status(400).json({
                message: "Please fill all required address fields"
            });
        }

        const digitsOnly = phone.replace(/\D/g, "");

        if (digitsOnly.length < 7 || digitsOnly.length > 15) {
            return res.status(400).json({
                message: "Enter a valid phone number"
            });
        }

        if (!/^\d{6}$/.test(pincode.trim())) {
            return res.status(400).json({
                message: "Enter a valid 6-digit PIN code"
            });
        }

        if (label && !["Home", "Work", "Other"].includes(label)) {
            return res.status(400).json({
                message: "Invalid address label"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isFirstAddress = user.addresses.length === 0;

        user.addresses.push({
            label: label || "Home",
            name: name.trim(),
            phone: phone.trim(),
            email: email?.trim() || "",
            address: address.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
            isDefault: isFirstAddress
        });

        await user.save();

        res.status(201).json({
            message: "Address added successfully!",
            addresses: user.addresses
        });

    } catch (error) {
        console.error("Add address error:", error);

        res.status(500).json({
            message: "Could not add address"
        });
    }
});


// EDIT SAVED ADDRESS
router.put("/addresses/:id", protect, async (req, res) => {
    try {
        const addressId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(addressId)) {
            return res.status(400).json({
                message: "Invalid address ID"
            });
        }

        const {
            label,
            name,
            phone,
            email,
            address,
            city,
            state,
            pincode
        } = req.body;

        if (
            !name?.trim() ||
            !phone?.trim() ||
            !address?.trim() ||
            !city?.trim() ||
            !state?.trim() ||
            !pincode?.trim()
        ) {
            return res.status(400).json({
                message: "Please fill all required address fields"
            });
        }

        const digitsOnly = phone.replace(/\D/g, "");

        if (digitsOnly.length < 7 || digitsOnly.length > 15) {
            return res.status(400).json({
                message: "Enter a valid phone number"
            });
        }

        if (!/^\d{6}$/.test(pincode.trim())) {
            return res.status(400).json({
                message: "Enter a valid 6-digit PIN code"
            });
        }

        if (label && !["Home", "Work", "Other"].includes(label)) {
            return res.status(400).json({
                message: "Invalid address label"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const savedAddress = user.addresses.id(addressId);

        if (!savedAddress) {
            return res.status(404).json({
                message: "Address not found"
            });
        }

        savedAddress.label = label || "Home";
        savedAddress.name = name.trim();
        savedAddress.phone = phone.trim();
        savedAddress.email = email?.trim() || "";
        savedAddress.address = address.trim();
        savedAddress.city = city.trim();
        savedAddress.state = state.trim();
        savedAddress.pincode = pincode.trim();

        await user.save();

        res.status(200).json({
            message: "Address updated successfully!",
            addresses: user.addresses
        });

    } catch (error) {
        console.error("Edit address error:", error);

        res.status(500).json({
            message: "Could not update address"
        });
    }
});


// DELETE SAVED ADDRESS
router.delete("/addresses/:id", protect, async (req, res) => {
    try {
        const addressId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(addressId)) {
            return res.status(400).json({
                message: "Invalid address ID"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const savedAddress = user.addresses.id(addressId);

        if (!savedAddress) {
            return res.status(404).json({
                message: "Address not found"
            });
        }

        const wasDefault = savedAddress.isDefault;

        savedAddress.deleteOne();

        // Make another address default if the default was deleted
        if (wasDefault && user.addresses.length > 0) {
            user.addresses[0].isDefault = true;
        }

        await user.save();

        res.status(200).json({
            message: "Address deleted successfully!",
            addresses: user.addresses
        });

    } catch (error) {
        console.error("Delete address error:", error);

        res.status(500).json({
            message: "Could not delete address"
        });
    }
});


// SET DEFAULT ADDRESS
router.patch("/addresses/:id/default", protect, async (req, res) => {
    try {
        const addressId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(addressId)) {
            return res.status(400).json({
                message: "Invalid address ID"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const selectedAddress = user.addresses.id(addressId);

        if (!selectedAddress) {
            return res.status(404).json({
                message: "Address not found"
            });
        }

        user.addresses.forEach((item) => {
            item.isDefault = item._id.equals(selectedAddress._id);
        });

        await user.save();

        res.status(200).json({
            message: "Default address updated successfully!",
            addresses: user.addresses
        });

    } catch (error) {
        console.error("Default address error:", error);

        res.status(500).json({
            message: "Could not update default address"
        });
    }
});


// GET ALL CUSTOMERS - ADMIN ONLY
router.get("/customers", protect, adminOnly, async (req, res) => {
    try {
        const customers = await User.find({
            role: "customer"
        })
            .select("name email createdAt")
            .sort({ createdAt: -1 })
            .lean();

        const orderStats = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "Cancelled" }
                }
            },
            {
                $group: {
                    _id: "$user",
                    totalOrders: { $sum: 1 },
                    totalSpent: { $sum: "$totalAmount" }
                }
            }
        ]);

        const statsMap = new Map(
            orderStats.map((item) => [
                String(item._id),
                {
                    totalOrders: item.totalOrders,
                    totalSpent: item.totalSpent
                }
            ])
        );

        const customerList = customers.map((customer) => {
            const stats = statsMap.get(String(customer._id));

            return {
                _id: customer._id,
                name: customer.name,
                email: customer.email,
                createdAt: customer.createdAt,
                totalOrders: stats?.totalOrders || 0,
                totalSpent: stats?.totalSpent || 0
            };
        });

        res.status(200).json(customerList);

    } catch (error) {
        console.error("Customer fetch error:", error);

        res.status(500).json({
            message: "Could not fetch customers"
        });
    }
});

// GET SINGLE CUSTOMER DETAILS - ADMIN ONLY
router.get("/customers/:id", protect, adminOnly, async (req, res) => {
    try {
        const customerId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(customerId)) {
            return res.status(400).json({
                message: "Invalid customer ID"
            });
        }

        const customer = await User.findOne({
            _id: customerId,
            role: "customer"
        })
            .select("name email createdAt")
            .lean();

        if (!customer) {
            return res.status(404).json({
                message: "Customer not found"
            });
        }

        const orders = await Order.find({
            user: customerId
        })
            .sort({ createdAt: -1 })
            .lean();

        const validOrders = orders.filter(
            (order) => order.status !== "Cancelled"
        );

        const totalSpent = validOrders.reduce(
            (sum, order) => sum + Number(order.totalAmount || 0),
            0
        );

        const customerDetails = {
            ...customer,
            totalOrders: validOrders.length,
            totalSpent,
            orders
        };

        res.status(200).json(customerDetails);

    } catch (error) {
        console.error("Customer details error:", error);

        res.status(500).json({
            message: "Could not fetch customer details"
        });
    }
});

module.exports = router;
