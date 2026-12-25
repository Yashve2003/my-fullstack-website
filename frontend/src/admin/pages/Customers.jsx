import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Customers() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [orderFilter, setOrderFilter] = useState("all");
    const [sortBy, setSortBy] = useState("newest");

    async function fetchCustomers() {
        try {
            setLoading(true);

            const token = localStorage.getItem("token");

            if (!token) {
                throw new Error("Please log in as admin.");
            }

            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/auth/customers",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not load customers."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error("Invalid customer data received.");
            }

            setCustomers(data);
            setError("");

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchCustomers();
    }, []);

    const money = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN")}`;

    function formatDate(date) {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // CUSTOMER STATISTICS
    const customersWithOrders = customers.filter(
        (customer) => Number(customer.totalOrders) > 0
    ).length;

    const totalSpending = customers.reduce(
        (sum, customer) =>
            sum + Number(customer.totalSpent || 0),
        0
    );

    // SEARCH, FILTER AND SORT
    const filteredCustomers = customers
        .filter((customer) => {
            const searchText = search.trim().toLowerCase();

            const matchesSearch =
                !searchText ||
                customer.name?.toLowerCase().includes(searchText) ||
                customer.email?.toLowerCase().includes(searchText);

            const orderCount = Number(customer.totalOrders || 0);

            const matchesOrderFilter =
                orderFilter === "all" ||
                (orderFilter === "with-orders" && orderCount > 0) ||
                (orderFilter === "without-orders" && orderCount === 0);

            return matchesSearch && matchesOrderFilter;
        })
        .sort((a, b) => {
            if (sortBy === "newest") {
                return new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0);
            }

            if (sortBy === "oldest") {
                return new Date(a.createdAt || 0) -
                    new Date(b.createdAt || 0);
            }

            if (sortBy === "most-orders") {
                return Number(b.totalOrders || 0) -
                    Number(a.totalOrders || 0);
            }

            if (sortBy === "highest-spending") {
                return Number(b.totalSpent || 0) -
                    Number(a.totalSpent || 0);
            }

            return 0;
        });

    // EXPORT CUSTOMER RECORDS
    function exportCustomers() {
        const headers = [
            "Customer Name",
            "Email Address",
            "Joined Date",
            "Total Orders",
            "Total Spent"
        ];

        const rows = filteredCustomers.map((customer) => [
            customer.name,
            customer.email,
            formatDate(customer.createdAt),
            Number(customer.totalOrders || 0),
            Number(customer.totalSpent || 0)
        ]);

        const escapeCSV = (value) => {
            let text = String(value ?? "");

            // Protect spreadsheet users from formula injection.
            if (/^[=+\-@]/.test(text)) {
                text = `'${text}`;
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
        link.download = `my-store-customers-${new Date()
            .toISOString()
            .slice(0, 10)}.csv`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    }

    return (
        <div className="customers-page">

            {/* PAGE HEADING */}
            <div className="customers-heading">
                <div>
                    <h1>Customer Management</h1>
                    <p>
                        View your registered customers and their purchases.
                    </p>
                </div>

                <div className="customers-heading-actions">
                    <button
                        className="customers-export-button"
                        onClick={exportCustomers}
                        disabled={loading || filteredCustomers.length === 0}
                    >
                        ↓ Export CSV
                    </button>

                    <button
                        className="orders-refresh"
                        onClick={fetchCustomers}
                        disabled={loading}
                    >
                        {loading ? "Loading..." : "Refresh Customers"}
                    </button>
                </div>
            </div>

            {/* CUSTOMER STATISTICS */}
            <div className="stats-grid">

                <div className="stat-card">
                    <p>Total Customers</p>
                    <h2>{loading ? "..." : customers.length}</h2>
                    <span>Registered customer accounts</span>
                </div>

                <div className="stat-card">
                    <p>Customers With Orders</p>
                    <h2>{loading ? "..." : customersWithOrders}</h2>
                    <span>Customers who purchased</span>
                </div>

                <div className="stat-card">
                    <p>Total Customer Spending</p>
                    <h2>{loading ? "..." : money(totalSpending)}</h2>
                    <span>Excluding cancelled orders</span>
                </div>

            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {loading ? (
                <p>Loading customers...</p>
            ) : !error && customers.length === 0 ? (
                <div className="admin-no-orders">
                    <h2>No customers found</h2>
                    <p>Registered customers will appear here.</p>
                </div>
            ) : !error && (

                <div className="customers-table-section">

                    {/* TABLE HEADING */}
                    <div className="customers-table-heading">
                        <div>
                            <h2>All Customers</h2>
                            <p>
                                Showing {filteredCustomers.length} of{" "}
                                {customers.length} customers
                            </p>
                        </div>
                    </div>

                    {/* SEARCH AND FILTERS */}
                    <div className="customers-toolbar">

                        <div className="customers-search-box">
                            <span>⌕</span>

                            <input
                                type="text"
                                placeholder="Search by customer name or email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <select
                            value={orderFilter}
                            onChange={(e) => setOrderFilter(e.target.value)}
                        >
                            <option value="all">All Customers</option>
                            <option value="with-orders">With Orders</option>
                            <option value="without-orders">Without Orders</option>
                        </select>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                        >
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                            <option value="most-orders">Most Orders</option>
                            <option value="highest-spending">Highest Spending</option>
                        </select>

                    </div>

                    {/* CUSTOMER TABLE */}
                    {filteredCustomers.length === 0 ? (
                        <div className="customers-filter-empty">
                            <h3>No matching customers</h3>
                            <p>
                                Try changing your search or filters.
                            </p>

                            <button
                                onClick={() => {
                                    setSearch("");
                                    setOrderFilter("all");
                                    setSortBy("newest");
                                }}
                            >
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <div className="customers-table-wrapper">
                            <table className="customers-table">

                                <thead>
                                    <tr>
                                        <th>Customer</th>
                                        <th>Email Address</th>
                                        <th>Joined Date</th>
                                        <th>Total Orders</th>
                                        <th>Total Spent</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredCustomers.map((customer) => (
                                        <tr key={customer._id}>

                                            <td className="customer-name">
                                                <Link
                                                    to={`/admin/customers/${customer._id}`}
                                                    className="customer-name-link"
                                                >
                                                    {customer.name}
                                                </Link>
                                            </td>

                                            <td className="customer-email">
                                                {customer.email}
                                            </td>

                                            <td>
                                                {formatDate(customer.createdAt)}
                                            </td>

                                            <td>
                                                <span className="customer-order-count">
                                                    {customer.totalOrders || 0}
                                                </span>
                                            </td>

                                            <td className="customer-spending">
                                                {money(customer.totalSpent)}
                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    )}

                </div>

            )}

        </div>
    );
}

export default Customers;