import { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend
} from "recharts";

function SalesAnalytics() {
    const [period, setPeriod] = useState("year");

    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");

    const [appliedFrom, setAppliedFrom] = useState("");
    const [appliedTo, setAppliedTo] = useState("");

    const [analytics, setAnalytics] = useState({
        totalSales: 0,
        totalOrders: 0,
        chartData: [],
        bestSellingProducts: []
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchAnalytics() {
            if (period === "custom" && (!appliedFrom || !appliedTo)) {
                setLoading(false);
                setError("");
                return;
            }

            try {
                setLoading(true);
                setError("");

                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in as admin.");
                }

                let url = `https://my-fullstack-website-039q.onrender.com/api/orders/analytics?period=${period}`;

                if (period === "custom") {
                    url += `&from=${encodeURIComponent(appliedFrom)}`;
                    url += `&to=${encodeURIComponent(appliedTo)}`;
                }

                const response = await fetch(url, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load sales analytics."
                    );
                }

                setAnalytics({
                    totalSales: Number(data.totalSales || 0),
                    totalOrders: Number(data.totalOrders || 0),
                    chartData: Array.isArray(data.chartData)
                        ? data.chartData
                        : [],
                    bestSellingProducts: Array.isArray(data.bestSellingProducts)
                        ? data.bestSellingProducts
                        : []
                });

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchAnalytics();
    }, [period, appliedFrom, appliedTo]);

    const money = (amount) =>
        `₹${Number(amount || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        })}`;

    const averageOrderValue = analytics.totalOrders > 0
        ? analytics.totalSales / analytics.totalOrders
        : 0;

    const periods = [
        { value: "today", label: "Today" },
        { value: "month", label: "This Month" },
        { value: "year", label: "This Year" },
        { value: "all", label: "All Time" },
        { value: "custom", label: "Custom Range" }
    ];

    const handlePeriodChange = (value) => {
        setError("");
        setPeriod(value);

        if (value === "custom") {
            setAppliedFrom("");
            setAppliedTo("");
        }
    };

    const handleApplyCustomRange = () => {
        if (!customFrom || !customTo) {
            setError("Please select both start and end dates.");
            return;
        }

        if (customFrom > customTo) {
            setError("Start date cannot be after end date.");
            return;
        }

        setError("");
        setAppliedFrom(customFrom);
        setAppliedTo(customTo);
    };

    // Download the selected analytics report as a CSV file.
    const downloadCSV = () => {
        const rows = [
            ["MY STORE - SALES ANALYTICS"],
            ["Report Period", period === "custom"
                ? `${appliedFrom} to ${appliedTo}`
                : periods.find((item) => item.value === period)?.label || period
            ],
            [],
            ["SUMMARY"],
            ["Metric", "Value"],
            ["Total Sales", analytics.totalSales],
            ["Total Orders", analytics.totalOrders],
            ["Average Order Value", averageOrderValue.toFixed(2)],
            [],
            ["REVENUE REPORT"],
            ["Date / Period", "Revenue", "Orders"],
            ...analytics.chartData.map((item) => [
                item.label,
                Number(item.sales || 0),
                Number(item.orders || 0)
            ]),
            [],
            ["BEST-SELLING PRODUCTS"],
            ["Product", "Quantity Sold", "Sales Value"],
            ...analytics.bestSellingProducts.map((product) => [
                product.productName,
                Number(product.quantitySold || 0),
                Number(product.revenue || 0)
            ])
        ];

        const escapeCSV = (value) => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
        };

        const csvContent = "\uFEFF" + rows
            .map((row) => row.map(escapeCSV).join(","))
            .join("\r\n");

        const blob = new Blob([csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = `my-store-sales-${period}-${new Date()
            .toISOString()
            .slice(0, 10)}.csv`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(downloadUrl);
    };

    const showCustomInstructions =
        period === "custom" && (!appliedFrom || !appliedTo);

    return (
        <div className="sales-analytics-page">

            {/* PAGE HEADING */}
            <div className="page-heading">
                <div>
                    <h1>Sales Analytics</h1>
                    <p>Track your store performance.</p>
                </div>

                <button
                    className="analytics-export-button"
                    onClick={downloadCSV}
                    disabled={loading || showCustomInstructions || !!error}
                >
                    ↓ Export CSV
                </button>
            </div>

            {/* PERIOD FILTER */}
            <div className="analytics-filter">
                <h3>Filter Sales</h3>

                <div className="analytics-filter-buttons">
                    {periods.map((item) => (
                        <button
                            key={item.value}
                            className={
                                period === item.value ? "active" : ""
                            }
                            onClick={() => handlePeriodChange(item.value)}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {/* CUSTOM DATE RANGE */}
                {period === "custom" && (
                    <div className="analytics-custom-range">

                        <div className="analytics-date-field">
                            <label htmlFor="analytics-from">
                                Start Date
                            </label>

                            <input
                                id="analytics-from"
                                type="date"
                                value={customFrom}
                                max={customTo || undefined}
                                onChange={(e) => setCustomFrom(e.target.value)}
                            />
                        </div>

                        <div className="analytics-date-field">
                            <label htmlFor="analytics-to">
                                End Date
                            </label>

                            <input
                                id="analytics-to"
                                type="date"
                                value={customTo}
                                min={customFrom || undefined}
                                onChange={(e) => setCustomTo(e.target.value)}
                            />
                        </div>

                        <button
                            className="analytics-apply-button"
                            onClick={handleApplyCustomRange}
                            disabled={!customFrom || !customTo}
                        >
                            Apply Dates
                        </button>

                    </div>
                )}
            </div>

            {error && (
                <p className="dashboard-error">{error}</p>
            )}

            {loading ? (
                <p>Loading sales analytics...</p>
            ) : showCustomInstructions ? (
                <div className="analytics-empty-state">
                    <h3>Select a Date Range</h3>
                    <p>
                        Choose a start date and end date, then click
                        Apply Dates to view your sales report.
                    </p>
                </div>
            ) : !error && (
                <>
                    {/* SUMMARY CARDS */}
                   <div className="stats-grid analytics-summary-grid">

                        <div className="stat-card">
                            <p>Total Sales</p>
                            <h2>{money(analytics.totalSales)}</h2>
                            <span>Non-cancelled sales</span>
                        </div>

                        <div className="stat-card">
                            <p>Total Orders</p>
                            <h2>{analytics.totalOrders}</h2>
                            <span>Non-cancelled orders</span>
                        </div>

                        <div className="stat-card">
                            <p>Average Order Value</p>
                            <h2>{money(averageOrderValue)}</h2>
                            <span>Average per non-cancelled order</span>
                        </div>

                        <div className="stat-card">
                            <p>Best Sellers</p>
                            <h2>{analytics.bestSellingProducts.length}</h2>
                            <span>Products with sales</span>
                        </div>

                    </div>

                  {/* REVENUE AND ORDERS CHARTS */}

<div className="analytics-charts-grid">

    {/* REVENUE CHART */}
    <div className="analytics-chart-card">
        <div className="analytics-chart-heading">
            <div>
                <h2>Sales Revenue</h2>
                <p>Revenue for the selected time period</p>
            </div>
            <span className="analytics-chart-icon">₹</span>
        </div>

        {analytics.chartData.length === 0 ? (
            <p>No sales data available for this period.</p>
        ) : (
            <ResponsiveContainer width="100%" height={290}>
                <BarChart
                    data={analytics.chartData}
                    margin={{ top: 15, right: 12, left: 8, bottom: 5 }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e8edf3"
                    />
                    <XAxis
                        dataKey="label"
                        tick={{ fill: "#7d899a", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tickFormatter={(value) =>
                            `₹${Number(value).toLocaleString("en-IN")}`
                        }
                        tick={{ fill: "#7d899a", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip formatter={(value) => money(value)} />
                    <Legend />
                    <Bar
                        dataKey="sales"
                        name="Revenue"
                        fill="#00a6a6"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={65}
                    />
                </BarChart>
            </ResponsiveContainer>
        )}
    </div>

    {/* ORDERS CHART */}
    <div className="analytics-chart-card">
        <div className="analytics-chart-heading">
            <div>
                <h2>Orders Received</h2>
                <p>Number of orders in the selected period</p>
            </div>
            <span className="analytics-chart-icon orders-icon">#</span>
        </div>

        {analytics.chartData.length === 0 ? (
            <p>No order data available for this period.</p>
        ) : (
            <ResponsiveContainer width="100%" height={290}>
                <BarChart
                    data={analytics.chartData}
                    margin={{ top: 15, right: 12, left: 8, bottom: 5 }}
                >
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e8edf3"
                    />
                    <XAxis
                        dataKey="label"
                        tick={{ fill: "#7d899a", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#7d899a", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip />
                    <Legend />
                    <Bar
                        dataKey="orders"
                        name="Orders"
                        fill="#6477e8"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={65}
                    />
                </BarChart>
            </ResponsiveContainer>
        )}
    </div>

</div>

                    {/* ORDER CHART */}
                    <div className="analytics-chart-card">
                        <h2>Orders Received</h2>
                        <p>Number of orders in the selected period</p>

                        {analytics.chartData.length === 0 ? (
                            <p>No order data available for this period.</p>
                        ) : (
                            <ResponsiveContainer width="100%" height={320}>
                                <BarChart data={analytics.chartData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="label" />
                                    <YAxis allowDecimals={false} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar
                                        dataKey="orders"
                                        name="Orders"
                                        fill="#6477e8"
                                        radius={[6, 6, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>

                    {/* BEST-SELLING PRODUCTS */}
                    <div className="analytics-chart-card">
                        <h2>Best-Selling Products</h2>
                        <p>Top 5 products by quantity sold</p>

                        {analytics.bestSellingProducts.length === 0 ? (
                            <p>No product sales available yet.</p>
                        ) : (
                            <div className="best-selling-list">
                                {analytics.bestSellingProducts.map(
                                    (product, index) => (
                                        <div
                                            className="best-selling-item"
                                            key={`${product.productName}-${index}`}
                                        >
                                            <div>
                                                <strong>
                                                    {index + 1}. {product.productName}
                                                </strong>

                                                <span>
                                                    {product.quantitySold} units sold
                                                </span>
                                            </div>

                                            <strong>
                                                {money(product.revenue)}
                                            </strong>
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                </>
            )}

        </div>
    );
}

export default SalesAnalytics;