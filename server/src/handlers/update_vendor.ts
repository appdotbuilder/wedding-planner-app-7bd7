import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type UpdateVendorInput, type Vendor } from '../schema';
import { eq } from 'drizzle-orm';

export const updateVendor = async (input: UpdateVendorInput): Promise<Vendor> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {};
    
    if (input.name !== undefined) updateData.name = input.name;
    if (input.service_type !== undefined) updateData.service_type = input.service_type;
    if (input.contact_person !== undefined) updateData.contact_person = input.contact_person;
    if (input.email !== undefined) updateData.email = input.email;
    if (input.phone !== undefined) updateData.phone = input.phone;
    if (input.address !== undefined) updateData.address = input.address;
    if (input.website !== undefined) updateData.website = input.website;
    if (input.contract_amount !== undefined) {
      updateData.contract_amount = input.contract_amount !== null ? input.contract_amount.toString() : null;
    }
    if (input.contract_date !== undefined) updateData.contract_date = input.contract_date;
    if (input.service_date !== undefined) updateData.service_date = input.service_date;
    if (input.payment_terms !== undefined) updateData.payment_terms = input.payment_terms;
    if (input.notes !== undefined) updateData.notes = input.notes;

    // Update vendor record
    const result = await db.update(vendorsTable)
      .set(updateData)
      .where(eq(vendorsTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Vendor with id ${input.id} not found`);
    }

    // Convert numeric fields back to numbers before returning
    const vendor = result[0];
    return {
      ...vendor,
      contract_amount: vendor.contract_amount ? parseFloat(vendor.contract_amount) : null
    };
  } catch (error) {
    console.error('Vendor update failed:', error);
    throw error;
  }
};