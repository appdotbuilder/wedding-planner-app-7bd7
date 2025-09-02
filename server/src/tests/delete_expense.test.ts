import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { expensesTable, vendorsTable } from '../db/schema';
import { deleteExpense } from '../handlers/delete_expense';
import { eq } from 'drizzle-orm';

describe('deleteExpense', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing expense', async () => {
    // Create test vendor first (for foreign key reference)
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'catering',
        email: 'vendor@test.com',
        phone: '123-456-7890'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create test expense
    const expenseResult = await db.insert(expensesTable)
      .values({
        category: 'catering',
        description: 'Wedding reception catering',
        budgeted_amount: '5000.00',
        actual_amount: '4800.00',
        vendor_id: vendorId,
        notes: 'Main course and appetizers'
      })
      .returning()
      .execute();

    const expenseId = expenseResult[0].id;

    // Verify expense exists before deletion
    const expensesBeforeDelete = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expensesBeforeDelete).toHaveLength(1);

    // Delete the expense
    await deleteExpense(expenseId);

    // Verify expense was deleted
    const expensesAfterDelete = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expensesAfterDelete).toHaveLength(0);
  });

  it('should handle deletion of non-existent expense gracefully', async () => {
    const nonExistentId = 99999;

    // Verify expense doesn't exist
    const expensesBefore = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, nonExistentId))
      .execute();
    expect(expensesBefore).toHaveLength(0);

    // Delete operation should complete without error
    await expect(deleteExpense(nonExistentId)).resolves.toBeUndefined();

    // Verify no expenses were affected
    const allExpenses = await db.select()
      .from(expensesTable)
      .execute();
    expect(allExpenses).toHaveLength(0);
  });

  it('should delete expense without affecting other expenses', async () => {
    // Create test vendor for foreign key reference
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Event Services',
        service_type: 'venue',
        email: 'events@test.com',
        phone: '555-0100'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create two test expenses
    const expense1Result = await db.insert(expensesTable)
      .values({
        category: 'venue',
        description: 'Reception hall rental',
        budgeted_amount: '3000.00',
        actual_amount: '3200.00',
        vendor_id: vendorId
      })
      .returning()
      .execute();

    const expense2Result = await db.insert(expensesTable)
      .values({
        category: 'flowers',
        description: 'Bridal bouquet and centerpieces',
        budgeted_amount: '800.00',
        actual_amount: null,
        vendor_id: vendorId
      })
      .returning()
      .execute();

    const expense1Id = expense1Result[0].id;
    const expense2Id = expense2Result[0].id;

    // Verify both expenses exist
    const allExpensesBefore = await db.select()
      .from(expensesTable)
      .execute();
    expect(allExpensesBefore).toHaveLength(2);

    // Delete only the first expense
    await deleteExpense(expense1Id);

    // Verify only one expense remains
    const allExpensesAfter = await db.select()
      .from(expensesTable)
      .execute();
    expect(allExpensesAfter).toHaveLength(1);
    expect(allExpensesAfter[0].id).toBe(expense2Id);
    expect(allExpensesAfter[0].description).toBe('Bridal bouquet and centerpieces');
  });

  it('should delete expense with vendor reference correctly', async () => {
    // Create test vendor
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Photography Studio',
        service_type: 'photography',
        contact_person: 'John Photographer',
        email: 'john@photostudio.com',
        phone: '555-0123'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create expense linked to vendor
    const expenseResult = await db.insert(expensesTable)
      .values({
        category: 'photography',
        description: 'Wedding photography package',
        budgeted_amount: '2500.00',
        actual_amount: '2400.00',
        vendor_id: vendorId,
        notes: 'Includes engagement photos'
      })
      .returning()
      .execute();

    const expenseId = expenseResult[0].id;

    // Delete the expense
    await deleteExpense(expenseId);

    // Verify expense was deleted
    const expenses = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.id, expenseId))
      .execute();
    expect(expenses).toHaveLength(0);

    // Verify vendor still exists (should not cascade delete)
    const vendors = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();
    expect(vendors).toHaveLength(1);
    expect(vendors[0].name).toBe('Photography Studio');
  });

  it('should handle deletion with various expense categories', async () => {
    // Create test vendor for foreign key reference
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Multi Service Vendor',
        service_type: 'other',
        email: 'multi@services.com',
        phone: '555-0200'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create expenses with different categories
    const expenseCategories = ['venue', 'catering', 'photography', 'flowers', 'music'];
    const createdExpenses = [];

    for (const category of expenseCategories) {
      const result = await db.insert(expensesTable)
        .values({
          category: category as any,
          description: `${category} expense`,
          budgeted_amount: '1000.00',
          actual_amount: '950.00',
          vendor_id: vendorId
        })
        .returning()
        .execute();
      
      createdExpenses.push(result[0]);
    }

    // Verify all expenses were created
    const allExpensesBefore = await db.select()
      .from(expensesTable)
      .execute();
    expect(allExpensesBefore).toHaveLength(5);

    // Delete the photography expense
    const photographyExpense = createdExpenses.find(e => e.category === 'photography');
    await deleteExpense(photographyExpense!.id);

    // Verify only photography expense was deleted
    const allExpensesAfter = await db.select()
      .from(expensesTable)
      .execute();
    expect(allExpensesAfter).toHaveLength(4);

    const remainingCategories = allExpensesAfter.map(e => e.category);
    expect(remainingCategories).not.toContain('photography');
    expect(remainingCategories).toContain('venue');
    expect(remainingCategories).toContain('catering');
    expect(remainingCategories).toContain('flowers');
    expect(remainingCategories).toContain('music');
  });
});