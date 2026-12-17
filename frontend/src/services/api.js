import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const getImageUrl = (imageUrl) => {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${BACKEND_ORIGIN}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
};

// Farmer APIs
export const farmerAPI = {
  createProduct: (data) => {
    const config =
      data instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : {};
    return api.post('/farmer/product', data, config);
  },
  getMyProducts: () => api.get('/farmer/products'),
  updateProduct: (productId, data) => {
    const config =
      data instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : {};
    return api.put(`/farmer/updateProduct/${productId}`, data, config);
  },
  deleteProduct: (productId) => api.delete(`/farmer/deleteProduct/${productId}`),
  getSalesAnalytics: () => api.get('/farmer/salesAnalytics'),
};

// Vendor APIs
export const vendorAPI = {
  purchaseFromFarmer: (productId, quantity) =>
    api.post(`/vendor/purchase/${productId}`, { quantity }),
  getMyProducts: () => api.get('/vendor/products'),
  getSalesAnalytics: () => api.get('/vendor/salesAnalytics'),
  getExpenditureAnalytics: () => api.get('/vendor/expenditureAnalytics'),
};

// Customer APIs
export const customerAPI = {
  purchaseFromVendor: (data) => api.post('/customer/purchase', data),
  getExpenditureAnalytics: () => api.get('/customer/expenditureAnalytics'),
};

// Product APIs
export const productAPI = {
  getAvailableProducts: () => api.get('/products/available'),
};

// Order APIs
export const orderAPI = {
  getMyOrders: () => api.get('/order/orders'),
  getOrderDetails: (orderId) => api.get(`/order/order/${orderId}`),
  getDashboard: () => api.get('/order/dashboard'),
};

// Payment APIs
export const paymentAPI = {
  getMyPayments: () => api.get('/payment/payment'),
  getPaymentStatus: (orderId) => api.get(`/payment/paymentStatus/${orderId}`),
};

export default api;
