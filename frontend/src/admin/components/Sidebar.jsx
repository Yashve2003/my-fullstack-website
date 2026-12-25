
import { NavLink, Link } from "react-router-dom";

function Sidebar() {
    return (
        <aside className="sidebar">
            <h2 className="admin-logo">
                MY<span>STORE</span>
            </h2>

            <p className="menu-heading">MAIN MENU</p>

            <nav className="sidebar-nav">

                <NavLink to="/admin" end>
                    <span>▦</span> Dashboard
                </NavLink>

                <NavLink to="/admin/products">
                    <span>▤</span> Products
                </NavLink>

                <NavLink to="/admin/inventory">
                    <span>▣</span> Inventory
                </NavLink>

                <NavLink to="/admin/orders">
                    <span>🛍</span> Orders
                </NavLink>

                <NavLink to="/admin/customers">
                    <span>👥</span> Customers
                </NavLink>

                <NavLink to="/admin/analytics">
                    <span>📈</span> Sales Analytics
                </NavLink>
                <NavLink to="/admin/reviews">
                    <span>⭐</span> Reviews
                </NavLink>
                <NavLink to="/admin/coupons">
                    <span>🎟️</span> Coupons
                </NavLink>

                <NavLink to="/admin/add-product">
                    <span>＋</span> Add Product
                </NavLink>
                <div className="sidebar-bottom">
                    <Link to="/">
                        <span>←</span> Back to Store
                    </Link>
                </div>
            </nav>


        </aside>
    );
}

export default Sidebar;
