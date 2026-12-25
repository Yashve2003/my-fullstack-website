
import { useEffect, useState } from "react";
import "./App.css";
import StoreIntro from "./StoreIntro";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useCart } from "./context/CartContext";

function Store() {
  const navigate = useNavigate();
  const location = useLocation();

  const [showMobileMenu, setShowMobileMenu] = useState(false);
  useEffect(() => {
    if (!showMobileMenu) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
        document.body.style.overflow = previousOverflow;
    };
}, [showMobileMenu]);
  const [showLogoutToast, setShowLogoutToast] = useState(false);
const [showIntro, setShowIntro] = useState(() => {
  return !localStorage.getItem("mystore_intro_seen");
});

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return Boolean(localStorage.getItem("token"));
  });
  // Get logged-in user details
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

useEffect(() => {
  if (!showIntro) return;

  const timer = setTimeout(() => {
    localStorage.setItem("mystore_intro_seen", "true");
    setShowIntro(false);
  }, 4000);

  return () => clearTimeout(timer);
}, [showIntro]);

  // Customer notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);


function handleLogout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  setWishlist([]);
  setIsLoggedIn(false);
  setCurrentUser(null);
  setShowMobileMenu(false);

  setShowLogoutToast(true);

  setTimeout(() => {
    setShowLogoutToast(false);
  }, 3000);

  navigate("/");
}

  // Mark one notification as read
  async function handleMarkAsRead(notificationId) {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `https://my-fullstack-website-039q.onrender.com/api/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Could not mark notification as read");
      }

      setNotifications((current) =>
        current.map((item) =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      alert(error.message);
    }
  }

  // Mark all notifications as read
  async function handleMarkAllAsRead() {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://my-fullstack-website-039q.onrender.com/api/notifications/read-all",
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Could not update notifications");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      alert(error.message);
    }
  }

  // Open an order from its notification
  function handleOpenNotification(notification) {
    if (!notification.isRead) {
      handleMarkAsRead(notification._id);
    }

    setShowNotifications(false);

    if (notification.order?._id) {
      navigate(`/my-orders/${notification.order._id}`);
    }
  }

  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("newest");

  // CALCULATE PRODUCT SALE PRICE
  const getDiscountedPrice = (product) => {
    const price = Number(product?.price || 0);

    const discount = Math.min(
      100,
      Math.max(0, Number(product?.discountPercentage || 0))
    );

    return Math.round(
      (price * (1 - discount / 100) + Number.EPSILON) * 100
    ) / 100;
  };

  // Product pagination
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 8;

  const categories = [
    "All",
    ...new Set(
      products
        .map((product) => product.category)
        .filter(Boolean)
    ),
  ];

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" ||
      product.category?.toLowerCase() === selectedCategory.toLowerCase();

    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !search ||
      product.name?.toLowerCase().includes(search) ||
      product.brand?.toLowerCase().includes(search) ||
      product.category?.toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
      case "price-low":
        return getDiscountedPrice(a) - getDiscountedPrice(b);

      case "price-high":
        return getDiscountedPrice(b) - getDiscountedPrice(a);

      case "name":
        return (a.name || "").localeCompare(b.name || "");

      case "newest":
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);

      default:
        return 0;
    }
  });

  // Pagination calculations
  const totalPages = Math.ceil(sortedProducts.length / productsPerPage);

  const startIndex = (currentPage - 1) * productsPerPage;

  const paginatedProducts = sortedProducts.slice(
    startIndex,
    startIndex + productsPerPage
  );

  // Reset to page 1 when search, category or sorting changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, sortOption]);

  // Restore cart from localStorage

  const { cart, setCart } = useCart();

  // Wishlist: guest wishlist uses localStorage
  // Logged-in customer wishlist loads from MongoDB
  const [wishlist, setWishlist] = useState(() => {
    if (localStorage.getItem("token")) {
      return [];
    }

    try {
      const savedWishlist = localStorage.getItem("mystore_wishlist");
      const parsedWishlist = savedWishlist
        ? JSON.parse(savedWishlist)
        : [];

      return Array.isArray(parsedWishlist) ? parsedWishlist : [];
    } catch {
      return [];
    }
  });

  const [showCart, setShowCart] = useState(false);
  const [cartToast, setCartToast] = useState("");
  // Automatically open cart when arriving from Product Details
  useEffect(() => {
    if (location.state?.openCart) {
      setShowCart(true);
      navigate("/", { replace: true, state: null });
    }
  }, [location.state, navigate]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load products from MongoDB
  useEffect(() => {
    fetch("https://my-fullstack-website-039q.onrender.com/api/products")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load products");
        }
        return response.json();
      })
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch((error) => {
        setError(error.message);
        setLoading(false);
      });
  }, []);

  // Fetch customer notifications and refresh every 30 seconds
  useEffect(() => {
    if (!isLoggedIn) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "https://my-fullstack-website-039q.onrender.com/api/notifications",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Could not load notifications");
        }

        const data = await response.json();

        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      } catch (error) {
        console.error("Notification fetch error:", error);
      }
    };

    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, [isLoggedIn]);

  // LOAD WISHLIST FROM MONGODB FOR LOGGED-IN CUSTOMER
  useEffect(() => {
    if (!isLoggedIn) return;

    let cancelled = false;

    async function loadWishlist() {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          "https://my-fullstack-website-039q.onrender.com/api/wishlist",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load wishlist");
        }

        if (!cancelled) {
          setWishlist(data.wishlist || []);
        }
      } catch (error) {
        console.error("Wishlist loading error:", error);
        if (!cancelled) alert(error.message);
      }
    }

    loadWishlist();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  // Save wishlist locally only for guest customers
  useEffect(() => {
    if (!isLoggedIn) {
      localStorage.setItem(
        "mystore_wishlist",
        JSON.stringify(wishlist)
      );
    }
  }, [wishlist, isLoggedIn]);

  // Cart calculations
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );
  // Add or remove product from wishlist
  // ADD OR REMOVE PRODUCT FROM WISHLIST
  async function toggleWishlist(product) {
    const alreadySaved = wishlist.some(
      (item) => item._id === product._id
    );

    // Logged-in customer: save changes in MongoDB
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          alreadySaved
            ? `https://my-fullstack-website-039q.onrender.com/api/wishlist/${product._id}`
            : "https://my-fullstack-website-039q.onrender.com/api/wishlist",
          {
            method: alreadySaved ? "DELETE" : "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            ...(alreadySaved
              ? {}
              : {
                body: JSON.stringify({
                  productId: product._id,
                }),
              }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Wishlist update failed");
        }

        setWishlist(data.wishlist || []);
      } catch (error) {
        alert(error.message);
      }

      return;
    }

    // Guest customer: use localStorage
    if (alreadySaved) {
      setWishlist((currentWishlist) =>
        currentWishlist.filter(
          (item) => item._id !== product._id
        )
      );
    } else {
      setWishlist((currentWishlist) => [
        ...currentWishlist,
        product,
      ]);
    }
  }

  // Remove product from wishlist
  // REMOVE PRODUCT FROM WISHLIST
  async function removeFromWishlist(id) {
    if (isLoggedIn) {
      try {
        const token = localStorage.getItem("token");

        const response = await fetch(
          `https://my-fullstack-website-039q.onrender.com/api/wishlist/${id}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not remove product");
        }

        setWishlist(data.wishlist || []);
      } catch (error) {
        alert(error.message);
      }

      return;
    }

    // Guest customer
    setWishlist((currentWishlist) =>
      currentWishlist.filter(
        (item) => item._id !== id
      )
    );
  }
  // ADD PRODUCT TO CART USING SALE PRICE
  function addToCart(product) {
    
    if (product.stock <= 0) {
      alert("This product is out of stock.");
      return;
    }
setCartToast(`${product.name} added to your bag`);

setTimeout(() => {
  setCartToast("");
}, 2500);
    const salePrice = getDiscountedPrice(product);

    const existingItem = cart.find(
      (item) => item._id === product._id
    );

    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert("You have reached the available stock limit.");
        return;
      }

      setCart((currentCart) =>
        currentCart.map((item) =>
          item._id === product._id
            ? {
              ...item,
              price: salePrice,
              originalPrice: Number(product.price),
              discountPercentage: Number(
                product.discountPercentage || 0
              ),
              quantity: item.quantity + 1
            }
            : item
        )
      );
    } else {
      setCart((currentCart) => [
        ...currentCart,
        {
          ...product,
          originalPrice: Number(product.price),
          price: salePrice,
          discountPercentage: Number(
            product.discountPercentage || 0
          ),
          quantity: 1
        }
      ]);
    }
  }

  // Increase quantity
  function increaseQuantity(id) {
    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item._id === id) {
          const product = products.find(
            (product) => product._id === id
          );

          if (!product || item.quantity >= product.stock) {
            alert("Maximum available stock reached.");
            return item;
          }

          return { ...item, quantity: item.quantity + 1 };
        }

        return item;
      })
    );
  }

  // Decrease quantity
  function decreaseQuantity(id) {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item._id === id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  // Remove product
  function removeFromCart(id) {
    setCart((currentCart) =>
      currentCart.filter((item) => item._id !== id)
    );
  }



  if (showIntro) {
    return <StoreIntro onFinish={() => setShowIntro(false)} />;
  }
  return (
    <div className="website">
      {cartToast && (
  <div className="cart-success-toast">
    <span className="cart-success-icon">✓</span>
    <div>
      <strong>Added to your bag</strong>
      <p>{cartToast}</p>
    </div>
    <button
      type="button"
      onClick={() => setCartToast("")}
      aria-label="Dismiss notification"
    >
      ×
    </button>
  </div>
)}
{showLogoutToast && (
  <div className="logout-toast">
    <div className="logout-toast-icon">✓</div>

    <div className="logout-toast-content">
      <strong>Signed out successfully</strong>
      <span>Thank you for visiting MY STORE.</span>
    </div>

    <button
      type="button"
      onClick={() => setShowLogoutToast(false)}
    >
      ×
    </button>
  </div>
)}


      {/* NAVBAR */}
      <header className="navbar">
        <h2 className="logo">
          MY<span>STORE</span>
        </h2>

        {/* Desktop navigation */}
        <nav className="desktop-navigation">
          <a href="/">Home</a>
          <a href="#products">Products</a>
          <a href="#categories">Categories</a>
          {isLoggedIn && (
            <Link to="/my-orders">Track Order</Link>
          )}
        </nav>


        <div className="desktop-nav-actions">
          <Link to="/my-orders" className="orders-nav-btn">
            My Orders
          </Link>

          {isLoggedIn && (
            <Link to="/account" className="account-nav-btn">
              👤 My Account
            </Link>
          )}

          <button
            className="wishlist-nav-btn"
            onClick={() =>
              document.getElementById("wishlist")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            ❤️ Wishlist ({wishlist.length})
          </button>

          <button
            className="cart-button"
            onClick={() => setShowCart(true)}
          >
            My Cart ({cartCount})
          </button>

          {isLoggedIn && (
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-bell"
                onClick={() => setShowNotifications((value) => !value)}
                aria-label="Notifications"
              >
                <span className="notification-bell-icon">🔔</span>
                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <div>
                      <h3>Notifications</h3>
                      <p>{unreadCount} unread messages</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                    >
                      ×
                    </button>
                  </div>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notification-mark-all"
                      onClick={handleMarkAllAsRead}
                    >
                      Mark all as read
                    </button>
                  )}

                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">
                        <span>🔔</span>
                        <h4>You're all caught up!</h4>
                        <p>New order updates will appear here.</p>
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification._id}
                          className={`notification-item ${notification.isRead ? "read" : "unread"
                            }`}
                          onClick={() => handleOpenNotification(notification)}
                        >
                          <span className="notification-item-icon">
                            {notification.type === "order_delivered"
                              ? "✓"
                              : notification.type === "order_cancelled"
                                ? "×"
                                : "📦"}
                          </span>

                          <span className="notification-item-content">
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <small>
                              {new Date(notification.createdAt).toLocaleString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </small>
                          </span>

                          {!notification.isRead && (
                            <span className="notification-unread-dot" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {isLoggedIn ? (
            <button
              className="login-nav-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          ) : (
            <Link to="/login" className="login-nav-btn">
              Login
            </Link>
          )}
        </div>

        {/* Mobile hamburger button */}
        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setShowMobileMenu(true)}
          aria-label="Open navigation menu"
        >
          ☰
        </button>

        {/* Mobile sidebar */}
        {showMobileMenu && (
          <div
            className="mobile-menu-overlay"
            onClick={() => setShowMobileMenu(false)}
          >
            <aside
              className="mobile-sidebar"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mobile-sidebar-header">
                <h2 className="logo">
                  MY<span>STORE</span>
                </h2>

                <button
                  type="button"
                  className="mobile-menu-close"
                  onClick={() => setShowMobileMenu(false)}
                  aria-label="Close menu"
                >
                  ×
                </button>
              </div>

              {/* CUSTOMER PROFILE */}
              {isLoggedIn && currentUser && (
                <button
                  type="button"
                  className="mobile-user-profile"
                  onClick={() => {
                    setShowMobileMenu(false);
                    navigate("/account");
                  }}
                >
                  <div className="mobile-user-avatar">
                    {currentUser.name
                      ? currentUser.name.charAt(0).toUpperCase()
                      : "U"}
                  </div>

                  <div className="mobile-user-details">
                    <h3>{currentUser.name || "Welcome!"}</h3>
                    <p>{currentUser.email || "MY STORE Member"}</p>
                    <span>
                      {(currentUser.role || "customer").toUpperCase()} ACCOUNT
                    </span>
                  </div>
                </button>
              )}

              <p className="mobile-menu-heading">
                YOUR MENU
              </p>

              <nav className="mobile-sidebar-links">

                <button
                  type="button"
                  className="mobile-notification-link"
                  onClick={() => setShowNotifications((value) => !value)}
                >
                  <span>🔔 Notifications</span>

                  {unreadCount > 0 && (
                    <span className="mobile-notification-badge">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="mobile-notification-panel">
                    <div className="mobile-notification-panel-header">
                      <strong>Notifications</strong>
                      <span>{unreadCount} unread</span>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="notification-mark-all"
                        onClick={handleMarkAllAsRead}
                      >
                        Mark all as read
                      </button>
                    )}

                    <div className="mobile-notification-list">
                      {notifications.length === 0 ? (
                        <p>No notifications yet.</p>
                      ) : (
                        notifications.map((notification) => (
                          <button
                            type="button"
                            key={notification._id}
                            className={`notification-item ${notification.isRead ? "read" : "unread"
                              }`}
                            onClick={() => {
                              setShowMobileMenu(false);
                              handleOpenNotification(notification);
                            }}
                          >
                            <strong>{notification.title}</strong>
                            <span>{notification.message}</span>
                            <small>
                              {new Date(notification.createdAt).toLocaleString("en-IN")}
                            </small>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <Link
                  to="/"
                  onClick={() => setShowMobileMenu(false)}
                >
                  🏠 Home
                </Link>

                <a
                  href="#products"
                  onClick={() => setShowMobileMenu(false)}
                >
                  🛍️ Products
                </a>

                {isLoggedIn ? (
                  <>

                    <Link
                      to="/my-orders"
                      onClick={() => setShowMobileMenu(false)}
                    >
                      📦 My Orders
                    </Link>

                    {isLoggedIn && (
                      <Link
                        to="/account"
                        onClick={() => setShowMobileMenu(false)}
                      >
                        👤 My Account
                      </Link>
                    )}


                    <button
                      type="button"
                      className="mobile-logout-btn"
                      onClick={handleLogout}
                    >
                      <span>↪</span> Logout
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setShowMobileMenu(false)}
                  >
                    👤 Login
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    document.getElementById("wishlist")?.scrollIntoView({
                      behavior: "smooth"
                    });
                  }}
                >
                  ❤️ Wishlist ({wishlist.length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    setShowCart(true);
                  }}
                >
                  🛒 My Cart ({cartCount})
                </button>
              </nav>

              <div className="mobile-sidebar-footer">
                MY STORE © 2026
              </div>
            </aside>
          </div>
        )}
      </header>


      {/* HERO */}

{/* LUXURY FASHION HERO */}
<section className="hero luxury-hero">
  <div className="luxury-hero-content">

    <p className="hero-tag">
      THE NEW FASHION COLLECTION
    </p>

    <h1>
      Style That
      <br />
      Defines <span>You.</span>
    </h1>

    <div className="luxury-hero-line"></div>

    <p className="luxury-hero-description">
      Discover timeless fashion, refined details
      and styles made to express who you are.
    </p>

    <a href="#products" className="luxury-shop-button">
      EXPLORE COLLECTION
      <span>→</span>
    </a>

    <p className="luxury-hero-note">
      ELEGANCE IN EVERY DETAIL
    </p>

  </div>

<div className="luxury-hero-visual">
  <img
    src="/images/luxury-unisex-fashion.jpg"
    alt="MY STORE luxury unisex fashion collection"
  />
</div>
</section>


      {/* PRODUCTS */}
      <main id="products" className="products-section">
        <p className="section-tag">OUR COLLECTION</p>
        <h2>Our Products</h2>

        {loading && <p>Loading products...</p>}
        {error && <p className="error">{error}</p>}

        {!loading && !error && products.length === 0 && (
          <p>No products available yet.</p>
        )}
        {/* PRODUCT SEARCH */}
        <div className="product-search-container">
          <div className="product-search-box">
            <span className="product-search-icon">🔍</span>

            <input
              type="text"
              placeholder="Search products by name, brand or category..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            {searchTerm && (
              <button
                type="button"
                className="product-search-clear"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>
        </div>
        <div className="product-sort-container">
          <label htmlFor="product-sort">Sort Products:</label>

          <select
            id="product-sort"
            value={sortOption}
            onChange={(event) => setSortOption(event.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>
        <div id="categories" className="category-filter">
          {categories.map((category) => (
            <button
              type="button"
              key={category}
              className={selectedCategory === category ? "active" : ""}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {!loading && !error && filteredProducts.length === 0 ? (
          <div className="no-search-results">
            <h3>No products found 🔍</h3>
            <p>Try another product name or category.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("All");
              }}
            >
              Clear Search
            </button>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {paginatedProducts.map((product) => (
                <div className="product-card" key={product._id}>
                  <Link to={`/product/${product._id}`} className="product-image-link">
                    <img
                      src={
                        product.image ||
                        "https://placehold.co/400x300?text=Product"
                      }
                      alt={product.name}
                      onError={(event) => {
                        event.currentTarget.src =
                          "https://placehold.co/400x300?text=Product";
                      }}
                    />
                  </Link>
                  <button
                    type="button"
                    className="wishlist-heart"
                    onClick={() => toggleWishlist(product)}
                    aria-label={
                      wishlist.some((item) => item._id === product._id)
                        ? "Remove from wishlist"
                        : "Add to wishlist"
                    }
                  >
                    {wishlist.some((item) => item._id === product._id)
                      ? "❤️"
                      : "🤍"}
                  </button>
                  <div className="product-info">
                    <p className="category">{product.category}</p>
                    <h3>
                      <Link to={`/product/${product._id}`} className="product-name-link">
                        {product.name}
                      </Link>
                    </h3>

                    <p className="description">
                      {product.description}
                    </p>

                    <div className="product-bottom">
                      <div className="product-price-display">
                        {Number(product.discountPercentage || 0) > 0 ? (
                          <>
                            <span className="product-original-price">
                              ₹{Number(product.price).toLocaleString("en-IN")}
                            </span>

                            <strong className="product-sale-price">
                              ₹{getDiscountedPrice(product).toLocaleString("en-IN")}
                            </strong>

                            <span className="product-discount-badge">
                              {product.discountPercentage}% OFF
                            </span>
                          </>
                        ) : (
                          <strong>
                            ₹{Number(product.price).toLocaleString("en-IN")}
                          </strong>
                        )}
                      </div>

                      <span>Stock: {product.stock}</span>
                    </div>

                    <button
                      className="shop-button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0}
                    >
                      {product.stock <= 0
                        ? "Out of Stock"
                        : "Add to Cart"}
                    </button>
                  </div>
                </div>

              ))}
            </div>
            {/* PRODUCT PAGINATION */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((page) => page - 1);

                    document.getElementById("products")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  disabled={currentPage === 1}
                >
                  ← Previous
                </button>

                {Array.from({ length: totalPages }, (_, index) => (
                  <button
                    type="button"
                    key={index + 1}
                    className={currentPage === index + 1 ? "active" : ""}
                    onClick={() => {
                      setCurrentPage(index + 1);

                      document.getElementById("products")?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                  >
                    {index + 1}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage((page) => page - 1);

                    document.getElementById("products")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  disabled={currentPage === totalPages}
                >
                  Next →
                </button>
              </div>
            )}

            <p className="pagination-info">
              Showing{" "}
              {sortedProducts.length === 0 ? 0 : startIndex + 1}
              {" - "}
              {Math.min(startIndex + productsPerPage, sortedProducts.length)}
              {" of "}
              {sortedProducts.length} products
            </p>
          </>
        )}
      </main>


      {/* WISHLIST SECTION */}
      <section id="wishlist" className="wishlist-section">
        <p className="section-tag">YOUR FAVOURITES</p>
        <h2>My Wishlist ❤️</h2>

        {wishlist.length === 0 ? (
          <div className="empty-wishlist">
            <h3>Your wishlist is empty!</h3>
            <p>Click the heart on any product to save it here.</p>
          </div>
        ) : (
          <div className="product-grid">
            {wishlist.map((item) => {
              const currentProduct = products.find(
                (product) => product._id === item._id
              );

              const product = currentProduct || item;

              return (
                <div className="product-card" key={item._id}>
                  <img
                    src={
                      product.image ||
                      "https://placehold.co/400x300?text=Product"
                    }
                    alt={product.name}
                  />

                  <div className="product-info">
                    <p className="category">{product.category}</p>
                    <h3>{product.name}</h3>

                    <div className="product-bottom">
                      <div className="product-price-display">
                        {Number(product.discountPercentage || 0) > 0 ? (
                          <>
                            <span className="product-original-price">
                              ₹{Number(product.price).toLocaleString("en-IN")}
                            </span>

                            <strong className="product-sale-price">
                              ₹{getDiscountedPrice(product).toLocaleString("en-IN")}
                            </strong>

                            <span className="product-discount-badge">
                              {product.discountPercentage}% OFF
                            </span>
                          </>
                        ) : (
                          <strong>
                            ₹{Number(product.price).toLocaleString("en-IN")}
                          </strong>
                        )}
                      </div>

                      <span>Stock: {product.stock}</span>
                    </div>

                    <button
                      className="shop-button"
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0}
                    >
                      {product.stock <= 0
                        ? "Out of Stock"
                        : "Add to Cart"}
                    </button>

                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => removeFromWishlist(item._id)}
                    >
                      Remove from Wishlist
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>


      {/* RIGHT SIDE CART DRAWER */}
      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => setShowCart(false)}
        >
          <div
            className="cart-drawer"
            onClick={(event) => event.stopPropagation()}
          >

            {/* CART HEADER */}
            <div className="cart-drawer-header">
              <h2>My Cart ({cartCount})</h2>

              <button
                className="cart-close"
                onClick={() => setShowCart(false)}
                aria-label="Close cart"
              >
                ×
              </button>
            </div>

            {/* CART PRODUCTS */}
            <div className="cart-drawer-body">
              {cart.length === 0 ? (
                <div className="empty-cart">
                  <h3>Your cart is empty!</h3>
                  <p>
                    Start shopping and add your favourite products.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div className="cart-item" key={item._id}>
                    <img
                      src={
                        item.image ||
                        "https://placehold.co/100x100?text=Product"
                      }
                      alt={item.name}
                    />

                    <div className="cart-item-details">
                      <h3>{item.name}</h3>

                      <div className="cart-sale-price-display">
                        {item.originalPrice > item.price && (
                          <span className="product-original-price">
                            ₹{item.originalPrice.toLocaleString("en-IN")}
                          </span>
                        )}

                        <strong className="product-sale-price">
                          ₹{item.price.toLocaleString("en-IN")}
                        </strong>
                      </div>

                      <div className="cart-quantity">
                        <button
                          onClick={() => decreaseQuantity(item._id)}
                        >
                          -
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() => increaseQuantity(item._id)}
                        >
                          +
                        </button>
                      </div>

                      <button
                        className="cart-remove"
                        onClick={() => removeFromCart(item._id)}
                      >
                        Remove
                      </button>
                    </div>

                    <strong className="cart-item-total">
                      ₹{(
                        item.price * item.quantity
                      ).toLocaleString("en-IN")}
                    </strong>
                  </div>
                ))
              )}
            </div>

            {/* CART FOOTER */}
            <div className="cart-drawer-footer">
              <div className="cart-total">
                <span>Subtotal</span>

                <strong>
                  ₹{cartTotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <Link
                to="/checkout"
                className="shop-button cart-continue"
                onClick={() => setShowCart(false)}
              >
                Proceed to Checkout
              </Link>
            </div>

          </div>
        </div>
      )}

      {/* FOOTER */}

      {/* PREMIUM FOOTER */}
      <footer className="store-footer">
        <div className="store-footer-container">

          {/* BRAND */}
          <div className="footer-brand">
          <img
  src="/images/mystore-logo.png"
  alt="MY STORE Luxury Fashion"
  className="footer-logo"
/>
            <p>
              Discover quality products at great prices.
              Shop your favourites and enjoy a simple shopping experience.
            </p>
          </div>

          {/* SHOP LINKS */}
          <div className="footer-column">
            <h3>Shop</h3>
            <Link to="/">Home</Link>
            <a href="#products">All Products</a>
            <a href="#categories">Categories</a>
          </div>

          {/* CUSTOMER LINKS */}
          <div className="footer-column">
            <h3>My Account</h3>
            {isLoggedIn ? (
              <>
                <Link to="/account">My Account</Link>
                <Link to="/my-orders">My Orders</Link>
              </>
            ) : (
              <Link to="/login">Login / Register</Link>
            )}
            <button
              type="button"
              onClick={() =>
                document.getElementById("wishlist")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              My Wishlist
            </button>
          </div>

          {/* QUICK ACTIONS */}
          <div className="footer-column">
            <h3>Shopping Help</h3>
            {isLoggedIn && (
              <Link to="/my-orders">Track Order</Link>
            )}
            <button type="button" onClick={() => setShowCart(true)}>
              My Cart ({cartCount})
            </button>
            <a href="#products">Continue Shopping</a>
          </div>

        </div>

{/* FOOTER BOTTOM */}
<div className="store-footer-bottom">

  <p>© 2026 MY STORE. All rights reserved.</p>

  <p>
    Made for a better shopping experience.
  </p>

  <p className="footer-developer-credit">
    DESIGNED & DEVELOPED BY
    <strong> YASH VERMA</strong>
  </p>

</div>
      </footer>

    </div>
  );
}

export default Store;
