import { Link } from 'react-router-dom';
import {
  Sprout,
  Tractor,
  Store,
  ShoppingBasket,
  ArrowRight,
  TrendingUp,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white flex items-center justify-center shadow-sm">
              <Sprout className="w-5 h-5" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">
              Agri<span className="text-emerald-700">Connect</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-stone-700 hover:text-emerald-700 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 shadow-xs transition"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            ) : (
              <Link
                to={`/${user.role}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 shadow-xs transition"
              >
                Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-stone-900 text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #34d399 0%, transparent 45%), radial-gradient(circle at 80% 70%, #f59e0b 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-800/70 border border-emerald-600/40 text-emerald-200 text-xs font-semibold tracking-wide uppercase">
                <Sprout className="w-3.5 h-3.5 text-emerald-300" />
                Direct Farm-to-Buyer &amp; Vendor Supply Chain
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]">
                Buy fresh{' '}
                <span className="text-amber-300">direct from local farms</span>{' '}
                or neighborhood vendors.
              </h1>

              <p className="text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
                AgriConnect lets farmers sell harvests directly to buyers and
                wholesale vendors in one unified marketplace — with instant stock
                updates, locality discovery, and live transaction tracking.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {!isAuthenticated ? (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-amber-400 text-stone-950 font-bold hover:bg-amber-300 transition shadow-lg shadow-amber-950/30"
                    >
                      Create Free Account
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-white/10 text-white border border-white/20 font-semibold hover:bg-white/15 transition backdrop-blur-xs"
                    >
                      Sign In
                    </Link>
                  </>
                ) : (
                  <Link
                    to={`/${user.role}`}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-amber-400 text-stone-950 font-bold hover:bg-amber-300 transition shadow-lg"
                  >
                    Go to My Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-medium text-emerald-200/90">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Direct Farmer-to-Buyer Orders
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Vendor Wholesale Sourcing
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Unified Farmer Transactions &amp; Analytics
                </span>
              </div>
            </div>

            {/* Dual Marketplace Flow Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                    How AgriConnect Connects
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-semibold">
                    Direct + Retail
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/10 border border-white/10">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/25 text-emerald-200 flex items-center justify-center shrink-0">
                      <Tractor className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-white">1. Farmer Lists Crop</p>
                      <p className="text-xs text-emerald-100/75">
                        Instantly visible to both Customers &amp; regional Vendors
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/25">
                    <div className="w-11 h-11 rounded-xl bg-emerald-400/25 text-emerald-200 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-white">
                        2a. Direct Farmer → Customer
                      </p>
                      <p className="text-xs text-emerald-100/80">
                        Buyers purchase farm-fresh produce directly with instant Farmer payout tracking
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/10 border border-white/10">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/25 text-amber-200 flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-white">
                        2b. Farmer → Vendor → Customer
                      </p>
                      <p className="text-xs text-emerald-100/75">
                        Vendors source wholesale lots from farmers &amp; stock local stores
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-white/10 border border-white/10">
                    <div className="w-11 h-11 rounded-xl bg-sky-500/25 text-sky-200 flex items-center justify-center shrink-0">
                      <ShoppingBasket className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm text-white">3. Track Every Order</p>
                      <p className="text-xs text-emerald-100/75">
                        Live stock updates, sales receipts &amp; analytics across all roles
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 mb-3">
            Built for every link in the chain
          </h2>
          <p className="text-stone-600">
            Dedicated dashboards and tools tailored for direct farm-to-buyer orders
            and local vendor storefronts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-7 border border-stone-200 shadow-xs hover:shadow-md hover:border-emerald-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
              <Tractor className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">For Farmers</h3>
            <p className="text-sm text-stone-600 leading-relaxed mb-5">
              Sell directly to customers and wholesale vendors from one listing,
              with unified order tracking and daily revenue charts.
            </p>
            <ul className="space-y-2 text-xs font-medium text-stone-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Product listing &amp; image uploads
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Receives both Vendor &amp; direct Buyer orders
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Live sales analytics &amp; transaction log
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-7 border border-stone-200 shadow-xs hover:shadow-md hover:border-amber-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-5">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">For Vendors</h3>
            <p className="text-sm text-stone-600 leading-relaxed mb-5">
              Source directly from verified local farms, track your storefront
              inventory, and compare wholesale spend against customer sales.
            </p>
            <ul className="space-y-2 text-xs font-medium text-stone-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                Direct wholesale farmer procurement
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                Unified storefront inventory view
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                Dual sales &amp; expenditure analytics
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-7 border border-stone-200 shadow-xs hover:shadow-md hover:border-sky-300 transition">
            <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center mb-5">
              <ShoppingBasket className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">For Customers</h3>
            <p className="text-sm text-stone-600 leading-relaxed mb-5">
              Shop fresh produce directly from nearby farms or trusted local
              vendors, filter by source, and track every order receipt.
            </p>
            <ul className="space-y-2 text-xs font-medium text-stone-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                Direct-from-Farm &amp; Vendor filter pills
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                Interactive cart &amp; fast checkout
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-600" />
                Detailed order history &amp; spend insights
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Highlights Bar */}
      <section className="border-t border-stone-200 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-stone-900 text-sm">Locality Matching</h4>
              <p className="text-xs text-stone-500 mt-1">
                Prioritizes nearby farms and vendors for fresher produce and shorter transit.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-stone-900 text-sm">Actionable Analytics</h4>
              <p className="text-xs text-stone-500 mt-1">
                Visual date-wise charts for revenue, volume sold, and spend.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-stone-900 text-sm">Role-Based Access</h4>
              <p className="text-xs text-stone-500 mt-1">
                JWT-secured accounts tailored for farmers, vendors, and shoppers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
