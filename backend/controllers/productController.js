const { FarmerProduct, VendorProduct } = require('../models');
const { asyncHandler, sendSuccess, AppError } = require('../utils/errorHandler');
const { HTTP_STATUS, MESSAGES, USER_ROLES, PRODUCT_STATUS } = require('../utils/constants');

const serializeListing = (doc, sellerType) => {
  const sellerObj = sellerType === 'farmer' ? doc.farmerId : doc.vendorId;
  const sellerId =
    sellerObj && typeof sellerObj === 'object' && sellerObj._id
      ? sellerObj._id
      : sellerObj;
  const sellerName =
    sellerObj && typeof sellerObj === 'object' && sellerObj.name
      ? sellerObj.name
      : undefined;

  return {
    ...doc,
    sellerType,
    sellerId,
    sellerName,
  };
};

const getAvailableProducts = asyncHandler(async (req, res) => {
  const role = req.user.role;
  const locality = req.user.locality;

  const availableStatuses = [PRODUCT_STATUS.PARTIAL, PRODUCT_STATUS.AVAILABLE];

  if (role === USER_ROLES.VENDOR) {
    const products = await FarmerProduct.find({
      status: { $in: availableStatuses },
      quantity: { $gt: 0 }
    })
      .populate('farmerId', 'name locality')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.PRODUCT.FETCHED, {
      products: products.map((p) => serializeListing(p, 'farmer'))
    });
  }

  if (role === USER_ROLES.CUSTOMER) {
    const localityRegex = new RegExp(`^${locality.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

    const [localVendor, otherVendor, localFarmer, otherFarmer] = await Promise.all([
      VendorProduct.find({
        status: { $in: availableStatuses },
        quantity: { $gt: 0 },
        locality: localityRegex
      })
        .populate('vendorId', 'name locality')
        .sort({ createdAt: -1 })
        .lean(),
      VendorProduct.find({
        status: { $in: availableStatuses },
        quantity: { $gt: 0 },
        locality: { $not: localityRegex }
      })
        .populate('vendorId', 'name locality')
        .sort({ createdAt: -1 })
        .lean(),
      FarmerProduct.find({
        status: { $in: availableStatuses },
        quantity: { $gt: 0 },
        locality: localityRegex
      })
        .populate('farmerId', 'name locality')
        .sort({ createdAt: -1 })
        .lean(),
      FarmerProduct.find({
        status: { $in: availableStatuses },
        quantity: { $gt: 0 },
        locality: { $not: localityRegex }
      })
        .populate('farmerId', 'name locality')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const products = [
      ...localFarmer.map((p) => serializeListing(p, 'farmer')),
      ...localVendor.map((p) => serializeListing(p, 'vendor')),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const otherLocalityProducts = [
      ...otherFarmer.map((p) => serializeListing(p, 'farmer')),
      ...otherVendor.map((p) => serializeListing(p, 'vendor')),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return sendSuccess(res, HTTP_STATUS.OK, MESSAGES.PRODUCT.FETCHED, {
      products,
      otherLocalityProducts
    });
  }

  throw new AppError(MESSAGES.COMMON.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
});

module.exports = { getAvailableProducts };
