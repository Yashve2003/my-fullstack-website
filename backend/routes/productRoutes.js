const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const { protect, adminOnly } = require("../middleware/authMiddleware");




// ADMIN: Bulk import products from CSV
router.post("/bulk-import", protect, adminOnly, async (req, res) => {
    try {
        const rows = req.body.products;

        if (!Array.isArray(rows) || rows.length === 0) {
            return res.status(400).json({
                message: "No products were provided."
            });
        }

        if (rows.length > 500) {
            return res.status(400).json({
                message: "You can import a maximum of 500 products at a time."
            });
        }

        let created = 0;
        let updated = 0;
        const failed = [];

        for (let index = 0; index < rows.length; index++) {
            try {
                const row = rows[index];
                const rowNumber = index + 2;

                const name = String(row.name || "").trim();
                const category = String(row.category || "").trim();
                const description = String(row.description || "").trim();

                const price = Number(row.price);
                const discountPercentage =
                    row.discountPercentage === "" ||
                    row.discountPercentage === undefined
                        ? 0
                        : Number(row.discountPercentage);

                const stock =
                    row.stock === "" || row.stock === undefined
                        ? 0
                        : Number(row.stock);

                const image = String(row.image || "").trim();

                const productId = String(row.productId || "").trim();

                const status = String(row.status || "Active")
                    .trim()
                    .toLowerCase();

                if (!name || !category || !description) {
                    throw new Error(
                        "Name, category and description are required."
                    );
                }

                if (
                    row.price === "" ||
                    !Number.isFinite(price) ||
                    price < 0
                ) {
                    throw new Error("Invalid product price.");
                }

                if (
                    !Number.isFinite(discountPercentage) ||
                    discountPercentage < 0 ||
                    discountPercentage > 100
                ) {
                    throw new Error(
                        "Discount must be between 0 and 100."
                    );
                }

                if (
                    !Number.isInteger(stock) ||
                    stock < 0
                ) {
                    throw new Error(
                        "Stock must be a whole number greater than or equal to 0."
                    );
                }

                if (!["active", "inactive"].includes(status)) {
                    throw new Error(
                        "Status must be Active or Inactive."
                    );
                }

                if (
                    image &&
                    !/^https?:\/\/\S+$/i.test(image)
                ) {
                    throw new Error(
                        "Image must be a valid HTTP or HTTPS URL."
                    );
                }

                const productData = {
                    name,
                    price,
                    discountPercentage,
                    description,
                    category,
                    stock,
                    image,
                    isActive: status === "active"
                };

                if (productId) {
                    const existingProduct = await Product.findById(
                        productId
                    );

                    if (!existingProduct) {
                        throw new Error(
                            "Product ID was not found."
                        );
                    }

                    await Product.findByIdAndUpdate(
                        productId,
                        { $set: productData },
                        {
                            new: true,
                            runValidators: true
                        }
                    );

                    updated++;

                } else {
                    await Product.create(productData);
                    created++;
                }

            } catch (rowError) {
                failed.push({
                    row: index + 2,
                    productName: rows[index]?.name || "Unknown product",
                    message: rowError.message
                });
            }
        }

        res.status(200).json({
            message: "Product import completed.",
            created,
            updated,
            failed,
            totalProcessed: rows.length
        });

    } catch (error) {
        console.error("Product CSV import error:", error);

        res.status(500).json({
            message: "Could not import products."
        });
    }
});

// CREATE: Add a product
router.post("/", protect, adminOnly, async (req, res) => {
    try {
        const product = new Product(req.body);
        const savedProduct = await product.save();

        res.status(201).json({
            message: "Product added successfully!",
            product: savedProduct
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});




// ADMIN: Get all products, including inactive products
router.get("/admin/all", protect, adminOnly, async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });

        res.json(products);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// ADMIN: Get one product, including inactive products
router.get("/admin/:id", protect, adminOnly, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json(product);
    } catch (error) {
        res.status(400).json({
            message: "Invalid product ID"
        });
    }
});

// DASHBOARD STATISTICS
router.get("/stats", protect, adminOnly, async (req, res) => {
    try {
        const products = await Product.find();

        const totalProducts = products.length;

        const totalUnits = products.reduce(
            (total, product) => total + product.stock,
            0
        );

        const inventoryValue = products.reduce(
            (total, product) => total + product.price * product.stock,
            0
        );

        const lowStockProducts = products.filter(
            (product) => product.stock <= 5
        ).length;

        res.json({
            totalProducts,
            totalUnits,
            inventoryValue,
            lowStockProducts
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// READ: Customers can see active products only.
// Products without an isActive field are treated as active.
router.get("/", async (req, res) => {
    try {
        const products = await Product.find({
            isActive: { $ne: false }
        });

        res.json(products);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// ADMIN: Activate or deactivate a product
router.patch("/:id/status", protect, adminOnly, async (req, res) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "Please provide a valid product status."
            });
        }

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: { isActive } },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        res.json({
            message: isActive
                ? "Product activated successfully!"
                : "Product deactivated successfully!",
            product
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// READ: Get one active product for customers
router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findOne({
            _id: req.params.id,
            isActive: { $ne: false }
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json(product);
    } catch (error) {
        res.status(400).json({
            message: "Invalid product ID"
        });
    }
});

// UPDATE: Update a product
router.put("/:id", protect, adminOnly, async (req, res) => {
    try {
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json({
            message: "Product updated successfully!",
            product: updatedProduct
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// DELETE: Delete a product
router.delete("/:id", protect, adminOnly, async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(
            req.params.id
        );

        if (!deletedProduct) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json({
            message: "Product deleted successfully!"
        });
    } catch (error) {
        res.status(400).json({
            message: "Invalid product ID"
        });
    }
});

module.exports = router;