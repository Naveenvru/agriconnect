import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sprout,
  Tractor,
  Store,
  ShoppingBasket,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const ROLES = [
  {
    id: 'farmer',
    title: 'Farmer',
    desc: 'List & sell fresh harvests',
    icon: Tractor,
    activeClass: 'border-emerald-600 bg-emerald-50/80 text-emerald-900 ring-2 ring-emerald-600/20',
  },
  {
    id: 'vendor',
    title: 'Vendor',
    desc: 'Source wholesale & retail',
    icon: Store,
    activeClass: 'border-amber-600 bg-amber-50/80 text-amber-900 ring-2 ring-amber-600/20',
  },
  {
    id: 'customer',
    title: 'Customer',
    desc: 'Buy fresh local produce',
    icon: ShoppingBasket,
    activeClass: 'border-sky-600 bg-sky-50/80 text-sky-900 ring-2 ring-sky-600/20',
  },
];

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'farmer',
    locality: '',
    address: '',
    phone: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const passwordChecks = {
    length: formData.password.length >= 6,
    upper: /[A-Z]/.test(formData.password),
    lower: /[a-z]/.test(formData.password),
    number: /[0-9]/.test(formData.password),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await register(formData);

    if (result.success) {
      toast.success('Account created! Welcome to AgriConnect.');
      navigate(`/${formData.role}`);
    } else {
      setError(result.error);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-stone-50 py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white flex items-center justify-center shadow-sm">
              <Sprout className="w-5 h-5" />
            </div>
            <span className="font-display text-2xl font-bold text-stone-900">
              Agri<span className="text-emerald-700">Connect</span>
            </span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-stone-200/60 border border-stone-200/80 p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-stone-900">
              Create your account
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Select your role and fill in your locality details to get started.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl mb-5 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Role Picker */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2.5">
                I am joining as a
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ROLES.map((r) => {
                  const Icon = r.icon;
                  const selected = formData.role === r.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setFormData({ ...formData, role: r.id })}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${selected
                          ? r.activeClass
                          : 'border-stone-200 bg-stone-50/50 hover:bg-stone-100 text-stone-700'
                        }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <Icon className="w-5 h-5" />
                        {selected && <Check className="w-4 h-4" />}
                      </div>
                      <p className="font-bold text-sm">{r.title}</p>
                      <p className="text-xs opacity-75">{r.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                  placeholder="Ramesh Kumar"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                  placeholder="ramesh@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Locality / City
                </label>
                <input
                  type="text"
                  name="locality"
                  value={formData.locality}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                  placeholder="Bengaluru"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                  placeholder="9876543210"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className="w-full px-3.5 pr-11 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                  placeholder="Create a strong password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {/* Password requirements */}
              <div className="flex flex-wrap gap-2 mt-2.5">
                {[
                  { key: 'length', label: '6+ chars' },
                  { key: 'upper', label: '1 uppercase' },
                  { key: 'lower', label: '1 lowercase' },
                  { key: 'number', label: '1 number' },
                ].map((rule) => {
                  const ok = passwordChecks[rule.key];
                  return (
                    <span
                      key={rule.key}
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition ${ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-stone-100 border-stone-200 text-stone-500'
                        }`}
                    >
                      <Check className="w-3 h-3" />
                      {rule.label}
                    </span>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Complete Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                rows="2"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600 transition"
                placeholder="House/Farm No., Street, Area, Pincode"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-emerald-700 text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-800 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'Creating account...' : 'Create Account'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-center mt-6 text-sm text-stone-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-emerald-700 hover:text-emerald-800 font-semibold"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
