
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Checkout() {
    const navigate = useNavigate();

    const [savedAddresses, setSavedAddresses] = useState([]);
    const [addressLoading, setAddressLoading] = useState(true);
    const [selectedAddressId, setSelectedAddressId] = useState("");
    const [saveAddressForLater, setSaveAddressForLater] = useState(false);

    const [cart, setCart] = useState(() => {
        try {
            const savedCart = JSON.parse(
                localStorage.getItem("mystore_cart") || "[]"
            );
            return Array.isArray(savedCart) ? savedCart : [];
        } catch {
            return [];
        }
    });

    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        email: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        paymentMethod: "COD"
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // COUPON MANAGEMENT
    const [couponCode, setCouponCode] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponMessage, setCouponMessage] = useState("");
    const [couponLoading, setCouponLoading] = useState(false);

    const total = cart.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0
    );

    // Load customer's saved delivery addresses
    useEffect(() => {
        async function fetchSavedAddresses() {
            const token = localStorage.getItem("token");

            if (!token) {
                setAddressLoading(false);
                return;
            }

            try {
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
                    throw new Error(data.message || "Could not load addresses");
                }

                const addresses = Array.isArray(data)
                    ? data
                    : data.addresses || [];

                setSavedAddresses(addresses);

                const defaultAddress =
                    addresses.find((address) => address.isDefault);

                if (defaultAddress) {
                    setSelectedAddressId(defaultAddress._id);

                    setFormData((current) => ({
                        ...current,
                        name: defaultAddress.name || "",
                        phone: defaultAddress.phone || "",
                        email: defaultAddress.email || "",
                        address: defaultAddress.address || "",
                        city: defaultAddress.city || "",
                        state: defaultAddress.state || "",
                        pincode: defaultAddress.pincode || ""
                    }));
                }

            } catch (error) {
                console.error("Address loading error:", error);
            } finally {
                setAddressLoading(false);
            }
        }

        fetchSavedAddresses();
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value
        }));
    }
    // APPLY COUPON
    async function handleApplyCoupon() {
        if (!couponCode.trim()) {
            setCouponMessage("Please enter a coupon code.");
            return;
        }

        if (cart.length === 0) {
            setCouponMessage("Your cart is empty.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setCouponMessage("Please log in to apply a coupon.");
            return;
        }

        setCouponLoading(true);
        setCouponMessage("");

        try {
            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/coupons/validate",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        code: couponCode,
                        items: cart.map(item => ({
                            productId: item._id,
                            quantity: item.quantity
                        }))
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Invalid coupon.");
            }

            setAppliedCoupon(data);
            setCouponCode(data.coupon.code);
            setCouponMessage(data.message);

        } catch (error) {
            setCouponMessage(error.message);
        } finally {
            setCouponLoading(false);
        }
    }

    // REMOVE COUPON
    function handleRemoveCoupon() {
        setAppliedCoupon(null);
        setCouponCode("");
        setCouponMessage("Coupon removed.");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (cart.length === 0) {
            setMessage("Your cart is empty.");
            return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
            setMessage("Please log in before placing your order.");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                "https://my-fullstack-website-039q.onrender.com/api/orders",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        items: cart.map((item) => ({
                            productId: item._id,
                            quantity: item.quantity
                        })),
                        shippingAddress: {
                            name: formData.name,
                            phone: formData.phone,
                            email: formData.email,
                            address: formData.address,
                            city: formData.city,
                            state: formData.state,
                            pincode: formData.pincode
                        },
                        paymentMethod: formData.paymentMethod,
                        couponCode: appliedCoupon?.coupon?.code || ""
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Could not place your order."
                );
            }


            // Save this address only if it does not already exist
            if (saveAddressForLater) {
                const normalize = (value) =>
                    String(value || "").trim().replace(/\s+/g, " ").toLowerCase();

                const addressAlreadyExists = savedAddresses.some((saved) => {
                    return (
                        normalize(saved.name) === normalize(formData.name) &&
                        normalize(saved.phone) === normalize(formData.phone) &&
                        normalize(saved.address) === normalize(formData.address) &&
                        normalize(saved.city) === normalize(formData.city) &&
                        normalize(saved.state) === normalize(formData.state) &&
                        normalize(saved.pincode) === normalize(formData.pincode)
                    );
                });

                if (!addressAlreadyExists) {
                    const addressResponse = await fetch(
                        "https://my-fullstack-website-039q.onrender.com/api/auth/addresses",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                label: "Home",
                                name: formData.name,
                                phone: formData.phone,
                                email: formData.email,
                                address: formData.address,
                                city: formData.city,
                                state: formData.state,
                                pincode: formData.pincode
                            })
                        }
                    );

                    const addressData = await addressResponse.json();

                    if (!addressResponse.ok) {
                        console.error(
                            "Order placed, but address could not be saved:",
                            addressData.message
                        );
                    } else {
                        console.log("New address saved successfully!");
                    }
                } else {
                    console.log("This address is already saved. Skipping duplicate.");
                }
            }


            localStorage.removeItem("mystore_cart");
            setCart([]);

            navigate("/order-confirmation", {
                state: {
                    order: data.order
                }
            });


        } catch (error) {
            setMessage(error.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="checkout-page">

            <div className="checkout-header">
                <Link to="/" className="checkout-logo">
                    MY<span>STORE</span>
                </Link>

                <h1>Checkout</h1>
                <p>Complete your details to place your order.</p>
            </div>

            <div className="checkout-container">

                <form
                    className="checkout-form"
                    onSubmit={handleSubmit}
                >
                    <h2>Delivery Information</h2>

                    <p className="checkout-subtitle">
                        Where should we deliver your order?
                    </p>

                    {/* SAVED DELIVERY ADDRESSES */}
                    <div className="checkout-saved-addresses">

                        <h3>Choose a Saved Address</h3>

                        {addressLoading ? (
                            <p>Loading your saved addresses...</p>
                        ) : savedAddresses.length > 0 ? (
                            <div className="checkout-address-list">

                                {savedAddresses.map((address) => (
                                    <label
                                        className={`checkout-address-card ${selectedAddressId === address._id
                                            ? "selected"
                                            : ""
                                            }`}
                                        key={address._id}
                                    >
                                        <input
                                            type="radio"
                                            name="savedAddress"
                                            checked={selectedAddressId === address._id}
                                            onChange={() => {
                                                setSelectedAddressId(address._id);

                                                setFormData((current) => ({
                                                    ...current,
                                                    name: address.name || "",
                                                    phone: address.phone || "",
                                                    email: address.email || "",
                                                    address: address.address || "",
                                                    city: address.city || "",
                                                    state: address.state || "",
                                                    pincode: address.pincode || ""
                                                }));
                                            }}
                                        />

                                        <div className="checkout-address-content">
                                            <div className="checkout-address-heading">
                                                <strong>{address.label}</strong>

                                                {address.isDefault && (
                                                    <span>Default</span>
                                                )}
                                            </div>

                                            <p>{address.name}</p>
                                            <p>{address.phone}</p>
                                            <p>{address.address}</p>
                                            <p>
                                                {address.city}, {address.state} - {address.pincode}
                                            </p>
                                        </div>
                                    </label>
                                ))}

                            </div>
                        ) : (
                            <p>No saved addresses found. Please enter your delivery details below.</p>
                        )}

                    </div>

                    <div className="checkout-field">
                        <label>Full Name</label>
                        <input
                            type="text"
                            name="name"
                            placeholder="Enter your full name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="checkout-row">
                        <div className="checkout-field">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                name="phone"
                                placeholder="10-digit mobile number"
                                value={formData.phone}
                                onChange={handleChange}
                                pattern="[6-9][0-9]{9}"
                                maxLength="10"
                                required
                            />
                        </div>

                        <div className="checkout-field">
                            <label>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="checkout-field">
                        <label>Full Address</label>
                        <textarea
                            name="address"
                            placeholder="House number, street, area"
                            value={formData.address}
                            onChange={handleChange}
                            rows="3"
                            required
                        />
                    </div>

                    <div className="checkout-row">
                        <div className="checkout-field">
                            <label>City</label>
                            <input
                                type="text"
                                name="city"
                                placeholder="Your city"
                                value={formData.city}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="checkout-field">
                            <label>State</label>
                            <input
                                type="text"
                                name="state"
                                placeholder="Your state"
                                value={formData.state}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>

                    <div className="checkout-field">
                        <label>PIN Code</label>
                        <input
                            type="text"
                            name="pincode"
                            placeholder="6-digit PIN code"
                            value={formData.pincode}
                            onChange={handleChange}
                            pattern="[0-9]{6}"
                            maxLength="6"
                            required
                        />
                    </div>

                    {/* SAVE ADDRESS FOR FUTURE ORDERS */}
                    <label className="save-address-checkbox">
                        <input
                            type="checkbox"
                            checked={saveAddressForLater}
                            onChange={(event) =>
                                setSaveAddressForLater(event.target.checked)
                            }
                        />

                        <span>
                            <strong>Save this address for later</strong>
                            <small>Use this delivery address for future orders.</small>
                        </span>
                    </label>

                    <h2 className="payment-heading">
                        Payment Method
                    </h2>

                    <label className="payment-option">
                        <input
                            type="radio"
                            name="paymentMethod"
                            value="COD"
                            checked={formData.paymentMethod === "COD"}
                            onChange={handleChange}
                        />

                        <span>
                            <strong>Cash on Delivery</strong>
                            <small>Pay when your order arrives.</small>
                        </span>
                    </label>

                    {message && (
                        <p className="checkout-message">
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="place-order-button"
                        disabled={loading || cart.length === 0}
                    >
                        {loading ? "Placing Order..." : "Place Order"}
                    </button>

                    <Link to="/" className="back-to-store">
                        ← Continue Shopping
                    </Link>
                </form>

                <div className="order-summary">
                    <h2>Your Order</h2>
                    {/* COUPON SECTION */}
                    <div className="checkout-coupon-box">
                        <h3>🎟️ Apply Coupon</h3>

                        <div className="checkout-coupon-controls">
                            <input
                                type="text"
                                placeholder="Enter coupon code"
                                value={couponCode}
                                onChange={(event) =>
                                    setCouponCode(event.target.value.toUpperCase())
                                }
                                disabled={Boolean(appliedCoupon)}
                            />

                            {appliedCoupon ? (
                                <button
                                    type="button"
                                    onClick={handleRemoveCoupon}
                                >
                                    Remove
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleApplyCoupon}
                                    disabled={couponLoading || cart.length === 0}
                                >
                                    {couponLoading ? "Checking..." : "Apply"}
                                </button>
                            )}
                        </div>

                        {couponMessage && (
                            <p className={`checkout-coupon-message ${appliedCoupon ? "success" : "error"
                                }`}>
                                {couponMessage}
                            </p>
                        )}
                    </div>
                    {cart.length === 0 ? (
                        <div className="checkout-empty">
                            <p>Your cart is empty.</p>
                            <Link to="/">Browse Products</Link>
                        </div>
                    ) : (
                        <>
                            <div className="checkout-products">
                                {cart.map((item) => (
                                    <div
                                        className="checkout-product"
                                        key={item._id}
                                    >
                                        <img
                                            src={
                                                item.image ||
                                                "https://placehold.co/100x100?text=Product"
                                            }
                                            alt={item.name}
                                        />

                                        <div className="checkout-product-info">
                                            <h3>{item.name}</h3>
                                            <p>
                                                Quantity: {item.quantity}
                                            </p>
                                        </div>

                                        <strong>
                                            ₹{(
                                                Number(item.price) *
                                                item.quantity
                                            ).toLocaleString("en-IN")}
                                        </strong>
                                    </div>
                                ))}
                            </div>

                            {appliedCoupon ? (
                                <div className="coupon-price-breakdown">

                                    <div>
                                        <span>Original Subtotal</span>
                                        <strong>
                                            ₹{appliedCoupon.originalSubtotal.toLocaleString("en-IN")}
                                        </strong>
                                    </div>

                                    {appliedCoupon.productDiscount > 0 && (
                                        <div>
                                            <span>Product Discount</span>
                                            <strong className="coupon-saving">
                                                -₹{appliedCoupon.productDiscount.toLocaleString("en-IN")}
                                            </strong>
                                        </div>
                                    )}

                                    <div>
                                        <span>Coupon Discount</span>
                                        <strong className="coupon-saving">
                                            -₹{appliedCoupon.couponDiscount.toLocaleString("en-IN")}
                                        </strong>
                                    </div>

                                    <div className="order-total">
                                        <span>Final Amount</span>
                                        <strong>
                                            ₹{appliedCoupon.finalTotal.toLocaleString("en-IN")}
                                        </strong>
                                    </div>

                                    <p className="coupon-total-saving">
                                        🎉 You saved ₹{appliedCoupon.totalDiscount.toLocaleString("en-IN")}!
                                    </p>
                                </div>
                            ) : (
                                <div className="order-total">
                                    <span>Total Amount</span>
                                    <strong>₹{total.toLocaleString("en-IN")}</strong>
                                </div>
                            )}
                        </>
                    )}
                </div>

            </div>
        </div>
    );
}

export default Checkout;
