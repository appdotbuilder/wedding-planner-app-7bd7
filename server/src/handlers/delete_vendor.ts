import { db } from '../db';
import { vendorsTable, expensesTable, tasksTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export const deleteVendor = async (id: number): Promise<void> => {
  try {
    // First, check if vendor exists
    const existingVendor = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, id))
      .execute();

    // If vendor doesn't exist, return gracefully (no-op)
    if (existingVendor.length === 0) {
      return;
    }

    // Check for related expenses
    const relatedExpenses = await db.select()
      .from(expensesTable)
      .where(eq(expensesTable.vendor_id, id))
      .execute();

    // Check for related tasks  
    const relatedTasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.vendor_id, id))
      .execute();

    // If there are related records, throw an error
    if (relatedExpenses.length > 0 || relatedTasks.length > 0) {
      throw new Error(`Cannot delete vendor: ${relatedExpenses.length} related expense(s) and ${relatedTasks.length} related task(s) exist`);
    }

    // Delete the vendor record if no related records exist
    await db.delete(vendorsTable)
      .where(eq(vendorsTable.id, id))
      .execute();
    
  } catch (error) {
    console.error('Vendor deletion failed:', error);
    throw error;
  }
};