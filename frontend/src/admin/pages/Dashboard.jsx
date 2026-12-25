import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalUnits: 0,
    inventoryValue: 0,
    lowStockProducts: 0
  });

  const [orders, setOrders] = useState([]);
  const [inventoryAlerts, setInventoryAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchStats() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in as admin.");
        }

        const headers = {
          Authorization: `Bearer ${token}`
        };

 const [productResponse, orderResponse, inventoryResponse] =
  await Promise.all([
    fetch("https://my-fullstack-website-039q.onrender.com/api/products/stats", {
      headers
    }),

    fetch("https://my-fullstack-website-039q.onrender.com/api/orders", {
      headers
    }),

    fetch("https://my-fullstack-website-039q.onrender.com/api/products/admin/all", {
      headers
    })
  ]);

        if (!productResponse.ok) {
          throw new Error("Unable to load product statistics.");
        }

        if (!orderResponse.ok) {
          throw new Error("Unable to load customer orders.");
        }
if (!inventoryResponse.ok) {
  throw new Error("Unable to load stock alerts.");
}
        const productData = await productResponse.json();
        const orderData = await orderResponse.json();
const inventoryData = await inventoryResponse.json();

const alertProducts = Array.isArray(inventoryData)
  ? inventoryData
      .filter((product) => Number(product.stock || 0) <= 5)
      .sort(
        (a, b) =>
          Number(a.stock || 0) - Number(b.stock || 0)
      )
  : [];
        const orderList = Array.isArray(orderData)
          ? orderData
          : Array.isArray(orderData.orders)
            ? orderData.orders
            : [];

        setStats(productData);
        setOrders(orderList);
setInventoryAlerts(alertProducts);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const money = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  const getOrderDate = (order) => {
    if (!order.createdAt) return null;

    const date = new Date(order.createdAt);

    return Number.isNaN(date.getTime()) ? null : date;
  };

  // Cancelled orders are excluded from revenue.
  const revenueOrders = orders.filter(
    (order) => order.status !== "Cancelled"
  );

  const totalRevenue = revenueOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  const today = new Date();
  const todayString = today.toDateString();

  const todayRevenue = revenueOrders.reduce((total, order) => {
    const date = getOrderDate(order);

    return date && date.toDateString() === todayString
      ? total + Number(order.totalAmount || 0)
      : total;
  }, 0);

  const monthlyRevenue = revenueOrders.reduce((total, order) => {
    const date = getOrderDate(order);

    return date &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
      ? total + Number(order.totalAmount || 0)
      : total;
  }, 0);

  const averageOrderValue = revenueOrders.length
    ? totalRevenue / revenueOrders.length
    : 0;

  const totalDiscounts = revenueOrders.reduce((total, order) => {
    const discount = Number(
      order.totalDiscount ??
      (
        Number(order.productDiscount || 0) +
        Number(order.couponDiscount || 0)
      )
    );

    return total + discount;
  }, 0);

  // Order status counts
  const orderStats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter(
      (order) => order.status === "Pending"
    ).length,
    processingOrders: orders.filter(
      (order) => order.status === "Processing"
    ).length,
    shippedOrders: orders.filter(
      (order) => order.status === "Shipped"
    ).length,
    deliveredOrders: orders.filter(
      (order) => order.status === "Delivered"
    ).length,
    cancelledOrders: orders.filter(
      (order) => order.status === "Cancelled"
    ).length
  };

  // Revenue for the last seven days
  const dailyRevenue = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));

    const revenue = revenueOrders.reduce((total, order) => {
      const orderDate = getOrderDate(order);

      return orderDate &&
        orderDate.toDateString() === date.toDateString()
        ? total + Number(order.totalAmount || 0)
        : total;
    }, 0);

    return {
      label: date.toLocaleDateString("en-IN", {
        weekday: "short"
      }),
      revenue
    };
  });

  const maximumDailyRevenue = Math.max(
    ...dailyRevenue.map((day) => day.revenue),
    1
  );

  // Best-selling products
  const productSales = {};

  revenueOrders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const name =
        item.name ||
        item.productName ||
        item.product?.name ||
        "Product";

      if (!productSales[name]) {
        productSales[name] = {
          name,
          quantity: 0,
          revenue: 0
        };
      }

      const quantity = Number(item.quantity || 0);
      const price = Number(item.price || 0);

      productSales[name].quantity += quantity;
      productSales[name].revenue += price * quantity;
    });
  });

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // Latest five orders
  const recentOrders = [...orders]
    .sort((a, b) => {
      const dateA = getOrderDate(a)?.getTime() || 0;
      const dateB = getOrderDate(b)?.getTime() || 0;

      return dateB - dateA;
    })
    .slice(0, 5);

  return (
    <div className="dashboard-page">

      {/* PAGE HEADING */}
      <div className="page-heading">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Here's what's happening with your store.</p>
        </div>
      </div>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* STORE STATISTICS */}
      <div className="stats-grid">

        <div className="stat-card">
          <p>Total Products</p>
          <h2>
            {loading ? "..." : stats.totalProducts}
          </h2>
          <span>Products in your store</span>
        </div>

        <div className="stat-card">
          <p>Total Sales</p>
          <h2>
            {loading ? "..." : money(totalRevenue)}
          </h2>
          <span>Non-cancelled order value</span>
        </div>

        <div className="stat-card">
          <p>Inventory Value</p>
          <h2>
            {loading ? "..." : money(stats.inventoryValue)}
          </h2>
          <span>Based on current stock</span>
        </div>

        <div className="stat-card">
          <p>Low Stock</p>
          <h2>
            {loading ? "..." : stats.lowStockProducts}
          </h2>
          <span>Products needing attention</span>
        </div>

      </div>
      {/* AUTOMATIC STOCK ALERTS */}
      <div className="dashboard-stock-alerts">

        <div className="dashboard-stock-heading">
          <div>
            <h2>Inventory Alerts</h2>
            <p>Products that need restocking.</p>
          </div>

          <Link
            to="/admin/inventory"
            className="dashboard-stock-view-all"
          >
            Manage Inventory →
          </Link>
        </div>

        {loading ? (
          <p>Checking product stock...</p>
        ) : inventoryAlerts.length === 0 ? (
          <div className="dashboard-stock-empty">
            <span>✓</span>
            <div>
              <strong>All products are sufficiently stocked.</strong>
              <p>No products currently have 5 or fewer units.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="dashboard-stock-summary">
              <strong>{inventoryAlerts.length}</strong>
              <span>
                product{inventoryAlerts.length !== 1 ? "s" : ""} need
                {inventoryAlerts.length === 1 ? "s" : ""} attention
              </span>
            </div>

            <div className="dashboard-stock-list">

              {inventoryAlerts.map((product) => {
                const stock = Number(product.stock || 0);
                const outOfStock = stock === 0;

                return (
                  <div
                    className="dashboard-stock-item"
                    key={product._id}
                  >
                    <div className="dashboard-stock-product">
                      <strong>{product.name}</strong>
                      <span>{product.category}</span>
                    </div>

                    <div className="dashboard-stock-details">

                      <span
                        className={
                          outOfStock
                            ? "dashboard-stock-badge stock-out"
                            : "dashboard-stock-badge stock-low"
                        }
                      >
                        {outOfStock
                          ? "Out of Stock"
                          : "Low Stock"}
                      </span>

                      <strong>
                        {stock} {stock === 1 ? "unit" : "units"} left
                      </strong>

                    </div>
                  </div>
                );
              })}

            </div>
          </>
        )}

      </div>
      {/* SALES ANALYTICS */}
      <div className="dashboard-actions">
        <h2>Sales Analytics</h2>

        <div className="dashboard-analytics-grid">

          <div className="dashboard-analytics-card">
            <p>Today's Revenue</p>
            <h2>{loading ? "..." : money(todayRevenue)}</h2>
            <span>Orders placed today</span>
          </div>

          <div className="dashboard-analytics-card">
            <p>This Month's Revenue</p>
            <h2>{loading ? "..." : money(monthlyRevenue)}</h2>
            <span>Current calendar month</span>
          </div>

          <div className="dashboard-analytics-card">
            <p>Average Order Value</p>
            <h2>{loading ? "..." : money(averageOrderValue)}</h2>
            <span>Average per non-cancelled order</span>
          </div>

          <div className="dashboard-analytics-card">
            <p>Total Discounts Given</p>
            <h2>{loading ? "..." : money(totalDiscounts)}</h2>
            <span>Product and coupon discounts</span>
          </div>

        </div>
      </div>

      {/* REVENUE CHART */}
      <div className="dashboard-chart-card">
        <div className="dashboard-section-heading">
          <div>
            <h2>Revenue Overview</h2>
            <p>Daily revenue for the last seven days</p>
          </div>
          <span className="dashboard-chart-label">Last 7 Days</span>
        </div>

        {loading ? (
          <p>Loading revenue chart...</p>
        ) : (
          <div className="dashboard-revenue-chart">

            {dailyRevenue.map((day, index) => {
              const barHeight = day.revenue > 0
                ? Math.max(
                    (day.revenue / maximumDailyRevenue) * 100,
                    4
                  )
                : 0;

              return (
                <div
                  className="dashboard-chart-column"
                  key={`${day.label}-${index}`}
                >
                  <span className="dashboard-chart-value">
                    {day.revenue > 0 ? money(day.revenue) : "₹0"}
                  </span>

                  <div className="dashboard-chart-bar-area">
                    <div
                      className="dashboard-chart-bar"
                      style={{ height: `${barHeight}%` }}
                      title={money(day.revenue)}
                    />
                  </div>

                  <span className="dashboard-chart-day">
                    {day.label}
                  </span>
                </div>
              );
            })}

          </div>
        )}
      </div>

      {/* TOP SELLING PRODUCTS */}
      <div className="dashboard-chart-card">
        <div className="dashboard-section-heading">
          <div>
            <h2>Top Selling Products</h2>
            <p>Products ranked by quantity sold</p>
          </div>
        </div>

        {loading ? (
          <p>Loading products...</p>
        ) : topProducts.length === 0 ? (
          <p className="dashboard-empty">
            No product sales available yet.
          </p>
        ) : (
          <div className="dashboard-table-wrapper">
            <table className="dashboard-data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Product</th>
                  <th>Units Sold</th>
                  <th>Sales Value</th>
                </tr>
              </thead>

              <tbody>
                {topProducts.map((product, index) => (
                  <tr key={product.name}>
                    <td>#{index + 1}</td>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.quantity}</td>
                    <td>{money(product.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ORDER OVERVIEW */}
      <div className="dashboard-actions">
        <h2>Order Overview</h2>

        <div className="stats-grid">

          <div className="stat-card">
            <p>Total Orders</p>
            <h2>{loading ? "..." : orderStats.totalOrders}</h2>
            <span>All customer orders</span>
          </div>

          <div className="stat-card">
            <p>Pending Orders</p>
            <h2>{loading ? "..." : orderStats.pendingOrders}</h2>
            <span>Awaiting processing</span>
          </div>

          <div className="stat-card">
            <p>Processing Orders</p>
            <h2>{loading ? "..." : orderStats.processingOrders}</h2>
            <span>Currently processing</span>
          </div>

          <div className="stat-card">
            <p>Shipped Orders</p>
            <h2>{loading ? "..." : orderStats.shippedOrders}</h2>
            <span>Orders on the way</span>
          </div>

          <div className="stat-card">
            <p>Delivered Orders</p>
            <h2>{loading ? "..." : orderStats.deliveredOrders}</h2>
            <span>Successfully delivered</span>
          </div>

          <div className="stat-card">
            <p>Cancelled Orders</p>
            <h2>{loading ? "..." : orderStats.cancelledOrders}</h2>
            <span>Cancelled customer orders</span>
          </div>

        </div>
      </div>

      {/* RECENT ORDERS */}
      <div className="dashboard-chart-card">
        <div className="dashboard-section-heading">
          <div>
            <h2>Recent Orders</h2>
            <p>Your latest five customer orders</p>
          </div>

          <Link to="/admin/orders" className="dashboard-view-all">
            View All Orders →
          </Link>
        </div>

        {loading ? (
          <p>Loading recent orders...</p>
        ) : recentOrders.length === 0 ? (
          <p className="dashboard-empty">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="dashboard-table-wrapper">
            <table className="dashboard-data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => {
                  const customerName =
                    order.user?.name ||
                    order.shippingAddress?.name ||
                    "Customer";

                  const orderDate = getOrderDate(order);

                  return (
                    <tr key={order._id}>
                      <td>
                        <strong>
                          #{String(order._id || "").slice(-6).toUpperCase()}
                        </strong>
                      </td>

                      <td>{customerName}</td>

                      <td>
                        {orderDate
                          ? orderDate.toLocaleDateString("en-IN")
                          : "—"}
                      </td>

                      <td>{money(order.totalAmount)}</td>

                      <td>
                        <span
                          className={`dashboard-order-status dashboard-status-${String(
                            order.status || "pending"
                          ).toLowerCase()}`}
                        >
                          {order.status || "Pending"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QUICK ACTIONS */}
      <div className="dashboard-actions">
        <h2>Quick Actions</h2>

        <div className="dashboard-action-grid">

          <Link to="/admin/orders" className="dashboard-action-card">
            <span className="dashboard-action-icon">📦</span>
            <div>
              <h3>Manage Orders</h3>
              <p>View customer orders and update delivery status.</p>
            </div>
            <strong>View Orders →</strong>
          </Link>

          <Link to="/admin/products" className="dashboard-action-card">
            <span className="dashboard-action-icon">🛍️</span>
            <div>
              <h3>Manage Products</h3>
              <p>View and manage your store products.</p>
            </div>
            <strong>View Products →</strong>
          </Link>

          <Link to="/admin/inventory" className="dashboard-action-card">
            <span className="dashboard-action-icon">📊</span>
            <div>
              <h3>Manage Inventory</h3>
              <p>Check stock and update product quantities.</p>
            </div>
            <strong>View Inventory →</strong>
          </Link>

        </div>
      </div>

      {/* WELCOME CARD */}
      <div className="welcome-card">
        <h2>Welcome to MY STORE Admin!</h2>

        <p>
          Your admin dashboard is ready. You can now manage
          products, orders and inventory here.
        </p>

        <p>
          Total units in stock:{" "}
          <strong>{loading ? "..." : stats.totalUnits}</strong>
        </p>
      </div>

    </div>
  );
}

export default Dashboard;