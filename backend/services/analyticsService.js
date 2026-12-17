const mongoose = require('mongoose');
const { VendorProduct, OrderItem, Order } = require('../models');

/**
 * Reusable analytics service for aggregations
 */

const getAnalyticsByDateGroup = async (Model, matchConditions, sumFields) => {
  const pipeline = [
    { $match: matchConditions }
  ];

  if (sumFields.lookup) {
    pipeline.push({
      $lookup: sumFields.lookup
    });
    pipeline.push({ $unwind: `$${sumFields.lookup.as}` });

    if (sumFields.nestedMatch) {
      pipeline.push({ $match: sumFields.nestedMatch });
    }
  }

  pipeline.push({
    $group: {
      _id: {
        day: { $dayOfMonth: sumFields.dateField || '$createdAt' },
        month: { $month: sumFields.dateField || '$createdAt' },
        year: { $year: sumFields.dateField || '$createdAt' }
      },
      ...sumFields.aggregations
    }
  });

  pipeline.push({
    $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 }
  });

  return await Model.aggregate(pipeline);
};

/**
 * Includes both Vendor wholesale purchases and direct Customer purchases from this Farmer
 */
const getFarmerSalesAnalytics = async (farmerId) => {
  const farmerObjectId = typeof farmerId === 'string'
    ? new mongoose.Types.ObjectId(farmerId)
    : farmerId;

  return await getAnalyticsByDateGroup(
    OrderItem,
    { sellerId: farmerObjectId },
    {
      aggregations: {
        totalQuantity: { $sum: '$quantity' },
        totalRevenue: { $sum: '$subTotal' }
      }
    }
  );
};

const getVendorSalesAnalytics = async (vendorId) => {
  const vendorObjectId = typeof vendorId === 'string'
    ? new mongoose.Types.ObjectId(vendorId)
    : vendorId;

  return await getAnalyticsByDateGroup(
    OrderItem,
    { sellerId: vendorObjectId },
    {
      aggregations: {
        totalQuantitySold: { $sum: '$quantity' },
        totalRevenue: { $sum: '$subTotal' }
      }
    }
  );
};

const getVendorExpenditureAnalytics = async (vendorId) => {
  const vendorObjectId = typeof vendorId === 'string'
    ? new mongoose.Types.ObjectId(vendorId)
    : vendorId;

  return await getAnalyticsByDateGroup(
    VendorProduct,
    { vendorId: vendorObjectId },
    {
      aggregations: {
        totalQuantityPurchased: { $sum: '$quantity' },
        totalSpent: { $sum: { $multiply: ['$pricePerUnit', '$quantity'] } }
      }
    }
  );
};

const getCustomerExpenditureAnalytics = async (customerId) => {
  const customerObjectId = typeof customerId === 'string'
    ? new mongoose.Types.ObjectId(customerId)
    : customerId;

  return await getAnalyticsByDateGroup(
    Order,
    { userId: customerObjectId },
    {
      aggregations: {
        totalSpent: { $sum: '$totalAmount' },
        orderCount: { $sum: 1 }
      }
    }
  );
};

module.exports = {
  getFarmerSalesAnalytics,
  getVendorSalesAnalytics,
  getVendorExpenditureAnalytics,
  getCustomerExpenditureAnalytics
};
