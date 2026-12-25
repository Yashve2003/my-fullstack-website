
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MyOrders from "./pages/MyOrders";
import Store from "./Store";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Checkout from "./pages/Checkout";
import CustomerOrderDetails from "./pages/CustomerOrderDetails";
import { CartProvider } from "./context/CartContext";
import OrderConfirmation from "./pages/OrderConfirmation";
import ProductDetails from "./pages/ProductDetails";

import ProtectedRoute from "./ProtectedRoute";

import AdminLayout from "./admin/components/AdminLayout";
import Dashboard from "./admin/pages/Dashboard";
import Products from "./admin/pages/Products";
import AddProduct from "./admin/pages/AddProduct";
import EditProduct from "./admin/pages/EditProduct";
import Inventory from "./admin/pages/Inventory";
import AdminOrders from "./admin/pages/AdminOrders";
import SalesAnalytics from "./admin/pages/SalesAnalytics";
import Customers from "./admin/pages/Customers";
import CustomerDetails from "./admin/pages/CustomerDetails";
import OrderDetails from "./admin/pages/OrderDetails";
import Coupons from "./admin/pages/Coupons";
import Reviews from "./admin/pages/Reviews";
import Account from "./pages/Account";


function App() {
    return (
        <CartProvider>
            <BrowserRouter>
                <Routes>

                    {/* Customer Store */}
                    <Route path="/" element={<Store />} />
                    <Route path="/" element={<Store />} />
                    <Route path="/product/:id" element={<ProductDetails />} />

                    {/* Login and Register */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Protected Customer Pages */}
                    <Route element={<ProtectedRoute />}>
                        <Route path="/account" element={<Account />} />
                        <Route path="/checkout" element={<Checkout />} />
                        <Route
                            path="/order-confirmation"
                            element={<OrderConfirmation />}
                        />
                        <Route path="/my-orders" element={<MyOrders />} />
                        <Route
                            path="/my-orders/:id"
                            element={<CustomerOrderDetails />}
                        />
                    </Route>

                    {/* Protected Admin Dashboard */}
                    <Route element={<ProtectedRoute requiredRole="admin" />}>
                        <Route path="/admin" element={<AdminLayout />}>

                            <Route index element={<Dashboard />} />

                            {/* Products */}
                            <Route path="products" element={<Products />} />
                            <Route path="add-product" element={<AddProduct />} />
                            <Route path="edit-product/:id" element={<EditProduct />} />

                            {/* Inventory */}
                            <Route path="inventory" element={<Inventory />} />

                            {/* Orders */}
                            <Route path="orders" element={<AdminOrders />} />
                            <Route path="orders/:id" element={<OrderDetails />} />

                            {/* Analytics */}
                            <Route path="analytics" element={<SalesAnalytics />} />

                            {/* Coupon Management */}
                            <Route path="coupons" element={<Coupons />} />

                            {/* Reviews Management */}
                            <Route path="reviews" element={<Reviews />} />

                            {/* Customers */}
                            <Route path="customers" element={<Customers />} />
                            <Route
                                path="customers/:id"
                                element={<CustomerDetails />}
                            />

                        </Route>
                    </Route>

                </Routes>
            </BrowserRouter>
        </CartProvider>
    );
}

export default App;


