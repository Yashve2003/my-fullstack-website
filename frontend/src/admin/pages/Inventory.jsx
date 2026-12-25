import { useEffect, useState } from "react";

function Inventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadProducts() {
    try {
      const response = await fetch(
        "https://my-fullstack-website-039q.onrender.com/api/products"
      );

      if (!response.ok) {
        throw new Error("Could not load inventory");
      }

      const data = await response.json();
      setProducts(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function changeStock(product, amount) {
    const newStock = Number(product.stock) + amount;

    if (newStock < 0) {
      alert("Stock cannot be less than zero.");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://my-fullstack-website-039q.onrender.com/api/products/${product._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            stock: newStock
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Stock update failed");
      }

      setProducts((currentProducts) =>
        currentProducts.map((item) =>
          item._id === product._id
            ? { ...item, stock: newStock }
            : item
        )
      );

    } catch (error) {
      alert(error.message);
    }
  }

  const totalUnits = products.reduce(
    (total, product) =>
      total + Number(product.stock || 0),
    0
  );

  const lowStockCount = products.filter(
    (product) =>
      Number(product.stock) > 0 &&
      Number(product.stock) <= 5
  ).length;

  const outOfStockCount = products.filter(
    (product) => Number(product.stock) === 0
  ).length;

  return (
    <div className="products-page inventory-page">

      <div className="page-heading">
        <h1>Inventory Management</h1>
        <p>Monitor and manage your product stock.</p>
      </div>

      {/* INVENTORY SUMMARY */}

      <div className="inventory-summary-grid">

        <div className="inventory-summary-card">
          <p>Total Products</p>
          <h2>{loading ? "..." : products.length}</h2>
          <span>Products in your catalogue</span>
        </div>

        <div className="inventory-summary-card">
          <p>Total Units in Stock</p>
          <h2>{loading ? "..." : totalUnits}</h2>
          <span>Available inventory quantity</span>
        </div>

        <div className="inventory-summary-card">
          <p>Low Stock</p>
          <h2>{loading ? "..." : lowStockCount}</h2>
          <span>Products with 1–5 units</span>
        </div>

        <div className="inventory-summary-card">
          <p>Out of Stock</p>
          <h2>{loading ? "..." : outOfStockCount}</h2>
          <span>Products needing restocking</span>
        </div>

      </div>

      {/* INVENTORY TABLE */}

      <div className="products-table-card inventory-table-card">

        <div className="inventory-table-heading">
          <div>
            <h2>Current Inventory</h2>
            <p>Manage stock quantities for all products.</p>
          </div>

          <span className="inventory-product-count">
            {products.length} Products
          </span>
        </div>

        {loading && <p>Loading inventory...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && (
          <div className="table-wrapper inventory-table-wrapper">

            <table className="admin-products-table">

              <thead>
                <tr>
                  <th>Product</th>
                  <th>Current Stock</th>
                  <th>Status</th>
                  <th>Adjust Stock</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => {

                  const stock = Number(product.stock || 0);

                  const stockStatus =
                    stock === 0
                      ? "inventory-stock-out"
                      : stock <= 5
                      ? "inventory-stock-low"
                      : "inventory-stock-available";

                  return (
                    <tr key={product._id}>

                      <td className="inventory-product-name">
                        {product.name}
                      </td>

                      <td>
                        <strong className="inventory-stock-number">
                          {stock}
                        </strong>
                        <span className="inventory-stock-unit">
                          pieces
                        </span>
                      </td>

                      <td>
                        <span
                          className={`inventory-stock-status ${stockStatus}`}
                        >
                          {stock === 0
                            ? "Out of Stock"
                            : stock <= 5
                            ? "Low Stock"
                            : "In Stock"}
                        </span>
                      </td>

                      <td>
                        <div className="inventory-stock-actions">

                          <button
                            type="button"
                            className="inventory-add-button"
                            onClick={() => changeStock(product, 1)}
                          >
                            + Add 1
                          </button>

                          <button
                            type="button"
                            className="inventory-remove-button"
                            onClick={() => changeStock(product, -1)}
                            disabled={stock === 0}
                          >
                            − Remove 1
                          </button>

                        </div>
                      </td>

                    </tr>
                  );
                })}

                {products.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      No products found.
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

export default Inventory;