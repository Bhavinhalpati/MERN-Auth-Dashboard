
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  Settings,
  Bell,
  Search,
  LogOut,
  ChevronRight,
  ShieldCheck,
  CalendarDays,
  Mail,
  Clock,
  Activity,
  CheckSquare,
  Menu,
  X
} from "lucide-react";
import api from "../services/api";

interface DashboardUser {
  name: string;
  email: string;
  role: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api.get("/auth/me")
      .then((response) => setUser(response.data.user))
      .catch(() => navigate("/login"));
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      navigate("/login");
    } catch {
      alert("Logout failed. Please try again.");
    }
  };

  if (!user) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  const firstName = user.name.split(" ")[0];

  return (
    <div className="user-dashboard">
      <aside className={`dashboard-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><ShieldCheck size={22} /></div>
          <span>UserPanel</span>
          <button className="sidebar-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link className="nav-item active" to="/dashboard"><LayoutDashboard size={19} /><span>Overview</span></Link>
          <Link className="nav-item" to="/tasks"><CheckSquare size={19} /><span>Todo List</span></Link>
          <Link className="nav-item" to="/profile"><User size={19} /><span>My Profile</span></Link>
          <button className="nav-item"><Activity size={19} /><span>Activity</span></button>
          <button className="nav-item"><Settings size={19} /><span>Settings</span></button>
        </nav>

        <div className="sidebar-user">
          <div className="avatar" onClick={() => navigate("/profile")}>{user.name.charAt(0).toUpperCase()}</div>
          <div className="sidebar-user-copy">
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button onClick={handleLogout} aria-label="Logout"><LogOut size={18} /></button>
        </div>
      </aside>

      {mobileMenuOpen && <button className="sidebar-overlay" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" />}

      <main className="dashboard-content">
        <header className="dashboard-header">
          <button className="menu-button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
            <Menu size={21} />
          </button>

          <div className="dashboard-search">
            <Search size={17} />
            <input placeholder="Search dashboard" aria-label="Search dashboard" />
          </div>

          <div className="header-actions">
            <button className="icon-button" aria-label="Notifications">
              <Bell size={20} />
              <span className="notification-dot" />
            </button>
            <div className="header-avatar">{user.name.charAt(0).toUpperCase()}</div>
          </div>
        </header>

        <div className="dashboard-body">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">MY DASHBOARD</p>
              <h1>Welcome back, {firstName}</h1>
              <p>Here is an overview of your account.</p>
            </div>
            <button className="primary-button" onClick={() => navigate("/profile")}>
              View profile <ChevronRight size={17} />
            </button>
          </section>

          <section className="stat-grid" aria-label="Account summary">
            <article className="stat-card">
              <div className="stat-icon indigo"><User size={21} /></div>
              <div>
                <span>Account type</span>
                <strong>{user.role === "admin" ? "Administrator" : "Standard User"}</strong>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-icon green"><ShieldCheck size={21} /></div>
              <div>
                <span>Account status</span>
                <strong>Active</strong>
              </div>
            </article>
            <article className="stat-card">
              <div className="stat-icon amber"><Clock size={21} /></div>
              <div>
                <span>Last login</span>
                <strong>Just now</strong>
              </div>
            </article>
          </section>

          <section className="dashboard-grid">
            <article className="profile-card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">ACCOUNT</p>
                  <h2>Profile information</h2>
                </div>
                <button onClick={() => navigate("/profile")}>Edit profile</button>
              </div>

              <div className="profile-details">
                <div className="profile-avatar">{user.name.charAt(0).toUpperCase()}</div>
                <div className="details-list">
                  <div className="detail-row">
                    <div className="detail-icon"><User size={18} /></div>
                    <div><span>Full name</span><strong>{user.name}</strong></div>
                  </div>
                  <div className="detail-row">
                    <div className="detail-icon"><Mail size={18} /></div>
                    <div><span>Email address</span><strong>{user.email}</strong></div>
                  </div>
                  <div className="detail-row">
                    <div className="detail-icon"><ShieldCheck size={18} /></div>
                    <div><span>Role</span><strong className="role-badge">{user.role}</strong></div>
                  </div>
                </div>
              </div>
            </article>

            <article className="activity-card">
              <div className="card-heading">
                <div>
                  <p className="eyebrow">RECENT</p>
                  <h2>Account activity</h2>
                </div>
              </div>
              <div className="timeline">
                <div className="timeline-item">
                  <div className="timeline-icon"><CalendarDays size={17} /></div>
                  <div><strong>Successful login</strong><span>Today, just now</span></div>
                </div>
                <div className="timeline-item">
                  <div className="timeline-icon"><ShieldCheck size={17} /></div>
                  <div><strong>Account verified</strong><span>Security status active</span></div>
                </div>
                <div className="timeline-item">
                  <div className="timeline-icon"><User size={17} /></div>
                  <div><strong>Profile loaded</strong><span>Account information synchronized</span></div>
                </div>
              </div>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
}
