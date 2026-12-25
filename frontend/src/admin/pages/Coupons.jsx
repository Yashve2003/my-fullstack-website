
import { useEffect, useState } from "react";

const initialFormData = {
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "0",
    maxDiscountAmount: "",
    usageLimit: "",
    startsAt: "",
    expiresAt: ""
};

function toDateTimeLocal(date) {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    const localDate = new Date(
        parsed.getTime() - parsed.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
}

function Coupons() {
    const [formData, setFormData] = useState(initialFormData);
    const [coupons, setCoupons] = useState([]);

    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");

    const [loading, setLoading] = useState(false);
    const [listLoading, setListLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [actionLoadingId, setActionLoadingId] = useState(null);

    const token = localStorage.getItem("token");

    // LOAD ALL COUPONS
    async function fetchCoupons() {
        setListLoading(true);

        try {
            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/coupons",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not load coupons.");
            }

            setCoupons(data.coupons || []);

        } catch (error) {
            setMessage(error.message);
            setMessageType("error");
        } finally {
            setListLoading(false);
        }
    }

    useEffect(() => {
        fetchCoupons();
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData(current => ({
            ...current,
            [name]: value
        }));
    }

    // RESET FORM
    function resetForm() {
        setFormData(initialFormData);
        setEditingId(null);
        setMessage("");
        setMessageType("");
    }

    // CREATE OR UPDATE COUPON
    async function handleSubmit(event) {
        event.preventDefault();

        setLoading(true);
        setMessage("");

        try {
            const payload = {
                ...formData,
                code: formData.code.trim().toUpperCase(),
                discountValue: Number(formData.discountValue),
                minOrderAmount: Number(formData.minOrderAmount),
                maxDiscountAmount: formData.maxDiscountAmount
                    ? Number(formData.maxDiscountAmount)
                    : null,
                usageLimit: formData.usageLimit
                    ? Number(formData.usageLimit)
                    : null,
                startsAt: formData.startsAt || null,
                expiresAt: formData.expiresAt || null
            };

            const response = await fetch(
                editingId
                    ? `https://my-fullstack-website-039q.onrender.com/api/coupons/${editingId}`
                    : "https://my-fullstack-website-039q.onrender.com/api/coupons",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Coupon operation failed.");
            }

            setMessage(data.message || "Coupon saved successfully!");
            setMessageType("success");

            setFormData(initialFormData);
            setEditingId(null);

            await fetchCoupons();

        } catch (error) {
            setMessage(error.message);
            setMessageType("error");
        } finally {
            setLoading(false);
        }
    }

    // EDIT COUPON
    function handleEdit(coupon) {
        setEditingId(coupon._id);

        setFormData({
            code: coupon.code || "",
            discountType: coupon.discountType || "percentage",
            discountValue: String(coupon.discountValue ?? ""),
            minOrderAmount: String(coupon.minOrderAmount ?? 0),
            maxDiscountAmount:
                coupon.maxDiscountAmount === null
                    ? ""
                    : String(coupon.maxDiscountAmount),
            usageLimit:
                coupon.usageLimit === null
                    ? ""
                    : String(coupon.usageLimit),
            startsAt: toDateTimeLocal(coupon.startsAt),
            expiresAt: toDateTimeLocal(coupon.expiresAt)
        });

        setMessage("");
        setMessageType("");

        document.getElementById("coupon-form")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // ACTIVATE OR DEACTIVATE COUPON
    async function handleToggleStatus(coupon) {
        const nextStatus = !coupon.isActive;

        setActionLoadingId(coupon._id);

        try {
            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/coupons/${coupon._id}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        isActive: nextStatus
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not update coupon.");
            }

            setCoupons(current =>
                current.map(item =>
                    item._id === coupon._id
                        ? data.coupon
                        : item
                )
            );

        } catch (error) {
            alert(error.message);
        } finally {
            setActionLoadingId(null);
        }
    }

    // DELETE COUPON
    async function handleDelete(coupon) {
        const confirmed = window.confirm(
            `Are you sure you want to delete coupon ${coupon.code}?`
        );

        if (!confirmed) return;

        setActionLoadingId(coupon._id);

        try {
            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/coupons/${coupon._id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not delete coupon.");
            }

            setCoupons(current =>
                current.filter(item => item._id !== coupon._id)
            );

            setMessage(data.message);
            setMessageType("success");

        } catch (error) {
            alert(error.message);
        } finally {
            setActionLoadingId(null);
        }
    }

    function formatPrice(amount) {
        return Number(amount || 0).toLocaleString("en-IN");
    }

    function formatDate(date) {
        if (!date) return "No expiry";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    function getCouponStatus(coupon) {
        if (!coupon.isActive) return "Inactive";

        if (coupon.startsAt && new Date(coupon.startsAt) > new Date()) {
            return "Scheduled";
        }

        if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
            return "Expired";
        }

        if (
            coupon.usageLimit !== null &&
            coupon.usedCount >= coupon.usageLimit
        ) {
            return "Limit Reached";
        }

        return "Active";
    }
// COUPON DASHBOARD SUMMARY
const activeCouponCount = coupons.filter(
    coupon => getCouponStatus(coupon) === "Active"
).length;

const inactiveCouponCount = coupons.filter(
    coupon => !coupon.isActive
).length;

const scheduledCouponCount = coupons.filter(
    coupon => getCouponStatus(coupon) === "Scheduled"
).length;

const totalCouponUses = coupons.reduce(
    (total, coupon) => total + Number(coupon.usedCount || 0),
    0
);
    return (
        <div className="coupon-management-page">

            <div className="page-heading">
                <h1>Coupon Management</h1>
                <p>Create and manage discount coupons for your customers.</p>
            </div>
{/* COUPON SUMMARY CARDS */}

<div className="coupon-summary-grid">

    <div className="coupon-summary-card">
        <p>Total Coupons</p>
        <h2>{coupons.length}</h2>
        <span>All created discount codes</span>
    </div>

    <div className="coupon-summary-card">
        <p>Active Coupons</p>
        <h2>{activeCouponCount}</h2>
        <span>Currently available coupons</span>
    </div>

    <div className="coupon-summary-card">
        <p>Inactive Coupons</p>
        <h2>{inactiveCouponCount}</h2>
        <span>Disabled discount codes</span>
    </div>

    <div className="coupon-summary-card">
        <p>Scheduled Coupons</p>
        <h2>{scheduledCouponCount}</h2>
        <span>Waiting for start date</span>
    </div>

    <div className="coupon-summary-card">
        <p>Total Redemptions</p>
        <h2>{totalCouponUses}</h2>
        <span>Successful coupon uses</span>
    </div>

</div>
            {/* CREATE / EDIT COUPON FORM */}
            <form
                id="coupon-form"
                className="product-form"
                onSubmit={handleSubmit}
            >
                <h2>
                    {editingId ? "Edit Coupon" : "Create New Coupon"}
                </h2>

                <div className="form-group">
                    <label>Coupon Code</label>
                    <input
                        type="text"
                        name="code"
                        placeholder="Example: WELCOME10"
                        value={formData.code}
                        onChange={handleChange}
                        minLength="3"
                        maxLength="30"
                        pattern="[A-Za-z0-9_-]+"
                        required
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Discount Type</label>
                        <select
                            name="discountType"
                            value={formData.discountType}
                            onChange={handleChange}
                        >
                            <option value="percentage">Percentage (%)</option>
                            <option value="fixed">Fixed Amount (₹)</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Discount Value</label>
                        <input
                            type="number"
                            name="discountValue"
                            placeholder="10"
                            value={formData.discountValue}
                            onChange={handleChange}
                            min="0.01"
                            max={
                                formData.discountType === "percentage"
                                    ? "100"
                                    : undefined
                            }
                            step="0.01"
                            required
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Minimum Order Amount (₹)</label>
                        <input
                            type="number"
                            name="minOrderAmount"
                            value={formData.minOrderAmount}
                            onChange={handleChange}
                            min="0"
                            step="0.01"
                        />
                    </div>

                    <div className="form-group">
                        <label>Maximum Discount (₹)</label>
                        <input
                            type="number"
                            name="maxDiscountAmount"
                            placeholder="Optional"
                            value={formData.maxDiscountAmount}
                            onChange={handleChange}
                            min="0"
                            step="0.01"
                            disabled={formData.discountType === "fixed"}
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Total Usage Limit</label>
                    <input
                        type="number"
                        name="usageLimit"
                        placeholder="Leave empty for unlimited"
                        value={formData.usageLimit}
                        onChange={handleChange}
                        min="1"
                        step="1"
                    />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label>Start Date (Optional)</label>
                        <input
                            type="datetime-local"
                            name="startsAt"
                            value={formData.startsAt}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="form-group">
                        <label>Expiry Date (Optional)</label>
                        <input
                            type="datetime-local"
                            name="expiresAt"
                            value={formData.expiresAt}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                {message && (
                    <p
                        className="form-message"
                        style={{
                            color: messageType === "success"
                                ? "#218838"
                                : "#c62828"
                        }}
                    >
                        {message}
                    </p>
                )}

                <div className="coupon-form-actions">
                    <button
                        type="submit"
                        className="save-product-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Please wait..."
                            : editingId
                                ? "Update Coupon"
                                : "Create Coupon"}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            className="coupon-cancel-edit"
                            onClick={resetForm}
                        >
                            Cancel Edit
                        </button>
                    )}
                </div>
            </form>

            {/* COUPON LIST */}
            <section className="coupon-list-section">

                <div className="coupon-list-heading">
                    <div>
                        <h2>All Coupons</h2>
                        <p>Manage your store's discount codes.</p>
                    </div>

                    <button
                        type="button"
                        className="coupon-refresh-button"
                        onClick={fetchCoupons}
                        disabled={listLoading}
                    >
                        ↻ Refresh
                    </button>
                </div>

                {listLoading ? (
                    <p className="coupon-list-message">Loading coupons...</p>
                ) : coupons.length === 0 ? (
                    <div className="coupon-list-empty">
                        <h3>No coupons created yet</h3>
                        <p>Create your first coupon using the form above.</p>
                    </div>
                ) : (
                    <div className="coupon-table-wrapper">
                        <table className="coupon-table">
                            <thead>
                                <tr>
                                    <th>Coupon Code</th>
                                    <th>Discount</th>
                                    <th>Minimum Order</th>
                                    <th>Maximum Discount</th>
                                    <th>Usage</th>
                                    <th>Expiry</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {coupons.map(coupon => {
                                    const status = getCouponStatus(coupon);

                                    return (
                                        <tr key={coupon._id}>
                                            <td>
                                                <strong className="coupon-code-text">
                                                    {coupon.code}
                                                </strong>
                                            </td>

                                            <td>
                                                {coupon.discountType === "percentage"
                                                    ? `${coupon.discountValue}%`
                                                    : `₹${formatPrice(coupon.discountValue)}`
                                                }
                                            </td>

                                            <td>
                                                ₹{formatPrice(coupon.minOrderAmount)}
                                            </td>

                                            <td>
                                                {coupon.maxDiscountAmount === null
                                                    ? "—"
                                                    : `₹${formatPrice(coupon.maxDiscountAmount)}`
                                                }
                                            </td>

                                            <td>
                                                {coupon.usedCount || 0}
                                                {" / "}
                                                {coupon.usageLimit ?? "∞"}
                                            </td>

                                            <td>{formatDate(coupon.expiresAt)}</td>

                                            <td>
                                                <span
                                                    className={`coupon-status-badge ${status.toLowerCase().replaceAll(" ", "-")}`}
                                                >
                                                    {status}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="coupon-action-buttons">

                                                    <button
                                                        type="button"
                                                        className="coupon-edit-button"
                                                        onClick={() => handleEdit(coupon)}
                                                        disabled={Boolean(actionLoadingId)}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="coupon-toggle-button"
                                                        onClick={() => handleToggleStatus(coupon)}
                                                        disabled={actionLoadingId === coupon._id}
                                                    >
                                                        {actionLoadingId === coupon._id
                                                            ? "..."
                                                            : coupon.isActive
                                                                ? "Deactivate"
                                                                : "Activate"
                                                        }
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="coupon-delete-button"
                                                        onClick={() => handleDelete(coupon)}
                                                        disabled={
                                                            Boolean(actionLoadingId) ||
                                                            Number(coupon.usedCount || 0) > 0
                                                        }
                                                        title={
                                                            coupon.usedCount > 0
                                                                ? "Used coupons cannot be deleted. Deactivate instead."
                                                                : "Delete coupon"
                                                        }
                                                    >
                                                        Delete
                                                    </button>

                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

            </section>
        </div>
    );
}

export default Coupons;
