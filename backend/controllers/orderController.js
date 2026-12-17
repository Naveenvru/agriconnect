const { Order, OrderItem } = require("../models");
const { asyncHandler, sendSuccess, AppError } = require("../utils/errorHandler");
const { HTTP_STATUS, MESSAGES, USER_ROLES } = require("../utils/constants");
const analyticsService = require('../services/analyticsService');

const getOrdersByUser = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;

  let orders = [];

  if (role === USER_ROLES.FARMER) {
    // Farmers receive orders placed by both Vendors and direct Customers
    const soldItems = await OrderItem.find({ sellerId: userId })
      .populate('buyerId', 'name role locality')
      .lean();

    const orderIds = [...new Set(soldItems.map((i) => i.orderId.toString()))];
    const buyerByOrderId = new Map(
      soldItems.map((i) => [
        i.orderId.toString(),
        i.buyerId && typeof i.buyerId === 'object'
          ? { buyerName: i.buyerId.name, buyerRole: i.buyerId.role }
          : {}
      ])
    );

    const rawOrders = await Order.find({ _id: { $in: orderIds } })
      .sort({ createdAt: -1 })
      .lean();

    orders = rawOrders.map((o) => ({
      ...o,
      transactionType: 'sale',
      ...(buyerByOrderId.get(o._id.toString()) || {})
    }));
  } else if (role === USER_ROLES.VENDOR) {
    // Vendors have both wholesale purchases (userId) and retail customer sales (sellerId)
    const [placedOrders, soldItems] = await Promise.all([
      Order.find({ userId }).sort({ createdAt: -1 }).lean(),
      OrderItem.find({ sellerId: userId }).populate('buyerId', 'name role').lean()
    ]);

    const soldOrderIds = [...new Set(soldItems.map((i) => i.orderId.toString()))];
    const buyerByOrderId = new Map(
      soldItems.map((i) => [
        i.orderId.toString(),
        i.buyerId && typeof i.buyerId === 'object'
          ? { buyerName: i.buyerId.name, buyerRole: i.buyerId.role }
          : {}
      ])
    );

    const salesOrdersRaw = await Order.find({ _id: { $in: soldOrderIds } })
      .sort({ createdAt: -1 })
      .lean();

    const taggedPlaced = placedOrders.map((o) => ({ ...o, transactionType: 'purchase' }));
    const taggedSales = salesOrdersRaw.map((o) => ({
      ...o,
      transactionType: 'sale',
      ...(buyerByOrderId.get(o._id.toString()) || {})
    }));

    orders = [...taggedSales, ...taggedPlaced].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  } else {
    const rawOrders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();
    orders = rawOrders.map((o) => ({ ...o, transactionType: 'purchase' }));
  }

  sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ORDER.FETCHED, { orders });
});

const getDashboardByRole = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const userId = req.user._id;

  let data;

  switch (role) {
    case USER_ROLES.FARMER:
      data = await analyticsService.getFarmerSalesAnalytics(userId);
      return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ANALYTICS.SUCCESS, { data });

    case USER_ROLES.VENDOR: {
      const sales = await analyticsService.getVendorSalesAnalytics(userId);
      const purchase = await analyticsService.getVendorExpenditureAnalytics(userId);
      return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ANALYTICS.SUCCESS, {
        sales,
        purchase
      });
    }

    case USER_ROLES.CUSTOMER:
      data = await analyticsService.getCustomerExpenditureAnalytics(userId);
      return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ANALYTICS.SUCCESS, { data });

    default:
      throw new AppError(MESSAGES.COMMON.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
  }
});

const getOrderDetails = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const userId = req.user._id.toString();

  const order = await Order.findById(orderId).populate('userId', 'name role locality').lean();
  if (!order) {
    throw new AppError(MESSAGES.ORDER.NOT_FOUND, HTTP_STATUS.NOT_FOUND);
  }

  const items = await OrderItem.find({ orderId }).lean();

  const isBuyer =
    (order.userId && order.userId._id
      ? order.userId._id.toString()
      : order.userId?.toString()) === userId;
  const isSeller = items.some((item) => item.sellerId?.toString() === userId);

  if (!isBuyer && !isSeller) {
    throw new AppError(MESSAGES.COMMON.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
  }

  sendSuccess(res, HTTP_STATUS.OK, MESSAGES.ORDER.FETCHED, { order, items });
});

module.exports = { getOrdersByUser, getDashboardByRole, getOrderDetails };
