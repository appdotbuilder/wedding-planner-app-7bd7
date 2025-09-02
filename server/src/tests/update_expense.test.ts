import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { type UpdateExpenseInput } from '../schema';
import { updateExpense } from '../handlers/update_expense';
import { eq } from 'drizzle-orm';

describe('updateExpense', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper to create a test vendor
  const createTestVendor = async () => {
    const result = await db.insert(vendorsTable)
      .values({
        name: 'Test Venue',
        service_type: 'venue',
        contact_person: 'John Smith',
        email: 'john@testvenue.com',
        phone: '+1234567890',
        contract_amount: '5000.00'
      })
      .returning()
      .execute();
    return result[0];
  };

  // Helper to create a test expense - vendor_id is required due to schema
  const createTestExpense = async () => {
    const vendor = await createTestVendor();
    const result = await db.insert(expensesTable)
      .values({
        category: 'venue',
        description: 'Wedding reception venue',
        budgeted_amount: '3000.00',
        actual_amount: '2800.00',
        vendor_id: vendor.id,
        due_date: new Date('2024-06-01'),
        paid_date: new Date('2024-05-15'),
        notes: 'Initial booking'
      })
      .returning()
      .execute();
    return { expense: result[0], vendor };
  };

  it('should update all fields of an expense', async () => {
    const { expense } = await createTestExpense();
    const newVendor = await createTestVendor();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      category: 'catering',
      description: 'Updated catering service',
      budgeted_amount: 4000,
      actual_amount: 3800,
      vendor_id: newVendor.id,
      due_date: new Date('2024-07-01'),
      paid_date: new Date('2024-06-20'),
      notes: 'Updated booking details'
    };

    const result = await updateExpense(updateInput);

    expect(result.id).toEqual(expense.id);
    expect(result.category).toEqual('catering');
    expect(result.description).toEqual('Updated catering service');
    expect(result.budgeted_amount).toEqual(4000);
    expect(result.actual_amount).toEqual(3800);
    expect(result.vendor_id).toEqual(newVendor.id);
    expect(result.due_date).toEqual(new Date('2024-07-01'));
    expect(result.paid_date).toEqual(new Date('2024-06-20'));
    expect(result.notes).toEqual('Updated booking details');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update only specified fields', async () => {
    const { expense, vendor } = await createTestExpense();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      description: 'Partially updated description',
      budgeted_amount: 3500
    };

    const result = await updateExpense(updateInput);

    expect(result.id).toEqual(expense.id);
    expect(result.category).toEqual('venue'); // Unchanged
    expect(result.description).toEqual('Partially updated description'); // Updated
    expect(result.budgeted_amount).toEqual(3500); // Updated
    expect(result.actual_amount).toEqual(2800); // Unchanged
    expect(result.vendor_id).toEqual(vendor.id); // Unchanged
    expect(result.due_date).toEqual(new Date('2024-06-01')); // Unchanged
    expect(result.paid_date).toEqual(new Date('2024-05-15')); // Unchanged
    expect(result.notes).toEqual('Initial booking'); // Unchanged
  });

  it('should set nullable fields to null when explicitly provided', async () => {
    const { expense } = await createTestExpense();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      actual_amount: null,
      due_date: null,
      paid_date: null,
      notes: null
    };

    const result = await updateExpense(updateInput);

    expect(result.id).toEqual(expense.id);
    expect(result.actual_amount).toBeNull();
    expect(result.due_date).toBeNull();
    expect(result.paid_date).toBeNull();
    expect(result.notes).toBeNull();
    // Non-nullable fields should remain unchanged
    expect(result.category).toEqual('venue');
    expect(result.description).toEqual('Wedding reception venue');
    expect(result.budgeted_amount).toEqual(3000);
    expect(result.vendor_id).toBeDefined(); // Still has original vendor
  });

  it('should persist changes to database', async () => {
    const { expense } = await createTestExpense();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      category: 'flowers',
      description: 'Beautiful wedding flowers',
      budgeted_amount: 1200
    };

    await updateExpense(updateInput);

    // Verify changes are persisted in database
    const dbExpenses = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expense.id))
      .execute();

    expect(dbExpenses).toHaveLength(1);
    const dbExpense = dbExpenses[0];
    expect(dbExpense.category).toEqual('flowers');
    expect(dbExpense.description).toEqual('Beautiful wedding flowers');
    expect(parseFloat(dbExpense.budgeted_amount)).toEqual(1200);
  });

  it('should handle numeric conversions correctly', async () => {
    const { expense } = await createTestExpense();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      budgeted_amount: 2500.50,
      actual_amount: 2450.75
    };

    const result = await updateExpense(updateInput);

    expect(typeof result.budgeted_amount).toBe('number');
    expect(typeof result.actual_amount).toBe('number');
    expect(result.budgeted_amount).toEqual(2500.50);
    expect(result.actual_amount).toEqual(2450.75);

    // Verify in database
    const dbExpense = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expense.id))
      .execute();

    expect(parseFloat(dbExpense[0].budgeted_amount)).toEqual(2500.50);
    expect(parseFloat(dbExpense[0].actual_amount!)).toEqual(2450.75);
  });

  it('should throw error for non-existent expense', async () => {
    const updateInput: UpdateExpenseInput = {
      id: 99999,
      description: 'This should fail'
    };

    await expect(updateExpense(updateInput)).rejects.toThrow(/not found/i);
  });

  it('should handle foreign key constraints correctly', async () => {
    const { expense } = await createTestExpense();
    const newVendor = await createTestVendor();

    // Update with valid vendor_id should work
    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      vendor_id: newVendor.id
    };

    const result = await updateExpense(updateInput);
    expect(result.vendor_id).toEqual(newVendor.id);

    // Update with invalid vendor_id should fail
    const invalidUpdateInput: UpdateExpenseInput = {
      id: expense.id,
      vendor_id: 99999
    };

    await expect(updateExpense(invalidUpdateInput)).rejects.toThrow();
  });

  it('should preserve created_at timestamp', async () => {
    const { expense } = await createTestExpense();
    const originalCreatedAt = expense.created_at;

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      description: 'Updated description'
    };

    const result = await updateExpense(updateInput);

    expect(result.created_at).toEqual(originalCreatedAt);
  });

  it('should handle zero values correctly', async () => {
    const { expense } = await createTestExpense();

    const updateInput: UpdateExpenseInput = {
      id: expense.id,
      budgeted_amount: 0,
      actual_amount: 0
    };

    const result = await updateExpense(updateInput);

    expect(result.budgeted_amount).toEqual(0);
    expect(result.actual_amount).toEqual(0);
    expect(typeof result.budgeted_amount).toBe('number');
    expect(typeof result.actual_amount).toBe('number');

    // Verify in database that zero values are stored correctly
    const dbExpense = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expense.id))
      .execute();

    expect(parseFloat(dbExpense[0].budgeted_amount)).toEqual(0);
    expect(parseFloat(dbExpense[0].actual_amount!)).toEqual(0);
  });
});