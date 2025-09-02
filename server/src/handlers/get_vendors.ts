import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type Vendor, type VendorQuery } from '../schema';
import { eq } from 'drizzle-orm';

export const getVendors = async (query?: VendorQuery): Promise<Vendor[]> => {
  try {
    // Build query with conditional where clause
    const results = query?.service_type
      ? await db.select()
          .from(vendorsTable)
          .where(eq(vendorsTable.service_type, query.service_type))
          .execute()
      : await db.select()
          .from(vendorsTable)
          .execute();

    // Convert numeric fields back to numbers before returning
    return results.map(vendor => ({
      ...vendor,
      contract_amount: vendor.contract_amount ? parseFloat(vendor.contract_amount) : null
    }));
  } catch (error) {
    console.error('Failed to fetch vendors:', error);
    throw error;
  }
};

export const getVendorById = async (id: number): Promise<Vendor | null> => {
  try {
    const results = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const vendor = results[0];
    // Convert numeric fields back to numbers before returning
    return {
      ...vendor,
      contract_amount: vendor.contract_amount ? parseFloat(vendor.contract_amount) : null
    };
  } catch (error) {
    console.error('Failed to fetch vendor by ID:', error);
    throw error;
  }
};