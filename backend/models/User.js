
const mongoose = require("mongoose");

// CUSTOMER SAVED ADDRESS SCHEMA
const addressSchema = new mongoose.Schema({
    label: {
        type: String,
        enum: ["Home", "Work", "Other"],
        default: "Home"
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    phone: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        trim: true,
        lowercase: true
    },

    address: {
        type: String,
        required: true,
        trim: true
    },

    city: {
        type: String,
        required: true,
        trim: true
    },

    state: {
        type: String,
        required: true,
        trim: true
    },

    pincode: {
        type: String,
        required: true,
        trim: true
    },

    isDefault: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        phone: {
            type: String,
            trim: true,
            default: ""
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["customer", "admin"],
            default: "customer"
        },

    addresses: {
    type: [addressSchema],
    default: []
},

// CUSTOMER WISHLIST
wishlist: [
    {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
    }
]
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
