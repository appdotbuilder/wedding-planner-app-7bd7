import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type UpdateVendorInput, type CreateVendorInput } from '../schema';
import { updateVendor } from '../handlers/update_vendor';
import { eq } from 'drizzle-orm';

// Helper to create a test vendor
const createTestVendor = async (): Promise<number> => {
  const testVendor: CreateVendorInput = {
    name: 'Original Vendor',
    service_type: 'catering',
    contact_person: 'John Doe',
    email: 'john@vendor.com',
    phone: '123-456-7890',
    address: '123 Main St',
    website: 'https://vendor.com',
    contract_amount: 5000.00,
    contract_date: new Date('2024-01-01'),
    service_date: new Date('2024-06-01'),
    payment_terms: '50% upfront, 50% on completion',
    notes: 'Original notes'
  };

  const result = await db.insert(vendorsTable)
    .values({
      ...testVendor,
      contract_amount: testVendor.contract_amount?.toString()
    })
    .returning()
    .execute();

  return result[0].id;
};

describe('updateVendor', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all vendor fields', async () => {
    const vendorId = await createTestVendor();

    const updateInput: UpdateVendorInput = {
      id: vendorId,
      name: 'Updated Vendor Name',
      service_type: 'photography',
      contact_person: 'Jane Smith',
      email: 'jane@newvendor.com',
      phone: '987-654-3210',
      address: '456 Oak Ave',
      website: 'https://newvendor.com',
      contract_amount: 7500.00,
      contract_date: new Date('2024-02-01'),
      service_date: new Date('2024-07-01'),
      payment_terms: '100% upfront',
      notes: 'Updated notes'
    };

    const result = await updateVendor(updateInput);

    // Verify returned data
    expect(result.id).toEqual(vendorId);
    expect(result.name).toEqual('Updated Vendor Name');
    expect(result.service_type).toEqual('photography');
    expect(result.contact_person).toEqual('Jane Smith');
    expect(result.email).toEqual('jane@newvendor.com');
    expect(result.phone).toEqual('987-654-3210');
    expect(result.address).toEqual('456 Oak Ave');
    expect(result.website).toEqual('https://newvendor.com');
    expect(result.contract_amount).toEqual(7500.00);
    expect(result.contract_date).toEqual(new Date('2024-02-01'));
    expect(result.service_date).toEqual(new Date('2024-07-01'));
    expect(result.payment_terms).toEqual('100% upfront');
    expect(result.notes).toEqual('Updated notes');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update partial vendor fields', async () => {
    const vendorId = await createTestVendor();

    const updateInput: UpdateVendorInput = {
      id: vendorId,
      name: 'Partially Updated Vendor',
      contract_amount: 6000.00
    };

    const result = await updateVendor(updateInput);

    // Verify updated fields
    expect(result.name).toEqual('Partially Updated Vendor');
    expect(result.contract_amount).toEqual(6000.00);

    // Verify unchanged fields remain the same
    expect(result.service_type).toEqual('catering');
    expect(result.contact_person).toEqual('John Doe');
    expect(result.email).toEqual('john@vendor.com');
    expect(result.phone).toEqual('123-456-7890');
    expect(result.address).toEqual('123 Main St');
    expect(result.website).toEqual('https://vendor.com');
    expect(result.payment_terms).toEqual('50% upfront, 50% on completion');
    expect(result.notes).toEqual('Original notes');
  });

  it('should save updates to database', async () => {
    const vendorId = await createTestVendor();

    const updateInput: UpdateVendorInput = {
      id: vendorId,
      name: 'Database Updated Vendor',
      service_type: 'flowers',
      contract_amount: 3000.00
    };

    await updateVendor(updateInput);

    // Query database directly to verify changes
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();

    expect(vendors).toHaveLength(1);
    expect(vendors[0].name).toEqual('Database Updated Vendor');
    expect(vendors[0].service_type).toEqual('flowers');
    expect(parseFloat(vendors[0].contract_amount!)).toEqual(3000.00);
    
    // Verify unchanged fields
    expect(vendors[0].contact_person).toEqual('John Doe');
    expect(vendors[0].email).toEqual('john@vendor.com');
  });

  it('should handle null values correctly', async () => {
    const vendorId = await createTestVendor();

    const updateInput: UpdateVendorInput = {
      id: vendorId,
      contact_person: null,
      email: null,
      phone: null,
      address: null,
      website: null,
      contract_amount: null,
      contract_date: null,
      service_date: null,
      payment_terms: null,
      notes: null
    };

    const result = await updateVendor(updateInput);

    // Verify null fields are set to null
    expect(result.contact_person).toBeNull();
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.address).toBeNull();
    expect(result.website).toBeNull();
    expect(result.contract_amount).toBeNull();
    expect(result.contract_date).toBeNull();
    expect(result.service_date).toBeNull();
    expect(result.payment_terms).toBeNull();
    expect(result.notes).toBeNull();

    // Verify required fields remain unchanged
    expect(result.name).toEqual('Original Vendor');
    expect(result.service_type).toEqual('catering');
  });

  it('should handle numeric conversion correctly', async () => {
    const vendorId = await createTestVendor();

    const updateInput: UpdateVendorInput = {
      id: vendorId,
      contract_amount: 1234.56
    };

    const result = await updateVendor(updateInput);

    // Verify numeric conversion works both ways
    expect(typeof result.contract_amount).toBe('number');
    expect(result.contract_amount).toEqual(1234.56);

    // Verify in database
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();

    expect(parseFloat(vendors[0].contract_amount!)).toEqual(1234.56);
  });

  it('should throw error for non-existent vendor', async () => {
    const updateInput: UpdateVendorInput = {
      id: 99999,
      name: 'Non-existent Vendor'
    };

    await expect(updateVendor(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should preserve created_at timestamp', async () => {
    const vendorId = await createTestVendor();
    
    // Get original created_at
    const originalVendor = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();

    const originalCreatedAt = originalVendor[0].created_at;

    // Update vendor
    const updateInput: UpdateVendorInput = {
      id: vendorId,
      name: 'Updated Name'
    };

    const result = await updateVendor(updateInput);

    // Verify created_at is preserved
    expect(result.created_at).toEqual(originalCreatedAt);
  });
});