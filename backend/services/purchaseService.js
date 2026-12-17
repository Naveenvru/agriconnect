const { Order, OrderItem, Payment, FarmerProduct, VendorProduct } = require('../models');
const { AppError } = require('../utils/errorHandler');
const { PRODUCT_STATUS, PAYMENT_STATUS, HTTP_STATUS, MESSAGES } = require('../utils/constants');

/**
 * Service layer for purchase operations
 */

class PurchaseService {
  /**
   * Update product quantity and status
   */
  static async updateProductStock(product, quantityPurchased) {
    product.quantity -= quantityPurchased;
    product.status = product.quantity === 0 ? PRODUCT_STATUS.SOLD : PRODUCT_STATUS.PARTIAL;
    await product.save();
  }

  /**
   * Create order, order items, and payment records
   */
  static async createOrderTransaction(orderData) {
    const { userId, totalAmount, locality, address, items, sellerId } = orderData;

    const order = new Order({
      userId,
      totalAmount,
      locality,
      address
    });
    await order.save();

    const orderItems = [];
    for (const item of items) {
      const orderItem = await OrderItem.create({
        orderId: order._id,
        productId: item.productId,
        productName: item.productName,
        sellerType: item.sellerType,
        quantity: item.quantity,
        pricePerUnit: item.pricePerUnit,
        subTotal: item.subTotal,
        buyerId: userId,
        sellerId: sellerId || item.sellerId
      });
      orderItems.push(orderItem);
    }

    const payment = await Payment.create({
      orderId: order._id,
      from: userId,
      to: sellerId || items[0].sellerId,
      amount: totalAmount,
      status: PAYMENT_STATUS.SUCCESSFUL
    });

    return { order, orderItems, payment };
  }

  /**
   * Handle vendor wholesale purchase from farmer
   */
  static async purchaseFromFarmer(vendorId, productId, quantity) {
    if (!quantity || quantity <= 0) {
      throw new AppError('Invalid quantity', HTTP_STATUS.BAD_REQUEST);
    }

    const farmerProduct = await FarmerProduct.findById(productId);

    if (!farmerProduct) {
      throw new AppError(MESSAGES.PRODUCT.NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    if (farmerProduct.quantity < quantity) {
      throw new AppError(
        `${MESSAGES.PRODUCT.INSUFFICIENT_STOCK}. Available: ${farmerProduct.quantity}, Requested: ${quantity}`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const existingVendorProduct = await VendorProduct.findOne({
      vendorId,
      linkedFarmersProductId: productId
    });

    if (existingVendorProduct) {
      throw new AppError(
        `${MESSAGES.PURCHASE.DUPLICATE_VENDOR}. You already have this product listed.`,
        HTTP_STATUS.CONFLICT
      );
    }

    const totalAmount = quantity * farmerProduct.pricePerUnit;

    await this.updateProductStock(farmerProduct, quantity);

    let vendorProduct;
    let transaction;

    try {
      transaction = await this.createOrderTransaction({
        userId: vendorId,
        totalAmount,
        locality: farmerProduct.locality,
        address: farmerProduct.address,
        items: [{
          productId: farmerProduct._id,
          productName: farmerProduct.name,
          sellerType: 'farmer',
          quantity,
          pricePerUnit: farmerProduct.pricePerUnit,
          subTotal: totalAmount,
          sellerId: farmerProduct.farmerId
        }],
        sellerId: farmerProduct.farmerId
      });

      vendorProduct = new VendorProduct({
        name: farmerProduct.name,
        pricePerUnit: farmerProduct.pricePerUnit,
        quantity,
        category: farmerProduct.category,
        locality: farmerProduct.locality,
        address: farmerProduct.address,
        vendorId,
        linkedFarmersProductId: productId,
        status: PRODUCT_STATUS.AVAILABLE,
        imageUrl: farmerProduct.imageUrl
      });
      await vendorProduct.save();

    } catch (error) {
      farmerProduct.quantity += quantity;
      farmerProduct.status = farmerProduct.quantity === 0 ? PRODUCT_STATUS.SOLD : PRODUCT_STATUS.PARTIAL;
      await farmerProduct.save();

      throw new AppError(
        `Purchase failed: ${error.message}. Stock has been restored.`,
        HTTP_STATUS.INTERNAL_ERROR
      );
    }

    return { vendorProduct, ...transaction };
  }

  /**
   * Resolve a product from either VendorProduct or FarmerProduct
   */
  static async resolveCustomerProduct(item) {
    const productId = item.productId || item.vendorProductId;

    if (item.sellerType === 'farmer') {
      const product = await FarmerProduct.findById(productId);
      return product ? { product, sellerType: 'farmer', sellerId: product.farmerId } : null;
    }

    if (item.sellerType === 'vendor') {
      const product = await VendorProduct.findById(productId);
      return product ? { product, sellerType: 'vendor', sellerId: product.vendorId } : null;
    }

    const vendorProd = await VendorProduct.findById(productId);
    if (vendorProd) {
      return { product: vendorProd, sellerType: 'vendor', sellerId: vendorProd.vendorId };
    }

    const farmerProd = await FarmerProduct.findById(productId);
    if (farmerProd) {
      return { product: farmerProd, sellerType: 'farmer', sellerId: farmerProd.farmerId };
    }

    return null;
  }

  /**
   * Handle customer purchase directly from Farmer or from Vendor
   */
  static async purchaseFromVendor(customerId, locality, address, items) {
    if (!items || items.length === 0) {
      throw new AppError('No items in purchase', HTTP_STATUS.BAD_REQUEST);
    }

    let totalAmount = 0;
    const orderItems = [];
    const sellers = new Set();
    const productIdsInCurrentOrder = new Set();

    for (const item of items) {
      const resolved = await this.resolveCustomerProduct(item);

      if (!resolved) {
        throw new AppError(
          `Product not found: ${item.productId || item.vendorProductId}`,
          HTTP_STATUS.NOT_FOUND
        );
      }

      const { product, sellerType, sellerId } = resolved;

      if (product.quantity < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${product.name}. Available: ${product.quantity}, Requested: ${item.quantity}`,
          HTTP_STATUS.BAD_REQUEST
        );
      }

      if (productIdsInCurrentOrder.has(product._id.toString())) {
        throw new AppError(
          `Duplicate product in order: ${product.name}. Please combine quantities.`,
          HTTP_STATUS.CONFLICT
        );
      }
      productIdsInCurrentOrder.add(product._id.toString());

      sellers.add(sellerId.toString());

      const subTotal = item.quantity * product.pricePerUnit;
      totalAmount += subTotal;

      orderItems.push({
        productId: product._id,
        productName: product.name,
        sellerType,
        quantity: item.quantity,
        pricePerUnit: product.pricePerUnit,
        subTotal,
        sellerId,
        product
      });
    }

    if (sellers.size > 1) {
      throw new AppError(
        'Each order must contain items from a single farmer or vendor. Please place separate orders per seller.',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    const sellerId = orderItems[0].sellerId;

    const transaction = await this.createOrderTransaction({
      userId: customerId,
      totalAmount,
      locality,
      address,
      items: orderItems,
      sellerId
    });

    for (const item of orderItems) {
      await this.updateProductStock(item.product, item.quantity);
    }

    return transaction;
  }
}

module.exports = PurchaseService;
