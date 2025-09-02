import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { type CreateExpenseInput } from '../schema';
import { createExpense } from '../handlers/create_expense';
import { eq } from 'drizzle-orm';

describe('createExpense', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create expense with valid vendor_id', async () => {
    // First create a vendor
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Grand Ballroom',
        service_type: 'venue',
        contact_person: 'Jane Smith',
        email: 'jane@grandballroom.com',
        phone: '555-0123'
      })
      .returning()
      .execute();

    const testInput: CreateExpenseInput = {
      category: 'venue',
      description: 'Wedding venue rental',
      budgeted_amount: 5000.00,
      actual_amount: 4800.50,
      vendor_id: vendor[0].id,
      due_date: new Date('2024-06-01'),
      paid_date: new Date('2024-05-15'),
      notes: 'Paid in full, includes tables and chairs'
    };

    const result = await createExpense(testInput);

    // Basic field validation
    expect(result.category).toEqual('venue');
    expect(result.description).toEqual('Wedding venue rental');
    expect(result.budgeted_amount).toEqual(5000.00);
    expect(typeof result.budgeted_amount).toEqual('number');
    expect(result.actual_amount).toEqual(4800.50);
    expect(typeof result.actual_amount).toEqual('number');
    expect(result.vendor_id).toEqual(vendor[0].id);
    expect(result.due_date).toEqual(new Date('2024-06-01'));
    expect(result.paid_date).toEqual(new Date('2024-05-15'));
    expect(result.notes).toEqual('Paid in full, includes tables and chairs');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create expense with minimal fields', async () => {
    // First create a vendor
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Flower Shop',
        service_type: 'flowers'
      })
      .returning()
      .execute();

    const minimalInput: CreateExpenseInput = {
      category: 'flowers',
      description: 'Bridal bouquet',
      budgeted_amount: 150.00,
      actual_amount: null,
      vendor_id: vendor[0].id,
      due_date: null,
      paid_date: null,
      notes: null
    };

    const result = await createExpense(minimalInput);

    expect(result.category).toEqual('flowers');
    expect(result.description).toEqual('Bridal bouquet');
    expect(result.budgeted_amount).toEqual(150.00);
    expect(typeof result.budgeted_amount).toEqual('number');
    expect(result.actual_amount).toBeNull();
    expect(result.vendor_id).toEqual(vendor[0].id);
    expect(result.due_date).toBeNull();
    expect(result.paid_date).toBeNull();
    expect(result.notes).toBeNull();
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save expense to database', async () => {
    // First create a vendor
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'catering'
      })
      .returning()
      .execute();

    const testInput: CreateExpenseInput = {
      category: 'catering',
      description: 'Wedding dinner',
      budgeted_amount: 3000.00,
      actual_amount: 2850.75,
      vendor_id: vendor[0].id,
      due_date: new Date('2024-07-01'),
      paid_date: null,
      notes: 'Per person cost calculated'
    };

    const result = await createExpense(testInput);

    // Query using proper drizzle syntax
    const expenses = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, result.id))
      .execute();

    expect(expenses).toHaveLength(1);
    expect(expenses[0].category).toEqual('catering');
    expect(expenses[0].description).toEqual('Wedding dinner');
    expect(parseFloat(expenses[0].budgeted_amount)).toEqual(3000.00);
    expect(parseFloat(expenses[0].actual_amount!)).toEqual(2850.75);
    expect(expenses[0].due_date).toEqual(new Date('2024-07-01'));
    expect(expenses[0].paid_date).toBeNull();
    expect(expenses[0].notes).toEqual('Per person cost calculated');
    expect(expenses[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent vendor_id', async () => {
    const inputWithInvalidVendor: CreateExpenseInput = {
      category: 'venue',
      description: 'Test expense',
      budgeted_amount: 1000.00,
      actual_amount: null,
      vendor_id: 999, // Non-existent vendor ID
      due_date: null,
      paid_date: null,
      notes: null
    };

    await expect(createExpense(inputWithInvalidVendor)).rejects.toThrow(/vendor with id 999 does not exist/i);
  });

  it('should handle zero budgeted amount', async () => {
    // First create a vendor
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Free Service',
        service_type: 'other'
      })
      .returning()
      .execute();

    const inputWithZeroBudget: CreateExpenseInput = {
      category: 'other',
      description: 'Donated service',
      budgeted_amount: 0.00,
      actual_amount: null,
      vendor_id: vendor[0].id,
      due_date: null,
      paid_date: null,
      notes: null
    };

    const result = await createExpense(inputWithZeroBudget);

    expect(result.budgeted_amount).toEqual(0.00);
    expect(typeof result.budgeted_amount).toEqual('number');
  });

  it('should handle large monetary amounts', async () => {
    // First create a vendor
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Luxury Services',
        service_type: 'venue'
      })
      .returning()
      .execute();

    const inputWithLargeAmount: CreateExpenseInput = {
      category: 'venue',
      description: 'Premium venue rental',
      budgeted_amount: 99999.99,
      actual_amount: 88888.88,
      vendor_id: vendor[0].id,
      due_date: null,
      paid_date: null,
      notes: null
    };

    const result = await createExpense(inputWithLargeAmount);

    expect(result.budgeted_amount).toEqual(99999.99);
    expect(result.actual_amount).toEqual(88888.88);
    expect(typeof result.budgeted_amount).toEqual('number');
    expect(typeof result.actual_amount).toEqual('number');
  });

  it('should handle all expense categories', async () => {
    const categories: Array<CreateExpenseInput['category']> = [
      'venue', 'catering', 'photography', 'flowers', 'music', 'attire', 
      'transportation', 'decorations', 'invitations', 'rings', 'honeymoon', 'other'
    ];

    for (const category of categories) {
      // Create a vendor for each category
      const vendor = await db.insert(vendorsTable)
        .values({
          name: `${category} vendor`,
          service_type: category === 'attire' || category === 'decorations' || category === 'invitations' || category === 'rings' || category === 'honeymoon' ? 'other' : category as any
        })
        .returning()
        .execute();

      const categoryInput: CreateExpenseInput = {
        category: category,
        description: `Test ${category} expense`,
        budgeted_amount: 500.00,
        actual_amount: null,
        vendor_id: vendor[0].id,
        due_date: null,
        paid_date: null,
        notes: null
      };

      const result = await createExpense(categoryInput);
      expect(result.category).toEqual(category);
      expect(result.description).toEqual(`Test ${category} expense`);
    }
  });
});