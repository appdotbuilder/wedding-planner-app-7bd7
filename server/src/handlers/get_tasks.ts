import { db } from '../db';
import { tasksTable } from '../db/schema';
import { type Task, type TaskQuery } from '../schema';
import { eq, and, type SQL } from 'drizzle-orm';

export const getTasks = async (query?: TaskQuery): Promise<Task[]> => {
  try {
    // Build conditions array for filtering
    const conditions: SQL<unknown>[] = [];

    if (query?.status) {
      conditions.push(eq(tasksTable.status, query.status));
    }

    if (query?.priority) {
      conditions.push(eq(tasksTable.priority, query.priority));
    }

    // Build query with or without filters
    const results = conditions.length > 0
      ? await db.select()
          .from(tasksTable)
          .where(conditions.length === 1 ? conditions[0] : and(...conditions))
          .execute()
      : await db.select()
          .from(tasksTable)
          .execute();

    // Return tasks with proper typing (no numeric conversions needed)
    return results;
  } catch (error) {
    console.error('Failed to fetch tasks:', error);
    throw error;
  }
};

export const getTaskById = async (id: number): Promise<Task | null> => {
  try {
    const results = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const task = results[0];
    
    // Return task with proper typing (no numeric conversions needed)
    return {
      ...task,
    };
  } catch (error) {
    console.error('Failed to fetch task by ID:', error);
    throw error;
  }
};

export const getTasksByVendor = async (vendorId: number): Promise<Task[]> => {
  try {
    const results = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.vendor_id, vendorId))
      .execute();

    // Convert and return tasks (no numeric conversions needed)
    return results.map(task => ({
      ...task,
    }));
  } catch (error) {
    console.error('Failed to fetch tasks by vendor:', error);
    throw error;
  }
};