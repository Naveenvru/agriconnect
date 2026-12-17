import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  MapPin,
  Calendar,
  Package,
  ArrowRight,
  Clock,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import { orderAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import Layout from '../components/Layout';

const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  Delivered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderDetails, setOrderDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const { user } = useAuth();
  const toast = useToast();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderAPI.getMyOrders();
      const fetched = response.data.orders || [];
      setOrders(fetched);
      if (fetched.length > 0) {
        fetchOrderDetails(fetched[0]._id);
      }
    } catch (error) {
      if (error.response?.status === 404) {
        setOrders([]);
      } else {
        toast.error(error.response?.data?.message || 'Error fetching orders');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderDetails = async (orderId) => {
    setDetailsLoading(true);
    try {
      const response = await orderAPI.getOrderDetails(orderId);
      setOrderDetails(response.data);
      setSelectedOrder(orderId);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not load order details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'Delivered') return <CheckCircle2 className="w-3.5 h-3.5" />;
    if (status === 'Confirmed') return <Truck className="w-3.5 h-3.5" />;
    return <Clock className="w-3.5 h-3.5" />;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex flex-col justify-center items-center h-72 gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-700 border-t-transparent" />
          <p className="text-sm text-stone-500 font-medium">Loading order history...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-stone-900">
              {user?.role === 'farmer' ? 'Sales & Orders' : 'My Orders'}
            </h1>
            <p className="text-sm text-stone-500 mt-1">
              Review transaction receipts, buyer/delivery details, and line items.
            </p>
          </div>
          {user && (
            <Link
              to={`/${user.role}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Back to Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-14 text-center">
            <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-stone-800">No orders yet</h2>
            <p className="text-sm text-stone-500 mt-1 mb-5">
              Once transactions occur on AgriConnect, your order receipts will appear here.
            </p>
            {user && (
              <Link
                to={`/${user.role}`}
                className="inline-flex items-center gap-2 bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-emerald-800 transition"
              >
                Explore Marketplace
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Orders List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-xs p-5">
              <h2 className="text-base font-bold text-stone-900 mb-4">
                Order History ({orders.length})
              </h2>
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {orders.map((order) => {
                  const active = selectedOrder === order._id;
                  return (
                    <button
                      key={order._id}
                      onClick={() => fetchOrderDetails(order._id)}
                      className={`w-full text-left border rounded-xl p-4 transition cursor-pointer ${active
                        ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/15'
                        : 'border-stone-200 hover:border-emerald-300 hover:bg-stone-50'
                        }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-sm text-stone-900">
                              Order #{order._id.slice(-6).toUpperCase()}
                            </p>
                            {order.transactionType && (
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                  order.transactionType === 'sale'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-stone-100 text-stone-600 border-stone-200'
                                }`}
                              >
                                {order.transactionType}
                              </span>
                            )}
                          </div>
                          <p className="flex items-center gap-1 text-xs text-stone-500 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            {new Date(order.createdAt).toLocaleDateString()}
                            {order.buyerName && (
                              <span className="ml-1">
                                • {order.buyerName} ({order.buyerRole})
                              </span>
                            )}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_STYLE[order.status] || 'bg-stone-100 text-stone-700'
                            }`}
                        >
                          {getStatusIcon(order.status)}
                          {order.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-200/70">
                        <span className="flex items-center gap-1 text-stone-500">
                          <MapPin className="w-3 h-3" />
                          {order.locality}
                        </span>
                        <span className="font-extrabold text-sm text-emerald-700">
                          ₹{Number(order.totalAmount).toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Order Details */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs p-6">
              <h2 className="text-base font-bold text-stone-900 mb-4">Order Receipt</h2>

              {detailsLoading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-700 border-t-transparent" />
                </div>
              ) : !orderDetails ? (
                <div className="text-center py-12 text-stone-500 text-sm">
                  Select an order on the left to inspect its details.
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-stone-500">Order Reference</p>
                      <p className="font-mono text-xs font-bold text-stone-800 mt-0.5">
                        {orderDetails.order._id}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Placed On</p>
                      <p className="font-semibold text-stone-800 mt-0.5">
                        {new Date(orderDetails.order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {orderDetails.order.userId?.name && (
                      <div>
                        <p className="text-xs text-stone-500">Buyer</p>
                        <p className="font-semibold text-stone-800 mt-0.5">
                          {orderDetails.order.userId.name} ({orderDetails.order.userId.role})
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-stone-500">Locality</p>
                      <p className="font-semibold text-stone-800 mt-0.5">
                        {orderDetails.order.locality}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Status</p>
                      <span
                        className={`inline-flex items-center gap-1 mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${STATUS_STYLE[orderDetails.order.status] ||
                          'bg-stone-100 text-stone-700'
                          }`}
                      >
                        {getStatusIcon(orderDetails.order.status)}
                        {orderDetails.order.status}
                      </span>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs text-stone-500">Delivery / Pickup Address</p>
                      <p className="font-medium text-stone-800 mt-0.5">
                        {orderDetails.order.address}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                      Line Items
                    </h3>
                    {orderDetails.items && orderDetails.items.length > 0 ? (
                      <div className="space-y-2.5">
                        {orderDetails.items.map((item, idx) => (
                          <div
                            key={item._id || idx}
                            className="flex items-center justify-between border border-stone-200 rounded-xl p-3.5"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                                <Package className="w-4 h-4" />
                              </div>
                              <div>
                                <p className="font-semibold text-sm text-stone-900">
                                  {item.productName || `Item #${idx + 1}`}
                                </p>
                                <p className="text-xs text-stone-500">
                                  {item.quantity} kg × ₹{item.pricePerUnit}/kg
                                  {item.sellerType && (
                                    <span className="ml-1.5 uppercase text-[10px] font-semibold">
                                      ({item.sellerType})
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <p className="font-bold text-emerald-700">
                              ₹{Number(item.subTotal).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-stone-500 text-sm">No line items recorded.</p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                    <span className="text-sm font-bold text-stone-700">Total Amount</span>
                    <span className="text-2xl font-extrabold text-emerald-700">
                      ₹{Number(orderDetails.order.totalAmount).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Orders;
