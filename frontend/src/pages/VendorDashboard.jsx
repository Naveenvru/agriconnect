import { useState, useEffect, useMemo } from 'react';
import {
  Store,
  Package,
  IndianRupee,
  ShoppingCart,
  Search,
  MapPin,
  Scale,
  Tag,
  CheckCircle2,
  BarChart3,
  Plus,
  Minus,
} from 'lucide-react';
import { vendorAPI, productAPI } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import ProductImage from '../components/ProductImage';
import AnalyticsChart from '../components/AnalyticsChart';

const STATUS_BADGES = {
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  partial: 'bg-amber-100 text-amber-800 border-amber-200',
  sold: 'bg-rose-100 text-rose-800 border-rose-200',
};

const VendorDashboard = () => {
  const [myProducts, setMyProducts] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);
  const [salesAnalytics, setSalesAnalytics] = useState([]);
  const [expenditureAnalytics, setExpenditureAnalytics] = useState([]);
  const [activeTab, setActiveTab] = useState('browse');
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Purchase modal
  const [purchaseTarget, setPurchaseTarget] = useState(null);
  const [purchaseQty, setPurchaseQty] = useState(1);
  const [purchasing, setPurchasing] = useState(false);

  const toast = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [myProdRes, availProdRes, salesRes, expRes] = await Promise.all([
        vendorAPI.getMyProducts(),
        productAPI.getAvailableProducts(),
        vendorAPI.getSalesAnalytics().catch(() => ({ data: { data: [] } })),
        vendorAPI.getExpenditureAnalytics().catch(() => ({ data: { data: [] } })),
      ]);

      setMyProducts(myProdRes.data.vendorProduct || []);
      setAvailableProducts(availProdRes.data.products || []);
      setSalesAnalytics(salesRes.data.data || []);
      setExpenditureAnalytics(expRes.data.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error loading vendor data');
    } finally {
      setLoading(false);
    }
  };

  const ownedFarmerProductIds = useMemo(
    () => new Set(myProducts.map((p) => p.linkedFarmersProductId)),
    [myProducts]
  );

  const categories = useMemo(() => {
    const source = activeTab === 'inventory' ? myProducts : availableProducts;
    const set = new Set(source.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [activeTab, availableProducts, myProducts]);

  const filteredBrowse = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableProducts.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [availableProducts, searchQuery, categoryFilter]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myProducts.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [myProducts, searchQuery, categoryFilter]);

  const stats = useMemo(() => {
    const totalSales = salesAnalytics.reduce((s, a) => s + Number(a.totalRevenue || 0), 0);
    const totalSpent = expenditureAnalytics.reduce((s, a) => s + Number(a.totalSpent || 0), 0);
    const totalInvStock = myProducts.reduce((s, p) => s + Number(p.quantity || 0), 0);
    return { totalSales, totalSpent, totalInvStock };
  }, [salesAnalytics, expenditureAnalytics, myProducts]);

  const openPurchaseModal = (product) => {
    setPurchaseTarget(product);
    setPurchaseQty(Math.min(10, product.quantity));
  };

  const handleConfirmPurchase = async (e) => {
    e.preventDefault();
    if (!purchaseTarget || purchaseQty <= 0) return;

    setPurchasing(true);
    try {
      await vendorAPI.purchaseFromFarmer(purchaseTarget._id, Number(purchaseQty));
      toast.success(
        `Purchased ${purchaseQty} kg of ${purchaseTarget.name} for your storefront!`
      );
      setPurchaseTarget(null);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Purchase failed');
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col justify-center items-center h-72 gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-700 border-t-transparent" />
          <p className="text-sm text-stone-500 font-medium">Loading vendor storefront...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">
            Vendor Dashboard
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Source fresh produce directly from farmers, manage inventory, and track margins.
          </p>
        </div>

        {/* KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Farm Listings
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">
              {availableProducts.length}
            </p>
            <p className="text-xs text-stone-500 mt-1">Available to source</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                My Inventory
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">{myProducts.length}</p>
            <p className="text-xs text-stone-500 mt-1">
              {stats.totalInvStock.toLocaleString()} kg in stock
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Total Purchased
              </span>
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">
              ₹{stats.totalSpent.toLocaleString()}
            </p>
            <p className="text-xs text-stone-500 mt-1">Wholesale procurement</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Customer Sales
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700">
              ₹{stats.totalSales.toLocaleString()}
            </p>
            <p className="text-xs text-stone-500 mt-1">Retail revenue earned</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-1">
          <div className="flex gap-2">
            {[
              { id: 'browse', label: 'Browse Farm Listings', count: availableProducts.length },
              { id: 'inventory', label: 'My Inventory', count: myProducts.length },
              { id: 'analytics', label: 'Analytics' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setCategoryFilter('All');
                }}
                className={`px-4 py-2.5 rounded-t-xl text-sm font-semibold transition flex items-center gap-2 border-b-2 cursor-pointer ${activeTab === tab.id
                    ? 'border-emerald-700 text-emerald-800 bg-emerald-50/60'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${activeTab === tab.id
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

          {activeTab !== 'analytics' && (
            <div className="relative w-full sm:w-64 pb-2 sm:pb-0">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search produce or locality..."
                className="w-full pl-9 pr-3.5 py-2 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600"
              />
            </div>
          )}
        </div>

        {/* Category Pills */}
        {activeTab !== 'analytics' && categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${categoryFilter === cat
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Browse Tab */}
        {activeTab === 'browse' && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            {filteredBrowse.length === 0 ? (
              <div className="text-center py-14">
                <Store className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <p className="text-stone-700 font-semibold">No farmer listings found</p>
                <p className="text-xs text-stone-500 mt-1">
                  Check back soon or clear your active search filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredBrowse.map((product) => {
                  const alreadyOwned = ownedFarmerProductIds.has(product._id);
                  return (
                    <div
                      key={product._id}
                      className="border border-stone-200 rounded-2xl overflow-hidden bg-white hover:shadow-lg hover:border-emerald-300 transition flex flex-col"
                    >
                      <div className="relative">
                        <ProductImage
                          imageUrl={product.imageUrl}
                          alt={product.name}
                          category={product.category}
                          className="w-full h-48"
                        />
                        {alreadyOwned && (
                          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-900/85 text-white backdrop-blur-xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            In Inventory
                          </span>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <h3 className="text-lg font-bold text-stone-900">{product.name}</h3>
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
                            <span className="font-semibold text-stone-800">
                              {product.quantity} kg
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-stone-100">
                            <span className="flex items-center gap-1.5 text-stone-500">
                              <Tag className="w-3.5 h-3.5" /> Category
                            </span>
                            <span className="font-semibold text-stone-800">
                              {product.category || 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1 border-b border-stone-100">
                            <span className="flex items-center gap-1.5 text-stone-500">
                              <MapPin className="w-3.5 h-3.5" /> Locality
                            </span>
                            <span className="font-semibold text-stone-800">
                              {product.locality}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-400 pt-1 truncate">
                            Pickup: {product.address}
                          </p>
                        </div>

                        <button
                          onClick={() => openPurchaseModal(product)}
                          disabled={alreadyOwned}
                          className={`w-full py-2.5 rounded-xl text-sm font-semibold transition ${alreadyOwned
                              ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                              : 'bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer'
                            }`}
                        >
                          {alreadyOwned ? 'Already Sourced' : 'Purchase Wholesale Lot'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Inventory Tab */}
        {activeTab === 'inventory' && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            {filteredInventory.length === 0 ? (
              <div className="text-center py-14">
                <Package className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <p className="text-stone-700 font-semibold">Your inventory is empty</p>
                <p className="text-xs text-stone-500 mt-1 mb-4">
                  Purchase produce from farmers in the Browse tab to stock your store.
                </p>
                <button
                  onClick={() => setActiveTab('browse')}
                  className="bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition cursor-pointer"
                >
                  Browse Farm Listings
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredInventory.map((product) => (
                  <div
                    key={product._id}
                    className="border border-stone-200 rounded-2xl overflow-hidden bg-white"
                  >
                    <div className="relative">
                      <ProductImage
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        category={product.category}
                        className="w-full h-48"
                      />
                      <span
                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${STATUS_BADGES[product.status] || 'bg-stone-100 text-stone-700'
                          }`}
                      >
                        {product.status}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <h3 className="text-lg font-bold text-stone-900">{product.name}</h3>
                        <span className="text-base font-extrabold text-emerald-700">
                          ₹{product.pricePerUnit}
                          <span className="text-xs font-medium text-stone-500">/kg</span>
                        </span>
                      </div>
                      <div className="space-y-1.5 text-xs text-stone-600">
                        <div className="flex justify-between py-1 border-b border-stone-100">
                          <span className="text-stone-500">Remaining Stock</span>
                          <span className="font-semibold text-stone-800">
                            {product.quantity} kg
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-stone-100">
                          <span className="text-stone-500">Category</span>
                          <span className="font-semibold text-stone-800">
                            {product.category || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-stone-100">
                          <span className="text-stone-500">Locality</span>
                          <span className="font-semibold text-stone-800">
                            {product.locality}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400 pt-1">
                          Added {new Date(product.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Sales Analytics */}
            <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-stone-900">Customer Sales Analytics</h2>
                  <p className="text-xs text-stone-500">Revenue earned from customer orders</p>
                </div>
              </div>

              {salesAnalytics.length === 0 ? (
                <p className="text-stone-500 text-sm text-center py-8">
                  No customer sales recorded yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7">
                    <AnalyticsChart
                      data={salesAnalytics}
                      primaryKey="totalRevenue"
                      primaryLabel="Revenue"
                      secondaryKey="totalQuantitySold"
                      secondaryLabel="Sold"
                      color="#15803d"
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
                            Sold
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-stone-500 uppercase">
                            Revenue
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {salesAnalytics.map((item, i) => (
                          <tr key={i}>
                            <td className="px-4 py-2.5 font-medium text-stone-700">
                              {item._id.day}/{item._id.month}/{item._id.year}
                            </td>
                            <td className="px-4 py-2.5 text-right text-stone-600">
                              {item.totalQuantitySold} kg
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                              ₹{Number(item.totalRevenue).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Expenditure Analytics */}
            <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-stone-900">
                    Wholesale Purchase Analytics
                  </h2>
                  <p className="text-xs text-stone-500">Inventory spend paid to farmers</p>
                </div>
              </div>

              {expenditureAnalytics.length === 0 ? (
                <p className="text-stone-500 text-sm text-center py-8">
                  No farmer purchases recorded yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7">
                    <AnalyticsChart
                      data={expenditureAnalytics}
                      primaryKey="totalSpent"
                      primaryLabel="Spent"
                      secondaryKey="totalQuantityPurchased"
                      secondaryLabel="Purchased"
                      color="#d97706"
                      type="bar"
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
                            Qty
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-stone-500 uppercase">
                            Spent
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {expenditureAnalytics.map((item, i) => (
                          <tr key={i}>
                            <td className="px-4 py-2.5 font-medium text-stone-700">
                              {item._id.day}/{item._id.month}/{item._id.year}
                            </td>
                            <td className="px-4 py-2.5 text-right text-stone-600">
                              {item.totalQuantityPurchased} kg
                            </td>
                            <td className="px-4 py-2.5 text-right font-semibold text-amber-700">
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
          </div>
        )}
      </div>

      {/* Purchase Modal */}
      <Modal
        isOpen={!!purchaseTarget}
        onClose={() => setPurchaseTarget(null)}
        title="Purchase Wholesale Produce"
        subtitle="Buy directly from the farmer and add stock to your inventory."
      >
        {purchaseTarget && (
          <form onSubmit={handleConfirmPurchase} className="space-y-5">
            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <ProductImage
                imageUrl={purchaseTarget.imageUrl}
                alt={purchaseTarget.name}
                category={purchaseTarget.category}
                className="w-20 h-20 rounded-xl shrink-0"
              />
              <div>
                <h4 className="font-bold text-stone-900">{purchaseTarget.name}</h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  {purchaseTarget.locality} • {purchaseTarget.category}
                </p>
                <p className="text-sm font-bold text-emerald-700 mt-1">
                  ₹{purchaseTarget.pricePerUnit}/kg{' '}
                  <span className="text-xs font-normal text-stone-500">
                    ({purchaseTarget.quantity} kg available)
                  </span>
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                Quantity to Purchase (kg)
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPurchaseQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  max={purchaseTarget.quantity}
                  value={purchaseQty}
                  onChange={(e) =>
                    setPurchaseQty(
                      Math.max(1, Math.min(purchaseTarget.quantity, Number(e.target.value) || 1))
                    )
                  }
                  className="flex-1 text-center py-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                />
                <button
                  type="button"
                  onClick={() =>
                    setPurchaseQty((q) => Math.min(purchaseTarget.quantity, q + 1))
                  }
                  className="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2 mt-2.5">
                {[0.25, 0.5, 1].map((ratio) => {
                  const val = Math.max(1, Math.floor(purchaseTarget.quantity * ratio));
                  return (
                    <button
                      type="button"
                      key={ratio}
                      onClick={() => setPurchaseQty(val)}
                      className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition cursor-pointer"
                    >
                      {ratio === 1 ? `Max (${val} kg)` : `${ratio * 100}% (${val} kg)`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-sm font-semibold text-emerald-900">
                Total Order Value
              </span>
              <span className="text-xl font-extrabold text-emerald-800">
                ₹{(purchaseQty * purchaseTarget.pricePerUnit).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPurchaseTarget(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={purchasing}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition disabled:opacity-50 cursor-pointer"
              >
                {purchasing ? 'Processing...' : 'Confirm Purchase'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </Layout>
  );
};

export default VendorDashboard;
