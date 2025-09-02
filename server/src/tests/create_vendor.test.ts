import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { vendorsTable } from '../db/schema';
import { type CreateVendorInput } from '../schema';
import { createVendor } from '../handlers/create_vendor';
import { eq } from 'drizzle-orm';

// Simple test input with all required fields
const testInput: CreateVendorInput = {
  name: 'Test Venue',
  service_type: 'venue',
  contact_person: 'John Doe',
  email: 'john@venue.com',
  phone: '+1-555-0123',
  address: '123 Main St, City, State',
  website: 'https://venue.com',
  contract_amount: 5000.50,
  contract_date: new Date('2024-03-15'),
  service_date: new Date('2024-06-20'),
  payment_terms: '50% deposit, 50% on service date',
  notes: 'Premium wedding venue with garden'
};

// Minimal test input with only required fields
const minimalInput: CreateVendorInput = {
  name: 'Simple Vendor',
  service_type: 'catering',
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

describe('createVendor', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a vendor with all fields', async () => {
    const result = await createVendor(testInput);

    // Basic field validation
    expect(result.name).toEqual('Test Venue');
    expect(result.service_type).toEqual('venue');
    expect(result.contact_person).toEqual('John Doe');
    expect(result.email).toEqual('john@venue.com');
    expect(result.phone).toEqual('+1-555-0123');
    expect(result.address).toEqual('123 Main St, City, State');
    expect(result.website).toEqual('https://venue.com');
    expect(result.contract_amount).toEqual(5000.50);
    expect(typeof result.contract_amount).toBe('number'); // Verify numeric conversion
    expect(result.contract_date).toEqual(new Date('2024-03-15'));
    expect(result.service_date).toEqual(new Date('2024-06-20'));
    expect(result.payment_terms).toEqual('50% deposit, 50% on service date');
    expect(result.notes).toEqual('Premium wedding venue with garden');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a vendor with minimal fields', async () => {
    const result = await createVendor(minimalInput);

    // Basic field validation
    expect(result.name).toEqual('Simple Vendor');
    expect(result.service_type).toEqual('catering');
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
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save vendor to database', async () => {
    const result = await createVendor(testInput);

    // Query using proper drizzle syntax
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, result.id))
      .execute();

    expect(vendors).toHaveLength(1);
    expect(vendors[0].name).toEqual('Test Venue');
    expect(vendors[0].service_type).toEqual('venue');
    expect(vendors[0].contact_person).toEqual('John Doe');
    expect(vendors[0].email).toEqual('john@venue.com');
    expect(parseFloat(vendors[0].contract_amount!)).toEqual(5000.50); // Verify numeric storage
    expect(vendors[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle different service types', async () => {
    const photographyInput: CreateVendorInput = {
      ...minimalInput,
      name: 'Photo Studio',
      service_type: 'photography'
    };

    const result = await createVendor(photographyInput);

    expect(result.name).toEqual('Photo Studio');
    expect(result.service_type).toEqual('photography');
  });

  it('should handle zero contract amount', async () => {
    const zeroAmountInput: CreateVendorInput = {
      ...minimalInput,
      name: 'Free Service',
      contract_amount: 0
    };

    const result = await createVendor(zeroAmountInput);

    expect(result.contract_amount).toEqual(0);
    expect(typeof result.contract_amount).toBe('number');
  });

  it('should handle decimal contract amounts correctly', async () => {
    const decimalInput: CreateVendorInput = {
      ...minimalInput,
      name: 'Decimal Vendor',
      contract_amount: 1234.99
    };

    const result = await createVendor(decimalInput);

    expect(result.contract_amount).toEqual(1234.99);
    expect(typeof result.contract_amount).toBe('number');

    // Verify in database
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, result.id))
      .execute();

    expect(parseFloat(vendors[0].contract_amount!)).toEqual(1234.99);
  });
});