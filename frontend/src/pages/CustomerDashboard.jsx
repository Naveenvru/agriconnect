import { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBasket,
  ShoppingCart,
  IndianRupee,
  Receipt,
  Search,
  MapPin,
  Scale,
  Tag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  BarChart3,
  AlertCircle,
  Tractor,
  Store,
} from 'lucide-react';
import { customerAPI, productAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import ProductImage from '../components/ProductImage';
import AnalyticsChart from '../components/AnalyticsChart';

const getProductSellerId = (product) => {
  if (product.sellerId) return String(product.sellerId);
  const raw = product.sellerType === 'farmer' ? product.farmerId : product.vendorId;
  if (raw && typeof raw === 'object') return String(raw._id);
  return raw ? String(raw) : '';
};

const CustomerDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();

  const cartStorageKey = `agriconnect_cart_${user?.id || 'guest'}`;

  const [products, setProducts] = useState([]);
  const [otherLocalityProducts, setOtherLocalityProducts] = useState([]);
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(cartStorageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [analytics, setAnalytics] = useState([]);
  const [activeTab, setActiveTab] = useState('shop');
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('all'); // all | farmer | vendor

  // Checkout Modal
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Single-seller conflict modal
  const [sellerConflictProduct, setSellerConflictProduct] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart, cartStorageKey]);

  const fetchData = async () => {
    try {
      const [prodRes, analyticsRes] = await Promise.all([
        productAPI.getAvailableProducts(),
        customerAPI.getExpenditureAnalytics().catch(() => ({ data: { data: [] } })),
      ]);

      setProducts(prodRes.data.products || []);
      setOtherLocalityProducts(prodRes.data.otherLocalityProducts || []);
      setAnalytics(analyticsRes.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load marketplace');
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    if (cart.length > 0 && getProductSellerId(cart[0].product) !== getProductSellerId(product)) {
      setSellerConflictProduct(product);
      return;
    }

    const existing = cart.find((item) => item.product._id === product._id);
    if (existing) {
      if (existing.quantity >= product.quantity) {
        toast.info(`Maximum available stock (${product.quantity} kg) is already in your cart.`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.product._id === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
      toast.success(`Added another kg of ${product.name}`);
    } else {
      setCart([...cart, { product, quantity: 1 }]);
      toast.success(`${product.name} added to cart`);
    }
  };

  const replaceCartWithSellerProduct = () => {
    if (!sellerConflictProduct) return;
    setCart([{ product: sellerConflictProduct, quantity: 1 }]);
    toast.success(`Started a fresh cart with ${sellerConflictProduct.name}`);
    setSellerConflictProduct(null);
  };

  const updateCartQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      setCart(cart.filter((item) => item.product._id !== productId));
      return;
    }
    setCart(
      cart.map((item) =>
        item.product._id === productId
          ? { ...item, quantity: Math.min(newQuantity, item.product.quantity) }
          : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.product._id !== productId));
  };

  const calculateTotal = () =>
    cart.reduce((total, item) => total + item.product.pricePerUnit * item.quantity, 0);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!deliveryAddress.trim()) {
      toast.error('Please enter a delivery address.');
      return;
    }

    setPlacingOrder(true);
    const items = cart.map((item) => ({
      productId: item.product._id,
      sellerType: item.product.sellerType || 'vendor',
      quantity: item.quantity,
    }));

    try {
      await customerAPI.purchaseFromVendor({
        address: deliveryAddress.trim(),
        items,
      });
      toast.success('Order placed successfully!');
      setCart([]);
      setDeliveryAddress('');
      setIsCheckoutOpen(false);
      setActiveTab('analytics');
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Order failed');
    } finally {
      setPlacingOrder(false);
    }
  };

  const allProducts = useMemo(
    () => [...products, ...otherLocalityProducts],
    [products, otherLocalityProducts]
  );

  const categories = useMemo(() => {
    const set = new Set(allProducts.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [allProducts]);

  const filterList = (list) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((p) => {
      const sellerType = p.sellerType || 'vendor';
      const matchesSource = sourceFilter === 'all' || sellerType === sourceFilter;
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q) ||
        (p.sellerName || '').toLowerCase().includes(q);
      return matchesSource && matchesCat && matchesSearch;
    });
  };

  const filteredLocal = useMemo(
    () => filterList(products),
    [products, searchQuery, categoryFilter, sourceFilter]
  );
  const filteredOther = useMemo(
    () => filterList(otherLocalityProducts),
    [otherLocalityProducts, searchQuery, categoryFilter, sourceFilter]
  );

  const stats = useMemo(() => {
    const totalSpent = analytics.reduce((s, a) => s + Number(a.totalSpent || 0), 0);
    const totalOrders = analytics.reduce((s, a) => s + Number(a.orderCount || 0), 0);
    const totalCartKg = cart.reduce((s, item) => s + item.quantity, 0);
    const directFarmCount = allProducts.filter((p) => p.sellerType === 'farmer').length;
    return { totalSpent, totalOrders, totalCartKg, directFarmCount };
  }, [analytics, cart, allProducts]);

  const renderProductCard = (product, isLocal) => {
    const inCartItem = cart.find((c) => c.product._id === product._id);
    const isFarmer = product.sellerType === 'farmer';

    return (
      <div
        key={`${product.sellerType || 'vendor'}-${product._id}`}
        className="border border-stone-200 rounded-2xl overflow-hidden bg-white hover:shadow-lg hover:border-emerald-300 transition flex flex-col"
      >
        <div className="relative">
          <ProductImage
            imageUrl={product.imageUrl}
            alt={product.name}
            category={product.category}
            className="w-full h-48"
          />
          <span
            className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-xs ${
              isFarmer
                ? 'bg-emerald-900/85 text-emerald-50 border-emerald-700'
                : 'bg-amber-100/95 text-amber-900 border-amber-300'
            }`}
          >
            {isFarmer ? <Tractor className="w-3 h-3" /> : <Store className="w-3 h-3" />}
            {isFarmer ? 'Direct from Farm' : 'Vendor Store'}
          </span>

          <span
            className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border backdrop-blur-xs ${isLocal
              ? 'bg-emerald-100/95 text-emerald-800 border-emerald-200'
              : 'bg-sky-100/95 text-sky-800 border-sky-200'
              }`}
          >
            {isLocal ? 'Nearby' : product.locality}
          </span>
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-lg font-bold text-stone-900">{product.name}</h3>
              {product.sellerName && (
                <p className="text-xs text-stone-500 mt-0.5">
                  Sold by <span className="font-semibold text-stone-700">{product.sellerName}</span>
                </p>
              )}
            </div>
            <span className="text-base font-extrabold text-emerald-700 whitespace-nowrap">
              ₹{product.pricePerUnit}
              <span className="text-xs font-medium text-stone-500">/kg</span>
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-stone-600 mb-5 flex-1">
            <div className="flex justify-between py-1 border-b border-stone-100">
              <span className="flex items-center gap-1.5 text-stone-500">
                <Scale className="w-3.5 h-3.5" /> Available
              </span>
              <span className="font-semibold text-stone-800">{product.quantity} kg</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-100">
              <span className="flex items-center gap-1.5 text-stone-500">
                <Tag className="w-3.5 h-3.5" /> Category
              </span>
              <span className="font-semibold text-stone-800">
                {product.category || 'Fresh'}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="flex items-center gap-1.5 text-stone-500">
                <MapPin className="w-3.5 h-3.5" /> Locality
              </span>
              <span className="font-semibold text-stone-800">{product.locality}</span>
            </div>
          </div>

          {inCartItem ? (
            <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-1.5">
              <button
                onClick={() => updateCartQuantity(product._id, inCartItem.quantity - 1)}
                className="p-2 rounded-lg bg-white text-stone-700 hover:bg-stone-100 shadow-xs cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-emerald-900">
                {inCartItem.quantity} kg in cart
              </span>
              <button
                onClick={() => updateCartQuantity(product._id, inCartItem.quantity + 1)}
                disabled={inCartItem.quantity >= product.quantity}
                className="p-2 rounded-lg bg-white text-stone-700 hover:bg-stone-100 shadow-xs disabled:opacity-40 cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => addToCart(product)}
              className={`w-full py-2.5 rounded-xl text-sm font-semibold text-white transition cursor-pointer ${
                isFarmer
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-sky-700 hover:bg-sky-800'
              }`}
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col justify-center items-center h-72 gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-700 border-t-transparent" />
          <p className="text-sm text-stone-500 font-medium">Loading fresh marketplace...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-stone-900">
              Fresh Marketplace
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Shop directly from local farmers and neighborhood vendors in one place.
            </p>
          </div>
          {cart.length > 0 && activeTab !== 'cart' && (
            <button
              onClick={() => setActiveTab('cart')}
              className="inline-flex items-center gap-2.5 bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 shadow-sm transition cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              View Cart ({stats.totalCartKg} kg • ₹{calculateTotal().toLocaleString()})
            </button>
          )}
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Available Produce
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <ShoppingBasket className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">{allProducts.length}</p>
            <p className="text-xs text-stone-500 mt-1">
              {stats.directFarmCount} direct from farms
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Active Cart
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">{cart.length} items</p>
            <p className="text-xs text-stone-500 mt-1">
              Subtotal ₹{calculateTotal().toLocaleString()}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Orders Placed
              </span>
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">{stats.totalOrders}</p>
            <p className="text-xs text-stone-500 mt-1">Completed checkouts</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Total Spent
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700">
              ₹{stats.totalSpent.toLocaleString()}
            </p>
            <p className="text-xs text-stone-500 mt-1">Lifetime marketplace spend</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-1">
          <div className="flex gap-2">
            {[
              { id: 'shop', label: 'Shop Produce', count: allProducts.length },
              { id: 'cart', label: 'Cart', count: cart.length },
              { id: 'analytics', label: 'My Purchases' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-t-xl text-sm font-semibold transition flex items-center gap-2 border-b-2 cursor-pointer ${activeTab === tab.id
                  ? 'border-emerald-700 text-emerald-800 bg-emerald-50/60'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${tab.id === 'cart' && tab.count > 0
                      ? 'bg-amber-500 text-white'
                      : activeTab === tab.id
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-200 text-stone-700'
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {activeTab === 'shop' && (
            <div className="relative w-full sm:w-64 pb-2 sm:pb-0">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search crop, seller, area..."
                className="w-full pl-9 pr-3.5 py-2 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              />
            </div>
          )}
        </div>

        {/* Source & Category Filters */}
        {activeTab === 'shop' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All Sellers' },
                { id: 'farmer', label: 'Direct from Farm' },
                { id: 'vendor', label: 'Local Vendors' },
              ].map((src) => (
                <button
                  key={src.id}
                  onClick={() => setSourceFilter(src.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    sourceFilter === src.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            {categories.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Shop Tab */}
        {activeTab === 'shop' && (
          <div className="space-y-8">
            <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">
                    Products in Your Locality
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Fresh produce from nearby farmers and local vendor stores
                  </p>
                </div>
              </div>

              {filteredLocal.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-stone-200 rounded-2xl">
                  <p className="text-sm font-semibold text-stone-600">
                    No matching products found in your immediate locality.
                  </p>
                  <p className="text-xs text-stone-400 mt-1">
                    {filteredOther.length > 0
                      ? 'Check products from other regions below.'
                      : 'Farmers and vendors will list fresh stock soon.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredLocal.map((p) => renderProductCard(p, true))}
                </div>
              )}
            </div>

            {filteredOther.length > 0 && (
              <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
                <div className="mb-5">
                  <h2 className="text-xl font-bold text-stone-900">
                    Products from Other Areas
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Available directly from regional farms and vendors
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredOther.map((p) => renderProductCard(p, false))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Cart Tab */}
        {activeTab === 'cart' && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            <h2 className="text-xl font-bold text-stone-900 mb-6">Shopping Cart</h2>
            {cart.length === 0 ? (
              <div className="text-center py-14 border-2 border-dashed border-stone-200 rounded-2xl">
                <ShoppingCart className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <p className="text-stone-700 font-semibold">Your cart is empty</p>
                <p className="text-xs text-stone-500 mt-1 mb-4">
                  Explore farms and local vendors to add fresh produce to your basket.
                </p>
                <button
                  onClick={() => setActiveTab('shop')}
                  className="bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition cursor-pointer"
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product._id}
                      className="flex flex-col sm:flex-row sm:items-center gap-4 border border-stone-200 rounded-2xl p-4"
                    >
                      <ProductImage
                        imageUrl={item.product.imageUrl}
                        alt={item.product.name}
                        category={item.product.category}
                        className="w-20 h-20 rounded-xl shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-stone-900 truncate">
                            {item.product.name}
                          </h3>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                            {item.product.sellerType === 'farmer' ? 'Farm' : 'Vendor'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          ₹{item.product.pricePerUnit}/kg • Max {item.product.quantity} kg
                        </p>
                        <p className="text-sm font-bold text-emerald-700 mt-1">
                          ₹{(item.product.pricePerUnit * item.quantity).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="flex items-center gap-1.5 bg-stone-100 rounded-xl p-1">
                          <button
                            onClick={() =>
                              updateCartQuantity(item.product._id, item.quantity - 1)
                            }
                            className="p-1.5 rounded-lg bg-white hover:bg-stone-50 shadow-xs cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-10 text-center text-sm font-bold">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateCartQuantity(item.product._id, item.quantity + 1)
                            }
                            disabled={item.quantity >= item.product.quantity}
                            className="p-1.5 rounded-lg bg-white hover:bg-stone-50 shadow-xs disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product._id)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Summary Sidebar */}
                <div className="lg:col-span-4">
                  <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 space-y-4 sticky top-24">
                    <h3 className="font-bold text-stone-900">Order Summary</h3>
                    <div className="space-y-2 text-sm border-b border-stone-200 pb-4">
                      <div className="flex justify-between text-stone-600">
                        <span>Items ({cart.length})</span>
                        <span>{stats.totalCartKg} kg</span>
                      </div>
                      <div className="flex justify-between text-stone-600">
                        <span>Delivery</span>
                        <span className="text-emerald-700 font-semibold">Free</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-stone-900">Total Amount</span>
                      <span className="text-2xl font-extrabold text-emerald-700">
                        ₹{calculateTotal().toLocaleString()}
                      </span>
                    </div>
                    <button
                      onClick={() => setIsCheckoutOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-emerald-700 text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-800 transition shadow-sm cursor-pointer"
                    >
                      Proceed to Checkout
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">Purchase Analytics</h2>
                <p className="text-xs text-stone-500">Your daily order count &amp; expenditure</p>
              </div>
            </div>

            {analytics.length === 0 ? (
              <p className="text-stone-500 text-sm text-center py-10">
                No purchase history yet. Place an order to view analytics!
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7">
                  <AnalyticsChart
                    data={analytics}
                    primaryKey="totalSpent"
                    primaryLabel="Total Spent"
                    secondaryKey="orderCount"
                    secondaryLabel="Orders"
                    color="#0369a1"
                  />
                </div>
                <div className="lg:col-span-5 overflow-x-auto border border-stone-200 rounded-xl">
                  <table className="min-w-full text-sm">
                    <thead className="bg-stone-50 border-b border-stone-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold text-stone-500 uppercase">
                          Date
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold text-stone-500 uppercase">
                          Orders
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold text-stone-500 uppercase">
                          Spent
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {analytics.map((item, i) => (
                        <tr key={i}>
                          <td className="px-4 py-2.5 font-medium text-stone-700">
                            {item._id.day}/{item._id.month}/{item._id.year}
                          </td>
                          <td className="px-4 py-2.5 text-right text-stone-600">
                            {item.orderCount}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-sky-700">
                            ₹{Number(item.totalSpent).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Checkout Modal */}
      <Modal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        title="Confirm Delivery Details"
        subtitle="Enter where you'd like this fresh order delivered."
      >
        <form onSubmit={handlePlaceOrder} className="space-y-5">
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Items in Order ({cart.length})
            </p>
            {cart.map((item) => (
              <div
                key={item.product._id}
                className="flex justify-between text-sm text-stone-700"
              >
                <span>
                  {item.product.name} × {item.quantity} kg
                </span>
                <span className="font-semibold">
                  ₹{(item.product.pricePerUnit * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-stone-200 font-bold text-stone-900">
              <span>Total Payable</span>
              <span className="text-emerald-700">₹{calculateTotal().toLocaleString()}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
              Delivery Address *
            </label>
            <textarea
              rows="3"
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Flat/House No., Street, Landmark, Pincode"
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={placingOrder}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition disabled:opacity-50 cursor-pointer"
            >
              {placingOrder ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Single-seller guard modal */}
      <Modal
        isOpen={!!sellerConflictProduct}
        onClose={() => setSellerConflictProduct(null)}
        title="Start a New Cart?"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <p className="text-sm">
              Your cart currently contains items from another farmer or vendor. Orders
              can only be placed with one seller at a time. Would you like to replace
              your cart with{' '}
              <span className="font-bold">{sellerConflictProduct?.name}</span>?
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setSellerConflictProduct(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition cursor-pointer"
            >
              Keep Current Cart
            </button>
            <button
              onClick={replaceCartWithSellerProduct}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer"
            >
              Replace Cart
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default CustomerDashboard;
