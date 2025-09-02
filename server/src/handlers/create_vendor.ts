import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type CreateVendorInput, type Vendor } from '../schema';

export const createVendor = async (input: CreateVendorInput): Promise<Vendor> => {
  try {
    // Insert vendor record
    const result = await db.insert(vendorsTable)
      .values({
        name: input.name,
        service_type: input.service_type,
        contact_person: input.contact_person,
        email: input.email,
        phone: input.phone,
        address: input.address,
        website: input.website,
        contract_amount: input.contract_amount !== null ? input.contract_amount.toString() : null, // Convert number to string for numeric column
        contract_date: input.contract_date,
        service_date: input.service_date,
        payment_terms: input.payment_terms,
        notes: input.notes
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const vendor = result[0];
    return {
      ...vendor,
      contract_amount: vendor.contract_amount ? parseFloat(vendor.contract_amount) : null // Convert string back to number
    };
  } catch (error) {
    console.error('Vendor creation failed:', error);
    throw error;
  }
};