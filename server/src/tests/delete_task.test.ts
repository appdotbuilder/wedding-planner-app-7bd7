import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, vendorsTable } from '../db/schema';
import { type CreateTaskInput } from '../schema';
import { deleteTask } from '../handlers/delete_task';
import { eq } from 'drizzle-orm';

// Test task input
const testTaskInput: CreateTaskInput = {
  title: 'Test Task',
  description: 'A task for testing deletion',
  status: 'pending',
  priority: 'medium',
  due_date: new Date('2024-12-31'),
  assigned_to: 'Test User',
  vendor_id: null,
  notes: 'Test notes'
};

describe('deleteTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing task', async () => {
    // Create a vendor first (required due to schema foreign key constraint)
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'catering',
        contact_person: 'John Doe',
        email: 'test@vendor.com',
        phone: '123-456-7890',
        address: '123 Test St',
        website: 'https://testvendor.com',
        contract_amount: '1000.00',
        contract_date: new Date('2024-01-01'),
        service_date: new Date('2024-06-15'),
        payment_terms: 'Net 30',
        notes: 'Test vendor notes'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create a task with vendor reference
    const result = await db.insert(tasksTable)
      .values({
        title: testTaskInput.title,
        description: testTaskInput.description,
        status: testTaskInput.status,
        priority: testTaskInput.priority,
        due_date: testTaskInput.due_date,
        assigned_to: testTaskInput.assigned_to,
        vendor_id: vendorId,
        notes: testTaskInput.notes
      })
      .returning()
      .execute();

    const taskId = result[0].id;

    // Verify task exists before deletion
    const tasksBefore = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasksBefore).toHaveLength(1);

    // Delete the task
    await deleteTask(taskId);

    // Verify task no longer exists
    const tasksAfter = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasksAfter).toHaveLength(0);
  });

  it('should handle deletion of non-existent task gracefully', async () => {
    // Try to delete a task that doesn't exist
    const nonExistentId = 999999;

    // This should not throw an error
    await expect(deleteTask(nonExistentId)).resolves.toBeUndefined();
  });

  it('should delete task with vendor reference', async () => {
    // Create a vendor first
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'catering',
        contact_person: 'John Doe',
        email: 'test@vendor.com',
        phone: '123-456-7890',
        address: '123 Test St',
        website: 'https://testvendor.com',
        contract_amount: '5000.00',
        contract_date: new Date('2024-01-01'),
        service_date: new Date('2024-06-15'),
        payment_terms: '50% upfront, 50% on completion',
        notes: 'Test vendor notes'
      })
      .returning()
      .execute();

    const vendorId = vendorResult[0].id;

    // Create a task with vendor reference
    const taskResult = await db.insert(tasksTable)
      .values({
        title: 'Task with Vendor',
        description: 'Task linked to vendor',
        status: 'pending',
        priority: 'high',
        due_date: new Date('2024-12-31'),
        assigned_to: 'Test User',
        vendor_id: vendorId,
        notes: 'Task with vendor reference'
      })
      .returning()
      .execute();

    const taskId = taskResult[0].id;

    // Verify task exists before deletion
    const tasksBefore = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasksBefore).toHaveLength(1);
    expect(tasksBefore[0].vendor_id).toEqual(vendorId);

    // Delete the task
    await deleteTask(taskId);

    // Verify task no longer exists
    const tasksAfter = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(tasksAfter).toHaveLength(0);

    // Verify vendor still exists (cascade should not affect vendor)
    const vendorsAfter = await db.select()
      .from(vendorsTable)
      .where(eq(vendorsTable.id, vendorId))
      .execute();

    expect(vendorsAfter).toHaveLength(1);
  });

  it('should delete multiple tasks independently', async () => {
    // Create vendors first (required due to schema foreign key constraint)
    const vendor1Result = await db.insert(vendorsTable)
      .values({
        name: 'Vendor 1',
        service_type: 'catering',
        contact_person: 'John Doe',
        email: 'vendor1@test.com',
        phone: '123-456-7890',
        address: '123 Test St',
        website: 'https://vendor1.com',
        contract_amount: '1000.00',
        contract_date: new Date('2024-01-01'),
        service_date: new Date('2024-06-15'),
        payment_terms: 'Net 30',
        notes: 'Vendor 1 notes'
      })
      .returning()
      .execute();

    const vendor2Result = await db.insert(vendorsTable)
      .values({
        name: 'Vendor 2',
        service_type: 'photography',
        contact_person: 'Jane Smith',
        email: 'vendor2@test.com',
        phone: '098-765-4321',
        address: '456 Photo Ave',
        website: 'https://vendor2.com',
        contract_amount: '2000.00',
        contract_date: new Date('2024-02-01'),
        service_date: new Date('2024-06-15'),
        payment_terms: 'Net 30',
        notes: 'Vendor 2 notes'
      })
      .returning()
      .execute();

    const vendor1Id = vendor1Result[0].id;
    const vendor2Id = vendor2Result[0].id;

    // Create multiple tasks with vendor references
    const task1Result = await db.insert(tasksTable)
      .values({
        title: 'Task 1',
        description: 'First task',
        status: 'pending',
        priority: 'medium',
        due_date: new Date('2024-12-31'),
        assigned_to: 'User 1',
        vendor_id: vendor1Id,
        notes: 'First task notes'
      })
      .returning()
      .execute();

    const task2Result = await db.insert(tasksTable)
      .values({
        title: 'Task 2',
        description: 'Second task',
        status: 'in_progress',
        priority: 'high',
        due_date: new Date('2024-11-30'),
        assigned_to: 'User 2',
        vendor_id: vendor2Id,
        notes: 'Second task notes'
      })
      .returning()
      .execute();

    const task1Id = task1Result[0].id;
    const task2Id = task2Result[0].id;

    // Verify both tasks exist
    const allTasks = await db.select()
      .from(tasksTable)
      .execute();

    expect(allTasks.length).toBeGreaterThanOrEqual(2);

    // Delete first task
    await deleteTask(task1Id);

    // Verify first task is deleted, second still exists
    const task1After = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, task1Id))
      .execute();

    const task2After = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, task2Id))
      .execute();

    expect(task1After).toHaveLength(0);
    expect(task2After).toHaveLength(1);
    expect(task2After[0].title).toEqual('Task 2');
  });
});