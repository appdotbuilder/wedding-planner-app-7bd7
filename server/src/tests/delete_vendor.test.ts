import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { vendorsTable, expensesTable, tasksTable } from '../db/schema';
import { type CreateVendorInput, type CreateExpenseInput, type CreateTaskInput } from '../schema';
import { deleteVendor } from '../handlers/delete_vendor';
import { eq } from 'drizzle-orm';

// Test vendor input
const testVendorInput: CreateVendorInput = {
  name: 'Test Photographer',
  service_type: 'photography',
  contact_person: 'John Smith',
  email: 'john@testphoto.com',
  phone: '555-0123',
  address: '123 Photo St',
  website: 'https://testphoto.com',
  contract_amount: 2500.00,
  contract_date: new Date('2024-06-01'),
  service_date: new Date('2024-12-15'),
  payment_terms: 'Net 30',
  notes: 'Specializes in outdoor weddings'
};

// Helper function to create a vendor
const createTestVendor = async (): Promise<number> => {
  const result = await db.insert(vendorsTable)
    .values({
      ...testVendorInput,
      contract_amount: testVendorInput.contract_amount?.toString()
    })
    .returning()
    .execute();
  
  return result[0].id;
};

// Helper function to create an expense linked to a vendor
const createTestExpense = async (vendorId: number): Promise<number> => {
  const expenseInput: CreateExpenseInput = {
    category: 'photography',
    description: 'Wedding photography package',
    budgeted_amount: 2500.00,
    actual_amount: 2500.00,
    vendor_id: vendorId,
    due_date: new Date('2024-11-01'),
    paid_date: null,
    notes: 'Full package with engagement photos'
  };

  const result = await db.insert(expensesTable)
    .values({
      ...expenseInput,
      budgeted_amount: expenseInput.budgeted_amount.toString(),
      actual_amount: expenseInput.actual_amount?.toString(),
      vendor_id: vendorId
    })
    .returning()
    .execute();
  
  return result[0].id;
};

// Helper function to create a task linked to a vendor
const createTestTask = async (vendorId: number): Promise<number> => {
  const taskInput: CreateTaskInput = {
    title: 'Schedule engagement shoot',
    description: 'Coordinate timing and location',
    status: 'pending',
    priority: 'medium',
    due_date: new Date('2024-10-01'),
    assigned_to: 'Wedding Planner',
    vendor_id: vendorId,
    notes: 'Need to confirm outdoor location'
  };

  const result = await db.insert(tasksTable)
    .values({
      ...taskInput,
      vendor_id: vendorId
    })
    .returning()
    .execute();
  
  return result[0].id;
};

describe('deleteVendor', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing vendor with no related records', async () => {
    const vendorId = await createTestVendor();

    // Verify vendor exists before deletion
    const vendorsBefore = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendorsBefore).toHaveLength(1);

    // Delete the vendor
    await deleteVendor(vendorId);

    // Verify vendor is deleted
    const vendorsAfter = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendorsAfter).toHaveLength(0);
  });

  it('should handle deletion of non-existent vendor gracefully', async () => {
    const nonExistentId = 99999;

    // Should not throw an error
    await expect(deleteVendor(nonExistentId)).resolves.toBeUndefined();

    // Verify no vendors exist with this ID
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, nonExistentId))
      .execute();
    expect(vendors).toHaveLength(0);
  });

  it('should prevent deletion when related expenses exist', async () => {
    const vendorId = await createTestVendor();
    const expenseId = await createTestExpense(vendorId);

    // Verify expense is linked to vendor
    const expensesBefore = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expensesBefore).toHaveLength(1);
    expect(expensesBefore[0].vendor_id).toBe(vendorId);

    // Attempt to delete the vendor should fail
    await expect(deleteVendor(vendorId)).rejects.toThrow(/Cannot delete vendor.*1 related expense/i);

    // Verify vendor still exists
    const vendorsAfter = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendorsAfter).toHaveLength(1);

    // Verify expense still exists
    const expensesAfter = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expensesAfter).toHaveLength(1);
    expect(expensesAfter[0].vendor_id).toBe(vendorId);
  });

  it('should prevent deletion when related tasks exist', async () => {
    const vendorId = await createTestVendor();
    const taskId = await createTestTask(vendorId);

    // Verify task is linked to vendor
    const tasksBefore = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();
    expect(tasksBefore).toHaveLength(1);
    expect(tasksBefore[0].vendor_id).toBe(vendorId);

    // Attempt to delete the vendor should fail
    await expect(deleteVendor(vendorId)).rejects.toThrow(/Cannot delete vendor.*1 related task/i);

    // Verify vendor still exists
    const vendorsAfter = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendorsAfter).toHaveLength(1);

    // Verify task still exists
    const tasksAfter = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();
    expect(tasksAfter).toHaveLength(1);
    expect(tasksAfter[0].vendor_id).toBe(vendorId);
  });

  it('should delete multiple vendors independently when no related records exist', async () => {
    // Create two vendors
    const vendor1Id = await createTestVendor();
    const vendor2Input: CreateVendorInput = {
      ...testVendorInput,
      name: 'Test Caterer',
      service_type: 'catering',
      email: 'contact@testcatering.com'
    };
    
    const vendor2Result = await db.insert(vendorsTable)
      .values({
        ...vendor2Input,
        contract_amount: vendor2Input.contract_amount?.toString()
      })
      .returning()
      .execute();
    const vendor2Id = vendor2Result[0].id;

    // Delete first vendor
    await deleteVendor(vendor1Id);

    // Verify first vendor is deleted, second still exists
    const vendor1After = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendor1Id))
      .execute();
    expect(vendor1After).toHaveLength(0);

    const vendor2After = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendor2Id))
      .execute();
    expect(vendor2After).toHaveLength(1);
    expect(vendor2After[0].name).toBe('Test Caterer');
  });

  it('should prevent deletion when both expenses and tasks are linked', async () => {
    const vendorId = await createTestVendor();
    const expenseId = await createTestExpense(vendorId);
    const taskId = await createTestTask(vendorId);

    // Attempt to delete the vendor should fail
    await expect(deleteVendor(vendorId)).rejects.toThrow(/Cannot delete vendor.*1 related expense.*1 related task/i);

    // Verify vendor still exists
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendors).toHaveLength(1);

    // Verify both expense and task still exist
    const expenses = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expenses).toHaveLength(1);
    expect(expenses[0].vendor_id).toBe(vendorId);

    const tasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();
    expect(tasks).toHaveLength(1);
    expect(tasks[0].vendor_id).toBe(vendorId);
  });
});