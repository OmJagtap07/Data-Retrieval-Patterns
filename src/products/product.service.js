import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export async function getProducts(query) {
  let { page = 1, limit = 10, sortBy = 'createdAt', order = 'desc', fields } = query;

  // Allowed fields whitelist
  const allowedFields = [
    'id', 'name', 'description', 'price', 'category', 'stock', 'imageUrl', 'isActive', 'createdAt', 'updatedAt'
  ];

  // Pagination with MAX_LIMIT guard
  const MAX_LIMIT = 100;
  limit = parseInt(limit);
  if (isNaN(limit) || limit < 1) limit = 10;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;

  page = parseInt(page);
  if (isNaN(page) || page < 1) {
    const error = new Error('Invalid page number');
    error.statusCode = 400;
    throw error;
  }

  const skip = (page - 1) * limit;

  // Sorting
  const validSortOrders = ['asc', 'desc'];
  if (!validSortOrders.includes(order.toLowerCase())) {
    order = 'desc';
  }

  if (!allowedFields.includes(sortBy)) {
    const error = new Error(`Invalid sortBy field: ${sortBy}`);
    error.statusCode = 400;
    throw error;
  }

  // Whitelisting Fields
  let select = undefined;
  if (fields) {
    const requestedFields = fields.split(',').map(f => f.trim());
    select = {};
    for (const field of requestedFields) {
      if (!allowedFields.includes(field)) {
        const error = new Error(`Invalid field requested: ${field}`);
        error.statusCode = 400;
        throw error;
      }
      select[field] = true;
    }
  }

  // Build query options
  const queryOptions = {
    skip,
    take: limit,
    orderBy: { [sortBy]: order },
  };

  if (select) {
    queryOptions.select = select;
  }

  const [data, total] = await Promise.all([
    prisma.product.findMany(queryOptions),
    prisma.product.count()
  ]);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
}

export async function getProductById(id) {
  return prisma.product.findUnique({ where: { id } });
}