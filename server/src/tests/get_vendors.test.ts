import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type CreateVendorInput } from '../schema';
import { getVendors, getVendorById } from '../handlers/get_vendors';
import { eq } from 'drizzle-orm';

// Test vendor data
const testVendor1: CreateVendorInput = {
  name: 'Elegant Venues',
  service_type: 'venue',
  contact_person: 'John Smith',
  email: 'john@elegantvenues.com',
  phone: '555-0123',
  address: '123 Wedding Way',
  website: 'https://www.elegantvenues.com',
  contract_amount: 5000.00,
  contract_date: new Date('2024-02-15'),
  service_date: new Date('2024-06-15'),
  payment_terms: 'Full payment due 30 days before event',
  notes: 'Premium venue with garden view'
};

const testVendor2: CreateVendorInput = {
  name: 'Delicious Catering',
  service_type: 'catering',
  contact_person: 'Jane Doe',
  email: 'jane@deliciouscatering.com',
  phone: '555-0456',
  address: '456 Food Street',
  website: 'https://www.deliciouscatering.com',
  contract_amount: 3500.50,
  contract_date: new Date('2024-03-01'),
  service_date: new Date('2024-06-15'),
  payment_terms: '50% deposit, balance due day of event',
  notes: 'Specializes in organic ingredients'
};

const testVendor3: CreateVendorInput = {
  name: 'Perfect Photos',
  service_type: 'photography',
  contact_person: 'Mike Johnson',
  email: 'mike@perfectphotos.com',
  phone: '555-0789',
  address: null,
  website: null,
  contract_amount: null,
  contract_date: null,
  service_date: new Date('2024-06-15'),
  payment_terms: null,
  notes: 'Recommended by friends'
};

describe('getVendors', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no vendors exist', async () => {
    const result = await getVendors();
    expect(result).toEqual([]);
  });

  it('should return all vendors when no filter is applied', async () => {
    // Create test vendors
    const vendor1 = await db.insert(vendorsTable)
      .values({
        ...testVendor1,
        contract_amount: testVendor1.contract_amount?.toString()
      })
      .returning()
      .execute();

    const vendor2 = await db.insert(vendorsTable)
      .values({
        ...testVendor2,
        contract_amount: testVendor2.contract_amount?.toString()
      })
      .returning()
      .execute();

    const result = await getVendors();

    expect(result).toHaveLength(2);
    expect(result[0].name).toEqual('Elegant Venues');
    expect(result[0].service_type).toEqual('venue');
    expect(result[0].contract_amount).toEqual(5000.00);
    expect(typeof result[0].contract_amount).toBe('number');
    expect(result[0].created_at).toBeInstanceOf(Date);

    expect(result[1].name).toEqual('Delicious Catering');
    expect(result[1].service_type).toEqual('catering');
    expect(result[1].contract_amount).toEqual(3500.50);
    expect(typeof result[1].contract_amount).toBe('number');
  });

  it('should filter vendors by service type', async () => {
    // Create test vendors with different service types
    await db.insert(vendorsTable)
      .values({
        ...testVendor1,
        contract_amount: testVendor1.contract_amount?.toString()
      })
      .execute();

    await db.insert(vendorsTable)
      .values({
        ...testVendor2,
        contract_amount: testVendor2.contract_amount?.toString()
      })
      .execute();

    await db.insert(vendorsTable)
      .values({
        ...testVendor3,
        contract_amount: testVendor3.contract_amount?.toString() || null
      })
      .execute();

    // Test filtering by venue service type
    const venueResults = await getVendors({ service_type: 'venue' });
    expect(venueResults).toHaveLength(1);
    expect(venueResults[0].name).toEqual('Elegant Venues');
    expect(venueResults[0].service_type).toEqual('venue');

    // Test filtering by catering service type
    const cateringResults = await getVendors({ service_type: 'catering' });
    expect(cateringResults).toHaveLength(1);
    expect(cateringResults[0].name).toEqual('Delicious Catering');
    expect(cateringResults[0].service_type).toEqual('catering');

    // Test filtering by photography service type
    const photographyResults = await getVendors({ service_type: 'photography' });
    expect(photographyResults).toHaveLength(1);
    expect(photographyResults[0].name).toEqual('Perfect Photos');
    expect(photographyResults[0].service_type).toEqual('photography');
  });

  it('should return empty array when no vendors match filter', async () => {
    // Create a venue vendor
    await db.insert(vendorsTable)
      .values({
        ...testVendor1,
        contract_amount: testVendor1.contract_amount?.toString()
      })
      .execute();

    // Search for DJ vendors (none exist)
    const result = await getVendors({ service_type: 'dj' });
    expect(result).toEqual([]);
  });

  it('should handle vendors with null contract amounts', async () => {
    await db.insert(vendorsTable)
      .values({
        ...testVendor3,
        contract_amount: null
      })
      .execute();

    const result = await getVendors();
    expect(result).toHaveLength(1);
    expect(result[0].contract_amount).toBeNull();
    expect(result[0].name).toEqual('Perfect Photos');
  });
});

describe('getVendorById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null when vendor does not exist', async () => {
    const result = await getVendorById(999);
    expect(result).toBeNull();
  });

  it('should return specific vendor by id', async () => {
    // Create test vendor
    const created = await db.insert(vendorsTable)
      .values({
        ...testVendor1,
        contract_amount: testVendor1.contract_amount?.toString()
      })
      .returning()
      .execute();

    const vendorId = created[0].id;
    const result = await getVendorById(vendorId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(vendorId);
    expect(result!.name).toEqual('Elegant Venues');
    expect(result!.service_type).toEqual('venue');
    expect(result!.contact_person).toEqual('John Smith');
    expect(result!.email).toEqual('john@elegantvenues.com');
    expect(result!.phone).toEqual('555-0123');
    expect(result!.address).toEqual('123 Wedding Way');
    expect(result!.website).toEqual('https://www.elegantvenues.com');
    expect(result!.contract_amount).toEqual(5000.00);
    expect(typeof result!.contract_amount).toBe('number');
    expect(result!.contract_date).toBeInstanceOf(Date);
    expect(result!.service_date).toBeInstanceOf(Date);
    expect(result!.payment_terms).toEqual('Full payment due 30 days before event');
    expect(result!.notes).toEqual('Premium venue with garden view');
    expect(result!.created_at).toBeInstanceOf(Date);
  });

  it('should return vendor with null contract amount correctly', async () => {
    // Create vendor with null contract amount
    const created = await db.insert(vendorsTable)
      .values({
        ...testVendor3,
        contract_amount: null
      })
      .returning()
      .execute();

    const vendorId = created[0].id;
    const result = await getVendorById(vendorId);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(vendorId);
    expect(result!.name).toEqual('Perfect Photos');
    expect(result!.contract_amount).toBeNull();
    expect(result!.website).toBeNull();
    expect(result!.address).toBeNull();
  });

  it('should save vendor data correctly to database', async () => {
    // Create vendor
    const created = await db.insert(vendorsTable)
      .values({
        ...testVendor2,
        contract_amount: testVendor2.contract_amount?.toString()
      })
      .returning()
      .execute();

    // Verify data was saved correctly by querying database directly
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, created[0].id))
      .execute();

    expect(vendors).toHaveLength(1);
    expect(vendors[0].name).toEqual('Delicious Catering');
    expect(vendors[0].service_type).toEqual('catering');
    expect(parseFloat(vendors[0].contract_amount!)).toEqual(3500.50);
    expect(vendors[0].created_at).toBeInstanceOf(Date);

    // Now test the handler returns the same data with proper conversion
    const result = await getVendorById(created[0].id);
    expect(result!.contract_amount).toEqual(3500.50);
    expect(typeof result!.contract_amount).toBe('number');
  });
});