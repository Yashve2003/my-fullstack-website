
function Header() {
  return (
    <header className="admin-header">
      <div>
        <h2>Admin Dashboard</h2>
        <p>Welcome back! Manage your store here.</p>
      </div>

      <div className="admin-profile">
        <div className="profile-circle">A</div>
        <span>Administrator</span>
      </div>
    </header>
  );
}

export default Header;
