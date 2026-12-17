import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sprout,
  LayoutDashboard,
  ShoppingBag,
  LogOut,
  Menu,
  X,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const roleBadgeColors = {
  farmer: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  vendor: 'bg-amber-100 text-amber-800 border-amber-200',
  customer: 'bg-sky-100 text-sky-800 border-sky-200',
};

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-stone-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                <Sprout className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <span className="font-display text-xl font-bold tracking-tight text-stone-900">
                  Agri<span className="text-emerald-700">Connect</span>
                </span>
                <span className="hidden sm:block text-[10px] uppercase tracking-widest text-stone-400 font-semibold">
                  Farm to Table
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <div className="flex items-center gap-2.5 mr-3 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200/80">
                  <span className="text-xs font-semibold text-stone-700">
                    {user.name}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${roleBadgeColors[user.role] || 'bg-stone-200 text-stone-700'
                      }`}
                  >
                    {user.role}
                  </span>
                  {user.locality && (
                    <span className="flex items-center gap-1 text-xs text-stone-500 border-l border-stone-300 pl-2">
                      <MapPin className="w-3 h-3 text-emerald-600" />
                      {user.locality}
                    </span>
                  )}
                </div>

                <Link
                  to={`/${user.role}`}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${isActive(`/${user.role}`)
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>

                <Link
                  to="/orders"
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${isActive('/orders')
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  Orders
                </Link>

                <button
                  onClick={handleLogout}
                  className="ml-1 flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-3">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-stone-700 hover:text-emerald-700 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 shadow-xs transition"
                >
                  Get Started
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2">
            {user ? (
              <>
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 mb-3">
                  <div>
                    <p className="text-sm font-bold text-stone-800">{user.name}</p>
                    <p className="text-xs text-stone-500">{user.locality}</p>
                  </div>
                  <span
                    className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${roleBadgeColors[user.role] || ''
                      }`}
                  >
                    {user.role}
                  </span>
                </div>
                <Link
                  to={`/${user.role}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-stone-700 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-stone-700 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Orders
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 text-center rounded-lg text-sm font-semibold border border-stone-300 text-stone-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 text-center rounded-lg text-sm font-semibold bg-emerald-700 text-white"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="border-t border-stone-200 bg-white/70 py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <div className="flex items-center gap-1.5 font-medium text-stone-600">
            <Sprout className="w-3.5 h-3.5 text-emerald-600" />
            <span>AgriConnect Supply Chain Platform</span>
          </div>
          <p>Connecting local Farmers, Vendors &amp; Customers directly.</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
