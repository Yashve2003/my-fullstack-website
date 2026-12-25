
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

function Account() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [addresses, setAddresses] = useState([]);
    const [addressLoading, setAddressLoading] = useState(true);
    const [addressError, setAddressError] = useState("");

    const [showAddressForm, setShowAddressForm] = useState(false);
    const [savingAddress, setSavingAddress] = useState(false);
    const [editingAddressId, setEditingAddressId] = useState(null);

    const [addressForm, setAddressForm] = useState({
        label: "Home",
        name: "",
        phone: "",
        email: "",
        address: "",
        city: "",
        state: "",
        pincode: ""
    });

    useEffect(() => {
        async function fetchProfile() {
            try {
                const token = localStorage.getItem("token");

                if (!token) {
                    throw new Error("Please log in to view your account.");
                }

                const response = await fetch(
                    "https://my-fullstack-website-039q.onrender.com/api/auth/profile",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load your profile."
                    );
                }

                setProfile(data.user);

            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchProfile();


    },

        []);

    // Fetch saved customer addresses

    useEffect(() => {
        async function fetchAddresses() {
            try {
                const token = localStorage.getItem("token");

                const response = await fetch(
                    "https://my-fullstack-website-039q.onrender.com/api/auth/addresses",
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Could not load saved addresses"
                    );
                }

                setAddresses(Array.isArray(data) ? data : []);

            } catch (error) {
                setAddressError(error.message);
            } finally {
                setAddressLoading(false);
            }
        }

        fetchAddresses();
    }, []);

    // Handle address form input

    function handleAddressInput(event) {
        const { name, value } = event.target;

        setAddressForm((current) => ({
            ...current,
            [name]: value
        }));
    }

    // Open add address form

    function openAddAddressForm() {
        setEditingAddressId(null);

        setAddressForm({
            label: "Home",
            name: profile.name || "",
            phone: profile.phone || "",
            email: profile.email || "",
            address: "",
            city: "",
            state: "",
            pincode: ""
        });

        setAddressError("");
        setShowAddressForm(true);
    }

    // Open edit address form
    function openEditAddressForm(address) {
        setEditingAddressId(address._id);

        setAddressForm({
            label: address.label || "Home",
            name: address.name || "",
            phone: address.phone || "",
            email: address.email || "",
            address: address.address || "",
            city: address.city || "",
            state: address.state || "",
            pincode: address.pincode || ""
        });

        setAddressError("");
        setShowAddressForm(true);
    }


    // Delete saved address
    async function handleDeleteAddress(addressId) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this address?"
        );

        if (!confirmed) return;

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/auth/addresses/${addressId}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not delete address");
            }

            setAddresses((current) =>
                current.filter((address) => address._id !== addressId)
            );

            alert("Address deleted successfully!");

        } catch (error) {
            alert(error.message);
        }
    }


    // Set an address as default
    async function handleSetDefaultAddress(addressId) {
        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `https://my-fullstack-website-039q.onrender.com/api/auth/addresses/${addressId}/default`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not update default address");
            }

            const refreshResponse = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/auth/addresses",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const refreshedData = await refreshResponse.json();

            if (!refreshResponse.ok) {
                throw new Error("Could not refresh addresses");
            }

            setAddresses(
                Array.isArray(refreshedData)
                    ? refreshedData
                    : refreshedData.addresses || []
            );

            setAddressError("");

        } catch (error) {
            setAddressError(error.message);
        }
    }


    // Save address
    async function handleSaveAddress(event) {
        event.preventDefault();

        setSavingAddress(true);
        setAddressError("");

        try {
            const token = localStorage.getItem("token");

            const url = editingAddressId
                ? `https://my-fullstack-website-039q.onrender.com/api/auth/addresses/${editingAddressId}`
                : "https://my-fullstack-website-039q.onrender.com/api/auth/addresses";

            const response = await fetch(url, {
                method: editingAddressId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(addressForm)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Could not save address");
            }

            setAddresses(data.addresses || []);
            setShowAddressForm(false);
            setEditingAddressId(null);

        } catch (error) {
            setAddressError(error.message);
        } finally {
            setSavingAddress(false);
        }
    }

    function formatDate(date) {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    // Open edit profile form
    function handleEditProfile() {
        setEditName(profile.name || "");
        setEditPhone(profile.phone || "");
        setSuccessMessage("");
        setError("");
        setEditing(true);
    }

    // Save updated profile
    async function handleSaveProfile(event) {
        event.preventDefault();

        setSaving(true);
        setError("");
        setSuccessMessage("");

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/auth/profile",
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        name: editName,
                        phone: editPhone
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Profile update failed");
            }

            setProfile(data.user);

            // Update locally stored user details too
            localStorage.setItem(
                "user",
                JSON.stringify({
                    ...JSON.parse(localStorage.getItem("user") || "{}"),
                    ...data.user
                })
            );

            setEditing(false);
            setSuccessMessage("Profile updated successfully!");

        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="account-message">
                Loading your account...
            </div>
        );
    }

    if (error) {
        return (
            <div className="account-message account-error">
                <h2>Unable to load account</h2>
                <p>{error}</p>
                <Link to="/login">Login again</Link>
            </div>
        );
    }

    if (!profile) return null;

    return (
        <main className="account-page">

            <div className="account-container">

                <div className="account-page-header">
                    <Link to="/" className="account-back-link">
                        ← Back to Store
                    </Link>

                    <p>MY STORE / MY ACCOUNT</p>

                    <h1>My Account</h1>

                    <span>
                        Manage your personal information and shopping activity.
                    </span>
                </div>

                {/* PROFILE HEADER */}
                <section className="account-profile-card">

                    <div className="account-avatar">
                        {profile.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="account-profile-info">
                        <h2>{profile.name}</h2>
                        <p>{profile.email}</p>
                        <button
                            type="button"
                            className="account-edit-button"
                            onClick={handleEditProfile}
                        >
                            ✏️ Edit Profile
                        </button>
                        <span className="account-role">
                            {profile.role || "customer"} account
                        </span>
                    </div>

                </section>

                {successMessage && (
                    <p className="account-success-message">
                        ✓ {successMessage}
                    </p>
                )}
                {/* PERSONAL INFORMATION */}
                {/* EDIT PROFILE FORM */}
                {editing && (
                    <section className="account-details-card">
                        <div className="account-section-heading">
                            <div>
                                <h2>Edit Profile</h2>
                                <p>Update your personal information</p>
                            </div>
                            <span>✏️</span>
                        </div>

                        <form onSubmit={handleSaveProfile} className="account-edit-form">

                            <div className="account-form-field">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    placeholder="Enter your full name"
                                    required
                                    maxLength={80}
                                />
                            </div>

                            <div className="account-form-field">
                                <label>Email Address</label>
                                <input
                                    type="email"
                                    value={profile.email}
                                    disabled
                                />
                                <small>Email address cannot be changed here.</small>
                            </div>

                            <div className="account-form-field">
                                <label>Phone Number</label>
                                <input
                                    type="tel"
                                    value={editPhone}
                                    onChange={(e) => setEditPhone(e.target.value)}
                                    placeholder="Enter your phone number"
                                    maxLength={20}
                                />
                            </div>

                            {error && (
                                <p className="account-form-error">{error}</p>
                            )}

                            <div className="account-form-actions">
                                <button
                                    type="submit"
                                    className="account-save-button"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    className="account-cancel-button"
                                    onClick={() => {
                                        setEditing(false);
                                        setError("");
                                    }}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>
                            </div>

                        </form>
                    </section>
                )}
                <section className="account-details-card">

                    <div className="account-section-heading">
                        <div>
                            <h2>Personal Information</h2>
                            <p>Your registered account details</p>
                        </div>

                        <span>👤</span>
                    </div>

                    <div className="account-info-grid">

                        <div className="account-info-item">
                            <label>Full Name</label>
                            <strong>{profile.name || "Not provided"}</strong>
                        </div>

                        <div className="account-info-item">
                            <label>Email Address</label>
                            <strong>{profile.email || "Not provided"}</strong>
                        </div>

                        <div className="account-info-item">
                            <label>Phone Number</label>
                            <strong>{profile.phone || "Not added yet"}</strong>
                        </div>

                        <div className="account-info-item">
                            <label>Account Type</label>
                            <strong>
                                {profile.role?.toUpperCase() || "CUSTOMER"}
                            </strong>
                        </div>

                        <div className="account-info-item">
                            <label>Member Since</label>
                            <strong>{formatDate(profile.createdAt)}</strong>
                        </div>

                    </div>

                </section>


                {/* SAVED ADDRESSES */}
                <section className="account-details-card">

                    <div className="account-section-heading">
                        <div>
                            <h2>Saved Addresses</h2>
                            <p>Manage your delivery addresses</p>
                        </div>
                        <span>📍</span>
                    </div>

                    <button
                        type="button"
                        className="account-save-button"
                        onClick={openAddAddressForm}
                    >
                        + Add New Address
                    </button>

                    {addressLoading && <p>Loading addresses...</p>}

                    {addressError && (
                        <p className="account-form-error">{addressError}</p>
                    )}

                    {!addressLoading && addresses.length === 0 && (
                        <p>You haven't saved any addresses yet.</p>
                    )}

                    <div className="saved-address-list">
                        {addresses.map((address) => (
                            <div className="saved-address-card" key={address._id}>
                                <strong>{address.label}</strong>

                                {address.isDefault && (
                                    <span className="default-address-badge">
                                        Default
                                    </span>

                                )}

                                {!address.isDefault && (
                                    <button
                                        type="button"
                                        className="account-save-button"
                                        onClick={() => handleSetDefaultAddress(address._id)}
                                    >
                                        ⭐ Set as Default
                                    </button>
                                )}

                                <p>{address.name}</p>
                                <p>{address.phone}</p>
                                <p>{address.address}</p>
                                <p>
                                    {address.city}, {address.state} - {address.pincode}
                                </p>

                                <button
                                    type="button"
                                    className="account-edit-button"
                                    onClick={() => openEditAddressForm(address)}
                                >
                                    ✏️ Edit Address
                                </button>

                                <button
                                    type="button"
                                    className="account-cancel-button"
                                    onClick={() => handleDeleteAddress(address._id)}
                                >
                                    🗑️ Delete Address
                                </button>

                            </div>
                        ))}
                    </div>

                    {showAddressForm && (
                        <form onSubmit={handleSaveAddress} className="account-edit-form">


                            <div className="account-form-field">
                                <label>Address Type</label>
                                <select name="label" value={addressForm.label}
                                    onChange={handleAddressInput}>
                                    <option value="Home">Home</option>
                                    <option value="Work">Work</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            {[
                                ["name", "Full Name"],
                                ["phone", "Phone Number"],
                                ["email", "Email Address"],
                                ["address", "Full Address"],
                                ["city", "City"],
                                ["state", "State"],
                                ["pincode", "PIN Code"]
                            ].map(([name, label]) => (
                                <div className="account-form-field" key={name}>
                                    <label>{label}</label>
                                    <input
                                        name={name}
                                        value={addressForm[name]}
                                        onChange={handleAddressInput}
                                        required={name !== "email"}
                                        type={name === "email" ? "email" : "text"}
                                    />
                                </div>
                            ))}

                            {addressError && (
                                <p className="account-form-error">{addressError}</p>
                            )}

                            <div className="account-form-actions">
                                <button
                                    type="submit"
                                    className="account-save-button"
                                    disabled={savingAddress}
                                >
                                    {savingAddress
                                        ? "Saving..."
                                        : editingAddressId
                                            ? "Update Address"
                                            : "Save Address"}
                                </button>

                                <button
                                    type="button"
                                    className="account-cancel-button"
                                    onClick={() => setShowAddressForm(false)}
                                    disabled={savingAddress}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}

                </section>


                {/* ACCOUNT SHORTCUTS */}
                <section className="account-details-card">

                    <div className="account-section-heading">
                        <div>
                            <h2>My Shopping</h2>
                            <p>Quick access to your shopping activity</p>
                        </div>

                        <span>🛍️</span>
                    </div>

                    <div className="account-shortcuts">

                        <Link to="/my-orders" className="account-shortcut">
                            <span>📦</span>
                            <div>
                                <strong>My Orders</strong>
                                <p>View and track your orders</p>
                            </div>
                            <b>→</b>
                        </Link>

                        <Link to="/#wishlist" className="account-shortcut">
                            <span>❤️</span>
                            <div>
                                <strong>My Wishlist</strong>
                                <p>See your favourite products</p>
                            </div>
                            <b>→</b>
                        </Link>

                    </div>

                </section>

                <div className="account-footer">
                    Thank you for shopping with MY STORE ❤️
                </div>

            </div>

        </main>
    );
}

export default Account;
