import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type UpdateTaskInput, type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const updateTask = async (input: UpdateTaskInput): Promise<Task> => {
  try {
    // Build the update object with only provided fields
    const updateData: any = {};
    
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.priority !== undefined) updateData.priority = input.priority;
    if (input.due_date !== undefined) updateData.due_date = input.due_date;
    if (input.assigned_to !== undefined) updateData.assigned_to = input.assigned_to;
    if (input.vendor_id !== undefined) updateData.vendor_id = input.vendor_id;
    if (input.notes !== undefined) updateData.notes = input.notes;
    
    // Handle completed_date logic
    if (input.completed_date !== undefined) {
      updateData.completed_date = input.completed_date;
    } else if (input.status === 'completed') {
      // Auto-set completed_date when status changes to completed
      updateData.completed_date = new Date();
    }

    // Update the task record
    const result = await db.update(tasksTable)
      .set(updateData)
      .where(eq(tasksTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`Task with ID ${input.id} not found`);
    }

    // Return the updated task (no numeric conversions needed for tasks table)
    return result[0];
  } catch (error) {
    console.error('Task update failed:', error);
    throw error;
  }
};