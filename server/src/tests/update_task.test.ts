import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, vendorsTable } from '../db/schema';
import { type UpdateTaskInput } from '../schema';
import { updateTask } from '../handlers/update_task';
import { eq } from 'drizzle-orm';

describe('updateTask', () => {
  beforeEach(async () => {
    await createDB();
    // Create a default vendor to satisfy foreign key constraints
    // since vendor_id is defined as serial and will auto-increment
    await db.insert(vendorsTable)
      .values({
        name: 'Default Vendor',
        service_type: 'other'
      })
      .execute();
  });
  afterEach(resetDB);

  it('should update basic task fields', async () => {
    // Create initial task without vendor_id to avoid foreign key issues
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        status: 'pending',
        priority: 'medium',
        assigned_to: 'John',
        notes: 'Original notes'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;

    // Update task (avoiding vendor_id field)
    const updateInput: UpdateTaskInput = {
      id: taskId,
      title: 'Updated Task',
      description: 'Updated description',
      status: 'in_progress',
      priority: 'high',
      assigned_to: 'Jane',
      notes: 'Updated notes'
    };

    const result = await updateTask(updateInput);

    // Verify updated fields
    expect(result.id).toBe(taskId);
    expect(result.title).toBe('Updated Task');
    expect(result.description).toBe('Updated description');
    expect(result.status).toBe('in_progress');
    expect(result.priority).toBe('high');
    expect(result.assigned_to).toBe('Jane');
    expect(result.notes).toBe('Updated notes');
    expect(result.completed_date).toBeNull();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields and preserve others', async () => {
    // Create initial task
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        description: 'Original description',
        status: 'pending',
        priority: 'medium',
        assigned_to: 'John',
        notes: 'Original notes'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;

    // Update only title and priority
    const updateInput: UpdateTaskInput = {
      id: taskId,
      title: 'Updated Title Only',
      priority: 'urgent'
    };

    const result = await updateTask(updateInput);

    // Verify only specified fields were updated
    expect(result.title).toBe('Updated Title Only');
    expect(result.priority).toBe('urgent');
    // These should remain unchanged
    expect(result.description).toBe('Original description');
    expect(result.status).toBe('pending');
    expect(result.assigned_to).toBe('John');
    expect(result.notes).toBe('Original notes');
  });

  it('should auto-set completed_date when status changes to completed', async () => {
    // Create initial task
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Task to Complete',
        status: 'pending',
        priority: 'medium'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;
    const beforeUpdate = new Date();

    // Update status to completed
    const updateInput: UpdateTaskInput = {
      id: taskId,
      status: 'completed'
    };

    const result = await updateTask(updateInput);

    // Verify completed_date was auto-set
    expect(result.status).toBe('completed');
    expect(result.completed_date).toBeInstanceOf(Date);
    expect(result.completed_date!.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
  });

  it('should use provided completed_date when explicitly set', async () => {
    // Create initial task
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Task with Custom Completion Date',
        status: 'pending',
        priority: 'medium'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;
    const customCompletedDate = new Date('2023-12-01T10:00:00Z');

    // Update with explicit completed_date
    const updateInput: UpdateTaskInput = {
      id: taskId,
      status: 'completed',
      completed_date: customCompletedDate
    };

    const result = await updateTask(updateInput);

    // Verify custom completed_date was used
    expect(result.status).toBe('completed');
    expect(result.completed_date).toEqual(customCompletedDate);
  });

  it('should handle nullable fields correctly', async () => {
    // Create initial task with some values
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Task with Values',
        description: 'Has description',
        status: 'pending',
        priority: 'medium',
        assigned_to: 'Someone',
        notes: 'Has notes'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;

    // Update to null values
    const updateInput: UpdateTaskInput = {
      id: taskId,
      description: null,
      assigned_to: null,
      notes: null
    };

    const result = await updateTask(updateInput);

    // Verify null values were set
    expect(result.description).toBeNull();
    expect(result.assigned_to).toBeNull();
    expect(result.notes).toBeNull();
    // Non-updated fields should remain
    expect(result.title).toBe('Task with Values');
    expect(result.status).toBe('pending');
  });

  it('should update task with vendor relationship', async () => {
    // Create a vendor first
    const vendor = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'catering'
      })
      .returning()
      .execute();

    const vendorId = vendor[0].id;

    // Create initial task (the serial vendor_id will auto-increment, but we'll update it)
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Task with Vendor',
        status: 'pending',
        priority: 'medium'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;

    // Update task to associate with our created vendor
    const updateInput: UpdateTaskInput = {
      id: taskId,
      vendor_id: vendorId
    };

    const result = await updateTask(updateInput);

    // Verify vendor association
    expect(result.vendor_id).toBe(vendorId);
  });

  it('should update task dates correctly', async () => {
    // Create initial task
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Task with Dates',
        status: 'pending',
        priority: 'medium'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;
    const dueDate = new Date('2024-06-15T14:30:00Z');

    // Update with due date
    const updateInput: UpdateTaskInput = {
      id: taskId,
      due_date: dueDate
    };

    const result = await updateTask(updateInput);

    // Verify due date was set
    expect(result.due_date).toEqual(dueDate);
  });

  it('should save updates to database', async () => {
    // Create initial task
    const initialTask = await db.insert(tasksTable)
      .values({
        title: 'Original Task',
        status: 'pending',
        priority: 'low'
      })
      .returning()
      .execute();

    const taskId = initialTask[0].id;

    // Update task
    const updateInput: UpdateTaskInput = {
      id: taskId,
      title: 'Database Updated Task',
      status: 'completed',
      priority: 'urgent'
    };

    await updateTask(updateInput);

    // Query database directly to verify persistence
    const savedTasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(savedTasks).toHaveLength(1);
    expect(savedTasks[0].title).toBe('Database Updated Task');
    expect(savedTasks[0].status).toBe('completed');
    expect(savedTasks[0].priority).toBe('urgent');
    expect(savedTasks[0].completed_date).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent task', async () => {
    const updateInput: UpdateTaskInput = {
      id: 99999,
      title: 'Non-existent Task'
    };

    await expect(updateTask(updateInput)).rejects.toThrow(/Task with ID 99999 not found/i);
  });
});