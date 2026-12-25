
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    // PRODUCT DISCOUNT
    discountPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },

    description: {
        type: String,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    stock: {
        type: Number,
        default: 0,
        min: 0
    },

    image: {
        type: String,
        default: ""
    },

    // PRODUCT VISIBILITY STATUS
    isActive: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
