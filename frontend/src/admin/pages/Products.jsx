import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
// Read CSV correctly, including commas and quotation marks inside cells.
function parseCSVText(text) {
  const rows = [];
  let row = [];
  let field = "";
  let insideQuotes = false;

  text = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (insideQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"' && field.length === 0) {
        insideQuotes = true;
      } else if (char === ",") {
        row.push(field);
        field = "";
      } else if (char === "\n") {
        row.push(field);

        if (row.some((cell) => cell.trim() !== "")) {
          rows.push(row);
        }

        row = [];
        field = "";
      } else if (char !== "\r") {
        field += char;
      }
    }
  }

  if (insideQuotes) {
    throw new Error("The CSV file contains an unfinished quotation mark.");
  }

  if (field !== "" || row.length > 0) {
    row.push(field);

    if (row.some((cell) => cell.trim() !== "")) {
      rows.push(row);
    }
  }

  return rows;
}
function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sort, setSort] = useState("default");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const [importPreview, setImportPreview] = useState([]);
const [importFileName, setImportFileName] = useState("");
const [importError, setImportError] = useState("");
const [importLoading, setImportLoading] = useState(false);
const [importResult, setImportResult] = useState(null);

  const navigate = useNavigate();

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in as admin.");
      }

      const response = await fetch(
        "https://my-fullstack-website-039q.onrender.com/api/products/admin/all",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load products.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid product data received.");
      }

      setProducts(data);

    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }
  // READ AND PREVIEW CSV FILE
async function handleImportFile(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  setImportError("");
  setImportResult(null);
  setImportPreview([]);
  setImportFileName("");

  try {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      throw new Error("Please select a CSV file.");
    }

    const text = await file.text();
    const csvRows = parseCSVText(text);

    if (csvRows.length < 2) {
      throw new Error("The CSV file contains no product records.");
    }

    const headers = csvRows[0].map((header) =>
      header.trim().toLowerCase()
    );

    const requiredHeaders = [
      "product name",
      "category",
      "price",
      "description",
      "stock"
    ];

    const missingHeaders = requiredHeaders.filter(
      (header) => !headers.includes(header)
    );

    if (missingHeaders.length > 0) {
      throw new Error(
        `Missing CSV columns: ${missingHeaders.join(", ")}`
      );
    }

    const columnIndex = Object.fromEntries(
      headers.map((header, index) => [header, index])
    );

    const getValue = (row, column) => {
      const index = columnIndex[column];

      return index === undefined
        ? ""
        : String(row[index] ?? "").trim();
    };

    const importedProducts = csvRows
      .slice(1)
      .filter((row) => row.some((cell) => cell.trim() !== ""))
      .map((row) => ({
        productId: getValue(row, "product id"),
        name: getValue(row, "product name"),
        category: getValue(row, "category"),
        price: getValue(row, "price"),
        discountPercentage:
          getValue(row, "discount percentage") || "0",
        stock: getValue(row, "stock"),
        image: getValue(row, "image url"),
        description: getValue(row, "description"),
        status: getValue(row, "status") || "Active"
      }));

    if (importedProducts.length === 0) {
      throw new Error("No valid product rows found in the CSV.");
    }

    if (importedProducts.length > 500) {
      throw new Error("You can import a maximum of 500 products at a time.");
    }

    setImportPreview(importedProducts);
    setImportFileName(file.name);

  } catch (error) {
    setImportError(error.message);
  }

  // Allow selecting the same file again.
  event.target.value = "";
}

// SEND PREVIEWED PRODUCTS TO BACKEND
async function handleImportProducts() {
  if (importPreview.length === 0) return;

  const confirmed = window.confirm(
    `Import ${importPreview.length} products? Products with an existing Product ID will be updated. Rows without an ID will create new products.`
  );

  if (!confirmed) return;

  try {
    setImportLoading(true);
    setImportError("");
    setImportResult(null);

    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please log in as admin.");
    }

    const response = await fetch(
      "https://my-fullstack-website-039q.onrender.com/api/products/bulk-import",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          products: importPreview
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Product import failed."
      );
    }

    setImportResult(data);
    setImportPreview([]);

    // Refresh the product table after importing.
    await loadProducts();

  } catch (error) {
    setImportError(error.message);
  } finally {
    setImportLoading(false);
  }
}

  useEffect(() => {
    loadProducts();
  }, []);

  async function toggleProductStatus(product) {
    const currentlyActive = product.isActive !== false;
    const newStatus = !currentlyActive;

    const confirmed = window.confirm(
      newStatus
        ? `Activate "${product.name}"? Customers will be able to see it again.`
        : `Deactivate "${product.name}"? Customers will no longer see it in the store.`
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in as admin.");
      }

      const response = await fetch(
        `https://my-fullstack-website-039q.onrender.com/api/products/${product._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            isActive: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update product status.");
      }

      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item._id === product._id
            ? { ...item, isActive: newStatus }
            : item
        )
      );

      alert(data.message || "Product status updated successfully!");

    } catch (error) {
      alert(error.message);
    }
  }

  async function deleteProduct(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to permanently delete this product?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in as admin.");
      }

      const response = await fetch(
        `https://my-fullstack-website-039q.onrender.com/api/products/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Delete failed.");
      }

      setProducts((currentProducts) =>
        currentProducts.filter((product) => product._id !== id)
      );

      alert("Product deleted successfully!");

    } catch (error) {
      alert(error.message);
    }
  }

  const categories = [
    "All",
    ...new Set(
      products
        .map((product) => product.category)
        .filter(Boolean)
    )
  ];

  const filteredProducts = products
    .filter((product) =>
      String(product.name || "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .filter((product) =>
      category === "All" || product.category === category
    )
    .filter((product) => {
      const stock = Number(product.stock || 0);

      if (stockFilter === "In Stock") return stock > 5;
      if (stockFilter === "Out of Stock") return stock === 0;
      if (stockFilter === "Low Stock") {
        return stock > 0 && stock <= 5;
      }

      return true;
    })
    .filter((product) => {
      const active = product.isActive !== false;

      if (statusFilter === "Active") return active;
      if (statusFilter === "Inactive") return !active;

      return true;
    })
    .sort((a, b) => {
      if (sort === "low-high") {
        return Number(a.price || 0) - Number(b.price || 0);
      }

      if (sort === "high-low") {
        return Number(b.price || 0) - Number(a.price || 0);
      }

      if (sort === "name") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }

      return 0;
    });
  // SELECT ALL VISIBLE PRODUCTS
  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((product) =>
      selectedIds.includes(product._id)
    );

  function handleSelectAll(checked) {
    const visibleIds = filteredProducts.map(
      (product) => product._id
    );

    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, ...visibleIds])]
        : current.filter((id) => !visibleIds.includes(id))
    );
  }

  function handleSelectProduct(id, checked) {
    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((item) => item !== id)
    );
  }

  // BULK ACTIVATE / DEACTIVATE
  async function bulkSetStatus(isActive) {
    if (selectedIds.length === 0) return;

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please log in as admin.");
      return;
    }

    const selectedProducts = products.filter(
      (product) => selectedIds.includes(product._id)
    );

    const productsToUpdate = selectedProducts.filter(
      (product) => (product.isActive !== false) !== isActive
    );

    if (productsToUpdate.length === 0) {
      alert("All selected products already have this status.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${isActive ? "activate" : "deactivate"
      } ${productsToUpdate.length} selected products?`
    );

    if (!confirmed) return;

    try {
      setBulkLoading(true);

      const results = await Promise.all(
        productsToUpdate.map(async (product) => {
          try {
            const response = await fetch(
              `https://my-fullstack-website-039q.onrender.com/api/products/${product._id}/status`,
              {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ isActive })
              }
            );

            const data = await response.json();

            if (!response.ok) {
              throw new Error(
                data.message || "Status update failed."
              );
            }

            return { id: product._id, success: true };

          } catch (error) {
            return {
              id: product._id,
              success: false,
              message: error.message
            };
          }
        })
      );

      const successfulIds = results
        .filter((result) => result.success)
        .map((result) => result.id);

      const failedCount = results.length - successfulIds.length;

      setProducts((current) =>
        current.map((product) =>
          successfulIds.includes(product._id)
            ? { ...product, isActive }
            : product
        )
      );

      setSelectedIds((current) =>
        current.filter((id) => !successfulIds.includes(id))
      );

      alert(
        `${successfulIds.length} product(s) updated successfully.` +
        (failedCount > 0
          ? ` ${failedCount} product(s) could not be updated.`
          : "")
      );

    } finally {
      setBulkLoading(false);
    }
  }
  // EXPORT ALL PRODUCTS TO CSV
  function exportProducts() {
    const headers = [
      "Product ID",
      "Product Name",
      "Category",
      "Price",
      "Discount Percentage",
      "Stock",
      "Image URL",
      "Description",
      "Status"
    ];

    const rows = products.map((product) => [
      product._id,
      product.name,
      product.category,
      Number(product.price || 0),
      Number(product.discountPercentage || 0),
      Number(product.stock || 0),
      product.image || "",
      product.description || "",
      product.isActive === false ? "Inactive" : "Active"
    ]);

    const escapeCSV = (value) => {
      let text = String(value ?? "");

      if (/^[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCSV).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `my-store-products-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }
  const activeProducts = products.filter(
    (product) => product.isActive !== false
  ).length;

  const inactiveProducts = products.length - activeProducts;

  const lowStockProducts = products.filter(
    (product) =>
      Number(product.stock || 0) > 0 &&
      Number(product.stock || 0) <= 5
  ).length;

  const outOfStockProducts = products.filter(
    (product) => Number(product.stock || 0) === 0
  ).length;

  return (
    <div className="products-page">

      <div className="page-heading">
        <div>
          <h1>Products Management</h1>
          <p>Manage all products in your store.</p>
        </div>

        <button
          className="add-product-button"
          onClick={() => navigate("/admin/add-product")}
        >
          + Add Product
        </button>
      </div>

      {/* PRODUCT SUMMARY */}
      <div className="stats-grid">

        <div className="stat-card">
          <p>Total Products</p>
          <h2>{loading ? "..." : products.length}</h2>
          <span>All products in your catalogue</span>
        </div>

        <div className="stat-card">
          <p>Active Products</p>
          <h2>{loading ? "..." : activeProducts}</h2>
          <span>Visible to customers</span>
        </div>

        <div className="stat-card">
          <p>Inactive Products</p>
          <h2>{loading ? "..." : inactiveProducts}</h2>
          <span>Hidden from customers</span>
        </div>

        <div className="stat-card">
          <p>Low / Out of Stock</p>
          <h2>
            {loading
              ? "..."
              : lowStockProducts + outOfStockProducts}
          </h2>
          <span>
            {lowStockProducts} low stock · {outOfStockProducts} out of stock
          </span>
        </div>

      </div>

      <div className="products-table-card">

        <div className="products-table-heading">
          <div>
            <h2>All Products ({filteredProducts.length})</h2>
            <p>
              Showing {filteredProducts.length} of {products.length} products
            </p>
          </div>

          <button
            className="products-export-button"
            onClick={exportProducts}
            disabled={loading || products.length === 0}
          >
            ↓ Export Products CSV
          </button>
          <label className="products-import-button">
  ↑ Import CSV

  <input
    type="file"
    accept=".csv,text/csv"
    onChange={handleImportFile}
    disabled={importLoading}
  />
</label>
        </div>
{/* CSV IMPORT STATUS */}
{importError && (
  <div className="product-import-error">
    {importError}
  </div>
)}

{importResult && (
  <div className="product-import-result">
    <h3>Import Completed</h3>

    <p>Created: <strong>{importResult.created}</strong></p>
    <p>Updated: <strong>{importResult.updated}</strong></p>
    <p>Failed: <strong>{importResult.failed.length}</strong></p>

    {importResult.failed.length > 0 && (
      <div className="product-import-failures">
        <h4>Rows needing attention</h4>

        {importResult.failed.map((item, index) => (
          <p key={index}>
            Row {item.row}: {item.productName} — {item.message}
          </p>
        ))}
      </div>
    )}
  </div>
)}

{importPreview.length > 0 && (
  <div className="product-import-preview">
    <h3>CSV Import Preview</h3>

    <p>
      File: <strong>{importFileName}</strong>
    </p>

    <p>
      Products ready for import:{" "}
      <strong>{importPreview.length}</strong>
    </p>

    <div className="table-wrapper">
      <table className="admin-products-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Discount</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Import Type</th>
          </tr>
        </thead>

        <tbody>
          {importPreview.slice(0, 10).map((item, index) => (
            <tr key={index}>
              <td>{item.name || "Missing name"}</td>
              <td>{item.category || "—"}</td>
              <td>₹{item.price || "—"}</td>
              <td>{item.discountPercentage}%</td>
              <td>{item.stock || "—"}</td>
              <td>{item.status}</td>
              <td>
                {item.productId ? "Update" : "Create"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {importPreview.length > 10 && (
      <p>
        Showing first 10 of {importPreview.length} products.
      </p>
    )}

    <div className="product-import-actions">
      <button
        className="product-import-confirm"
        onClick={handleImportProducts}
        disabled={importLoading}
      >
        {importLoading ? "Importing..." : "Confirm Import"}
      </button>

      <button
        className="product-import-cancel"
        onClick={() => {
          setImportPreview([]);
          setImportFileName("");
          setImportError("");
        }}
        disabled={importLoading}
      >
        Cancel
      </button>
    </div>
  </div>
)}

{/* SEARCH AND FILTERS */}
<div className="product-filters"></div>
        {/* SEARCH AND FILTERS */}
        <div className="product-filters">

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Categories" : item}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
          >
            <option value="All">All Stock</option>
            <option value="In Stock">In Stock (6+)</option>
            <option value="Low Stock">Low Stock (1–5)</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="default">Default Sorting</option>
            <option value="low-high">Price: Low to High</option>
            <option value="high-low">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>

        </div>
        {/* BULK PRODUCT ACTIONS */}
        <div className="product-bulk-toolbar">

          <label className="product-select-all">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={(e) => handleSelectAll(e.target.checked)}
            />
            Select all visible
          </label>

          <span className="product-selected-count">
            {selectedIds.length} selected
          </span>

          <div className="product-bulk-actions">

            <button
              onClick={() => bulkSetStatus(true)}
              disabled={bulkLoading || selectedIds.length === 0}
            >
              Activate Selected
            </button>

            <button
              onClick={() => bulkSetStatus(false)}
              disabled={bulkLoading || selectedIds.length === 0}
            >
              Deactivate Selected
            </button>

            <button
              onClick={() => setSelectedIds([])}
              disabled={bulkLoading || selectedIds.length === 0}
            >
              Clear Selection
            </button>

          </div>
        </div>
        {loading && <p>Loading products...</p>}
        {error && <p className="error">{error}</p>}

        {!loading && !error && (
          <div className="table-wrapper">
            <table className="admin-products-table">

              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      aria-label="Select all visible products"
                    />
                  </th>
                  <th>Image</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const active = product.isActive !== false;
                  const stock = Number(product.stock || 0);

                  return (
                    <tr key={product._id}>

                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(product._id)}
                          onChange={(e) =>
                            handleSelectProduct(product._id, e.target.checked)
                          }
                          aria-label={`Select ${product.name}`}
                        />
                      </td>

                      <td>
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            style={{
                              width: "65px",
                              height: "65px",
                              objectFit: "cover",
                              borderRadius: "8px"
                            }}
                          />
                        ) : (
                          <span>No image</span>
                        )}
                      </td>

                      <td>{product.name}</td>
                      <td>{product.category}</td>

                      <td>
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      </td>

                      <td>
                        <span
                          className={`product-stock-badge ${stock === 0
                            ? "stock-out"
                            : stock <= 5
                              ? "stock-low"
                              : "stock-available"
                            }`}
                        >
                          {stock === 0
                            ? "Out of Stock"
                            : stock <= 5
                              ? `Low: ${stock}`
                              : stock}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`product-status-badge ${active
                            ? "product-status-active"
                            : "product-status-inactive"
                            }`}
                        >
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="product-actions">

                          <button
                            className="edit-button"
                            onClick={() =>
                              navigate(`/admin/edit-product/${product._id}`)
                            }
                          >
                            Edit
                          </button>

                          <button
                            className="product-toggle-button"
                            onClick={() => toggleProductStatus(product)}
                          >
                            {active ? "Deactivate" : "Activate"}
                          </button>

                          <button
                            className="delete-button"
                            onClick={() => deleteProduct(product._id)}
                          >
                            Delete
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}

                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan="8">
                      No matching products found.
                    </td>
                  </tr>
                )}
              </tbody>

            </table>
          </div>
        )}

      </div>
    </div>
  );
}

export default Products;