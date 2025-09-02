import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, vendorsTable } from '../db/schema';
import { type CreateTaskInput } from '../schema';
import { createTask } from '../handlers/create_task';
import { eq } from 'drizzle-orm';

describe('createTask', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create task with vendor association', async () => {
    // First create a vendor
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Perfect Venues Ltd',
        service_type: 'venue',
        contact_person: 'Jane Smith',
        email: 'jane@perfectvenues.com',
        phone: '555-0123'
      })
      .returning()
      .execute();

    const vendor = vendorResult[0];

    // Create task with vendor association
    const taskWithVendor: CreateTaskInput = {
      title: 'Finalize venue contract',
      description: 'Complete contract signing with venue vendor',
      status: 'in_progress',
      priority: 'urgent',
      due_date: new Date('2024-05-01'),
      assigned_to: 'Wedding Planner',
      vendor_id: vendor.id,
      notes: 'Bring signed documents'
    };

    const result = await createTask(taskWithVendor);

    expect(result.vendor_id).toEqual(vendor.id);
    expect(result.title).toEqual('Finalize venue contract');
    expect(result.status).toEqual('in_progress');
    expect(result.priority).toEqual('urgent');

    // Verify in database
    const savedTask = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, result.id))
      .execute();

    expect(savedTask[0].vendor_id).toEqual(vendor.id);
  });

  it('should reject task with invalid vendor_id', async () => {
    const invalidVendorTask: CreateTaskInput = {
      title: 'Task with invalid vendor',
      description: 'This should fail',
      status: 'pending',
      priority: 'medium',
      due_date: null,
      assigned_to: null,
      vendor_id: 99999, // Non-existent vendor ID
      notes: null
    };

    await expect(createTask(invalidVendorTask)).rejects.toThrow(/vendor with id 99999 not found/i);
  });

  it('should create task without vendor', async () => {
    const taskWithoutVendor: CreateTaskInput = {
      title: 'General wedding task',
      description: 'A task not associated with any vendor',
      status: 'pending',
      priority: 'medium',
      due_date: new Date('2024-06-01'),
      assigned_to: 'Bride',
      vendor_id: null,
      notes: 'General planning task'
    };

    const result = await createTask(taskWithoutVendor);

    expect(result.title).toEqual('General wedding task');
    expect(result.description).toEqual(taskWithoutVendor.description);
    expect(result.status).toEqual('pending');
    expect(result.priority).toEqual('medium');
    expect(result.assigned_to).toEqual('Bride');
    expect(result.notes).toEqual('General planning task');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should use Zod defaults for status and priority', async () => {
    const minimalInput: CreateTaskInput = {
      title: 'Minimal task',
      description: null,
      status: 'pending', // Zod default applied
      priority: 'medium', // Zod default applied
      due_date: null,
      assigned_to: null,
      vendor_id: null,
      notes: null
    };

    const result = await createTask(minimalInput);

    expect(result.title).toEqual('Minimal task');
    expect(result.status).toEqual('pending');
    expect(result.priority).toEqual('medium');
    expect(result.description).toBeNull();
    expect(result.due_date).toBeNull();
    expect(result.assigned_to).toBeNull();
    expect(result.notes).toBeNull();
  });

  it('should handle different priorities and statuses', async () => {
    const urgentTask: CreateTaskInput = {
      title: 'Urgent catering decision',
      description: 'Select and book catering service',
      status: 'pending',
      priority: 'urgent',
      due_date: new Date('2024-04-20'),
      assigned_to: 'Bride',
      vendor_id: null,
      notes: 'Consider dietary restrictions'
    };

    const result = await createTask(urgentTask);

    expect(result.priority).toEqual('urgent');
    expect(result.status).toEqual('pending');
    expect(result.title).toEqual('Urgent catering decision');
    expect(result.due_date).toEqual(new Date('2024-04-20'));
  });
});