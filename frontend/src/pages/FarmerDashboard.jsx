import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Search,
  Package,
  IndianRupee,
  TrendingUp,
  Scale,
  Edit3,
  Trash2,
  MapPin,
  Tag,
  Upload,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';
import { farmerAPI, orderAPI, getImageUrl } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import ProductImage from '../components/ProductImage';
import AnalyticsChart from '../components/AnalyticsChart';

const CATEGORY_PRESETS = ['Vegetable', 'Fruit', 'Grain', 'Pulses', 'Spice', 'Dairy'];

const STATUS_BADGES = {
  available: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  partial: 'bg-amber-100 text-amber-800 border-amber-200',
  sold: 'bg-rose-100 text-rose-800 border-rose-200',
};

const EMPTY_FORM = {
  name: '',
  pricePerUnit: '',
  quantity: '',
  category: '',
  locality: '',
  address: '',
};

const FarmerDashboard = () => {
  const [products, setProducts] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form state
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const toast = useToast();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [prodRes, analyticsRes, ordersRes] = await Promise.all([
        farmerAPI.getMyProducts(),
        farmerAPI.getSalesAnalytics().catch(() => ({ data: { data: [] } })),
        orderAPI.getMyOrders().catch(() => ({ data: { orders: [] } })),
      ]);
      setProducts(prodRes.data.product || []);
      setAnalytics(analyticsRes.data.data || []);
      setTransactions(ordersRes.data.orders || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setSelectedImage(null);
    setImagePreview(null);
    setFormData(EMPTY_FORM);
    setIsFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setSelectedImage(null);
    setFormData({
      name: product.name,
      pricePerUnit: product.pricePerUnit,
      quantity: product.quantity,
      category: product.category || '',
      locality: product.locality,
      address: product.address,
    });
    setImagePreview(product.imageUrl ? getImageUrl(product.imageUrl) : null);
    setIsFormOpen(true);
  };

  const handleInputChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const submitData = new FormData();
      submitData.append('name', formData.name.trim());
      submitData.append('pricePerUnit', formData.pricePerUnit);
      submitData.append('quantity', formData.quantity);
      submitData.append('category', formData.category.trim());
      submitData.append('locality', formData.locality.trim());
      submitData.append('address', formData.address.trim());

      if (selectedImage) {
        submitData.append('image', selectedImage);
      }

      if (editingProduct) {
        await farmerAPI.updateProduct(editingProduct._id, submitData);
        toast.success('Product updated successfully!');
      } else {
        await farmerAPI.createProduct(submitData);
        toast.success('New product listed on AgriConnect!');
      }

      setIsFormOpen(false);
      setEditingProduct(null);
      setSelectedImage(null);
      setImagePreview(null);
      setFormData(EMPTY_FORM);
      await fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await farmerAPI.deleteProduct(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" removed from listings.`);
      setDeleteTarget(null);
      await fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed');
    }
  };

  const stats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + Number(p.quantity || 0), 0);
    const totalRevenue = analytics.reduce((sum, a) => sum + Number(a.totalRevenue || 0), 0);
    const totalSold = analytics.reduce((sum, a) => sum + Number(a.totalQuantity || 0), 0);
    const activeListings = products.filter((p) => p.status !== 'sold').length;
    return { totalStock, totalRevenue, totalSold, activeListings };
  }, [products, analytics]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [products, statusFilter, searchQuery]);

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col justify-center items-center h-72 gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-700 border-t-transparent" />
          <p className="text-sm text-stone-500 font-medium">Loading farm workspace...</p>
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
              Farmer Dashboard
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Manage your crop listings, update inventory, and monitor vendor sales.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-emerald-800 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            List New Produce
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Active Listings
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">{stats.activeListings}</p>
            <p className="text-xs text-stone-500 mt-1">
              {products.length} total product{products.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Available Stock
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                <Scale className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">
              {stats.totalStock.toLocaleString()} kg
            </p>
            <p className="text-xs text-stone-500 mt-1">Ready for vendor pickup</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Volume Sold
              </span>
              <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900">
              {stats.totalSold.toLocaleString()} kg
            </p>
            <p className="text-xs text-stone-500 mt-1">Purchased by vendors &amp; buyers</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Total Revenue
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700">
              ₹{stats.totalRevenue.toLocaleString()}
            </p>
            <p className="text-xs text-stone-500 mt-1">Across {analytics.length} active days</p>
          </div>
        </div>

        {/* Sales Analytics Chart & Table */}
        {analytics.length > 0 && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            <div className="flex items-center gap-2.5 mb-6">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-stone-900">Sales Analytics</h2>
                <p className="text-xs text-stone-500">
                  Date-wise revenue &amp; quantity sold to vendors and direct customers
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <AnalyticsChart
                  data={analytics}
                  primaryKey="totalRevenue"
                  primaryLabel="Revenue"
                  secondaryKey="totalQuantity"
                  secondaryLabel="Quantity"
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
                    {analytics.map((item, idx) => (
                      <tr key={idx} className="hover:bg-stone-50/70">
                        <td className="px-4 py-2.5 font-medium text-stone-700">
                          {item._id.day}/{item._id.month}/{item._id.year}
                        </td>
                        <td className="px-4 py-2.5 text-right text-stone-600">
                          {item.totalQuantity} kg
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
          </div>
        )}

        {/* Recent Transactions (Vendor + Direct Customer Purchases) */}
        {transactions.length > 0 && (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2 className="text-lg font-bold text-stone-900">Recent Transactions</h2>
                <p className="text-xs text-stone-500">
                  Orders from vendors and direct customer buyers
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {transactions.length} order{transactions.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="min-w-full text-sm">
                <thead className="bg-stone-50 border-b border-stone-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-bold text-stone-500 uppercase">
                      Order
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-stone-500 uppercase">
                      Buyer
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-bold text-stone-500 uppercase">
                      Date
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-bold text-stone-500 uppercase">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {transactions.slice(0, 8).map((tx) => (
                    <tr key={tx._id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-stone-700">
                        #{tx._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-stone-800">
                          {tx.buyerName || 'Marketplace Buyer'}
                        </span>
                        {tx.buyerRole && (
                          <span
                            className={`ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              tx.buyerRole === 'vendor'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-sky-50 text-sky-800 border-sky-200'
                            }`}
                          >
                            {tx.buyerRole}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-stone-600">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-700">
                        ₹{Number(tx.totalAmount).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Products List */}
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-stone-900">My Produce Listings</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Showing {filteredProducts.length} of {products.length} items
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search produce, category..."
                  className="pl-9 pr-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/25 focus:border-emerald-600 w-full sm:w-60"
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl">
                {['all', 'available', 'partial', 'sold'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${statusFilter === status
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-500 hover:text-stone-800'
                      }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-14 border-2 border-dashed border-stone-200 rounded-2xl">
              <Package className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <p className="text-stone-700 font-semibold">
                {products.length === 0
                  ? 'No produce listed yet'
                  : 'No products match your filter'}
              </p>
              <p className="text-xs text-stone-500 mt-1 mb-4">
                {products.length === 0
                  ? 'Add your first harvest to start connecting with local vendors.'
                  : 'Try adjusting your search query or status filter.'}
              </p>
              {products.length === 0 && (
                <button
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add First Product
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProducts.map((product) => (
                <div
                  key={product._id}
                  className="group border border-stone-200 rounded-2xl overflow-hidden bg-white hover:shadow-lg hover:border-emerald-300 transition flex flex-col"
                >
                  <div className="relative">
                    <ProductImage
                      imageUrl={product.imageUrl}
                      alt={product.name}
                      category={product.category}
                      className="w-full h-48"
                    />
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border backdrop-blur-xs ${STATUS_BADGES[product.status] || 'bg-stone-100 text-stone-700'
                        }`}
                    >
                      {product.status}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <h3 className="text-lg font-bold text-stone-900 leading-snug">
                        {product.name}
                      </h3>
                      <span className="text-base font-extrabold text-emerald-700 whitespace-nowrap">
                        ₹{product.pricePerUnit}
                        <span className="text-xs font-medium text-stone-500">/kg</span>
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-stone-600 mb-5 flex-1">
                      <div className="flex items-center justify-between py-1 border-b border-stone-100">
                        <span className="flex items-center gap-1.5 text-stone-500">
                          <Scale className="w-3.5 h-3.5" /> Stock
                        </span>
                        <span className="font-semibold text-stone-800">
                          {product.quantity} kg
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-stone-100">
                        <span className="flex items-center gap-1.5 text-stone-500">
                          <Tag className="w-3.5 h-3.5" /> Category
                        </span>
                        <span className="font-semibold text-stone-800">
                          {product.category || 'General'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="flex items-center gap-1.5 text-stone-500">
                          <MapPin className="w-3.5 h-3.5" /> Locality
                        </span>
                        <span className="font-semibold text-stone-800">
                          {product.locality}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2.5 pt-2">
                      <button
                        onClick={() => openEditModal(product)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-stone-100 text-stone-800 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-stone-200 transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(product)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-rose-100 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingProduct ? 'Edit Produce Listing' : 'Add New Produce Listing'}
        subtitle="Provide accurate stock, pricing, and pickup location details."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="Organic Roma Tomatoes"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Category *
              </label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="Vegetable"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {CATEGORY_PRESETS.map((cat) => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setFormData((prev) => ({ ...prev, category: cat }))}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition cursor-pointer ${formData.category === cat
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Price per kg (₹) *
              </label>
              <input
                type="number"
                name="pricePerUnit"
                value={formData.pricePerUnit}
                onChange={handleInputChange}
                required
                min="1"
                step="0.01"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Quantity Available (kg) *
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                required
                min="1"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Locality *
              </label>
              <input
                type="text"
                name="locality"
                value={formData.locality}
                onChange={handleInputChange}
                required
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="Bengaluru"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Pickup Address *
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                required
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
                placeholder="Plot 12, Green Valley Farm"
              />
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
              Product Photo
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-xl p-4 bg-stone-50 hover:bg-stone-100/70 transition cursor-pointer">
              {imagePreview ? (
                <div className="flex items-center gap-4 w-full">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-24 h-24 object-cover rounded-xl border border-stone-200"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-stone-800">
                      {selectedImage ? selectedImage.name : 'Current product image'}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Click to replace image
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2">
                  <Upload className="w-6 h-6 text-stone-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-stone-700">
                    Click to upload produce image
                  </p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    PNG, JPG, WebP up to 5MB
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : editingProduct
                  ? 'Update Listing'
                  : 'Publish Listing'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product Listing"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm">
              Are you sure you want to delete{' '}
              <span className="font-bold">{deleteTarget?.name}</span>? This action
              cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-stone-600 hover:bg-stone-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition cursor-pointer"
            >
              Delete Product
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default FarmerDashboard;
