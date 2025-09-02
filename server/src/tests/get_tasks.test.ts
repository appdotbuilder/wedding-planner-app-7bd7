import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { tasksTable, vendorsTable } from '../db/schema';
import { type CreateTaskInput, type CreateVendorInput, type TaskQuery } from '../schema';
import { getTasks, getTaskById, getTasksByVendor } from '../handlers/get_tasks';
import { eq } from 'drizzle-orm';

// Test data
const testVendor: CreateVendorInput = {
  name: 'Test Photography Studio',
  service_type: 'photography',
  contact_person: 'John Photographer',
  email: 'john@photography.com',
  phone: '555-0123',
  address: '123 Camera St',
  website: 'https://photography.com',
  contract_amount: 2500.00,
  contract_date: new Date('2024-01-15'),
  service_date: new Date('2024-06-15'),
  payment_terms: 'Half upfront, half on delivery',
  notes: 'Award-winning photographer'
};

const testTask1: CreateTaskInput = {
  title: 'Book photographer',
  description: 'Find and book wedding photographer',
  status: 'pending',
  priority: 'high',
  due_date: new Date('2024-02-01'),
  assigned_to: 'Jane',
  vendor_id: null,
  notes: 'Research portfolios first'
};

const testTask2: CreateTaskInput = {
  title: 'Finalize guest list',
  description: 'Complete the wedding guest list',
  status: 'in_progress',
  priority: 'medium',
  due_date: new Date('2024-01-20'),
  assigned_to: 'Both',
  vendor_id: null,
  notes: null
};

const testTask3: CreateTaskInput = {
  title: 'Order flowers',
  description: 'Order bridal bouquet and centerpieces',
  status: 'completed',
  priority: 'low',
  due_date: new Date('2024-01-10'),
  assigned_to: 'John',
  vendor_id: null,
  notes: 'Roses and baby\'s breath'
};

describe('getTasks', () => {
  let vendorId: number;
  let taskIds: number[] = [];

  beforeEach(async () => {
    await createDB();
    
    // Create test vendor first
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: testVendor.name,
        service_type: testVendor.service_type,
        contact_person: testVendor.contact_person,
        email: testVendor.email,
        phone: testVendor.phone,
        address: testVendor.address,
        website: testVendor.website,
        contract_amount: testVendor.contract_amount?.toString(),
        contract_date: testVendor.contract_date,
        service_date: testVendor.service_date,
        payment_terms: testVendor.payment_terms,
        notes: testVendor.notes
      })
      .returning()
      .execute();

    vendorId = vendorResult[0].id;

    // Create additional vendor for task associations
    const vendor2Result = await db.insert(vendorsTable)
      .values({
        name: 'Task Vendor 2',
        service_type: 'catering',
        contact_person: 'Jane Chef',
        email: 'jane@catering.com',
        phone: '555-0456',
        address: null,
        website: null,
        contract_amount: null,
        contract_date: null,
        service_date: null,
        payment_terms: null,
        notes: null
      })
      .returning()
      .execute();

    const vendor2Id = vendor2Result[0].id;

    // Create test tasks - assign to existing vendors
    const task1Result = await db.insert(tasksTable)
      .values({
        title: testTask1.title,
        description: testTask1.description,
        status: testTask1.status,
        priority: testTask1.priority,
        due_date: testTask1.due_date,
        assigned_to: testTask1.assigned_to,
        vendor_id: vendorId,
        notes: testTask1.notes
      })
      .returning()
      .execute();

    const task2Result = await db.insert(tasksTable)
      .values({
        title: testTask2.title,
        description: testTask2.description,
        status: testTask2.status,
        priority: testTask2.priority,
        due_date: testTask2.due_date,
        assigned_to: testTask2.assigned_to,
        vendor_id: vendor2Id,
        notes: testTask2.notes
      })
      .returning()
      .execute();

    const task3Result = await db.insert(tasksTable)
      .values({
        title: testTask3.title,
        description: testTask3.description,
        status: testTask3.status,
        priority: testTask3.priority,
        due_date: testTask3.due_date,
        completed_date: new Date('2024-01-08'),
        assigned_to: testTask3.assigned_to,
        vendor_id: vendorId,
        notes: testTask3.notes
      })
      .returning()
      .execute();

    const taskResults = [...task1Result, ...task2Result, ...task3Result];

    taskIds = taskResults.map(task => task.id);
  });

  afterEach(resetDB);

  it('should fetch all tasks when no query provided', async () => {
    const results = await getTasks();

    expect(results).toHaveLength(3);
    
    // Verify task data
    const task1 = results.find(t => t.title === 'Book photographer');
    expect(task1).toBeDefined();
    expect(task1?.status).toEqual('pending');
    expect(task1?.priority).toEqual('high');
    expect(task1?.vendor_id).toEqual(vendorId);
    expect(task1?.assigned_to).toEqual('Jane');
    expect(task1?.created_at).toBeInstanceOf(Date);

    const task2 = results.find(t => t.title === 'Finalize guest list');
    expect(task2).toBeDefined();
    expect(task2?.status).toEqual('in_progress');
    expect(task2?.priority).toEqual('medium');
    expect(typeof task2?.vendor_id).toBe('number');

    const task3 = results.find(t => t.title === 'Order flowers');
    expect(task3).toBeDefined();
    expect(task3?.status).toEqual('completed');
    expect(task3?.priority).toEqual('low');
    expect(task3?.completed_date).toBeInstanceOf(Date);
    expect(task3?.vendor_id).toEqual(vendorId);
  });

  it('should filter tasks by status', async () => {
    const query: TaskQuery = { status: 'pending' };
    const results = await getTasks(query);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Book photographer');
    expect(results[0].status).toEqual('pending');
  });

  it('should filter tasks by priority', async () => {
    const query: TaskQuery = { priority: 'high' };
    const results = await getTasks(query);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Book photographer');
    expect(results[0].priority).toEqual('high');
  });

  it('should filter tasks by both status and priority', async () => {
    const query: TaskQuery = { status: 'pending', priority: 'high' };
    const results = await getTasks(query);

    expect(results).toHaveLength(1);
    expect(results[0].title).toEqual('Book photographer');
    expect(results[0].status).toEqual('pending');
    expect(results[0].priority).toEqual('high');
  });

  it('should return empty array when no tasks match filters', async () => {
    const query: TaskQuery = { status: 'pending', priority: 'low' };
    const results = await getTasks(query);

    expect(results).toHaveLength(0);
  });

  it('should return multiple tasks matching filter criteria', async () => {
    const query: TaskQuery = { priority: 'medium' };
    const results = await getTasks(query);

    expect(results).toHaveLength(1);
    expect(results[0].priority).toEqual('medium');
  });
});

describe('getTaskById', () => {
  let taskId: number;
  let vendorId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a vendor first
    const vendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Test Vendor',
        service_type: 'photography',
        contact_person: 'John Doe',
        email: 'john@test.com',
        phone: '555-0123',
        address: null,
        website: null,
        contract_amount: null,
        contract_date: null,
        service_date: null,
        payment_terms: null,
        notes: null
      })
      .returning()
      .execute();

    vendorId = vendorResult[0].id;
    
    // Create a single test task
    const result = await db.insert(tasksTable)
      .values({
        title: testTask1.title,
        description: testTask1.description,
        status: testTask1.status,
        priority: testTask1.priority,
        due_date: testTask1.due_date,
        assigned_to: testTask1.assigned_to,
        vendor_id: vendorId,
        notes: testTask1.notes
      })
      .returning()
      .execute();

    taskId = result[0].id;
  });

  afterEach(resetDB);

  it('should fetch task by ID successfully', async () => {
    const result = await getTaskById(taskId);

    expect(result).toBeDefined();
    expect(result?.id).toEqual(taskId);
    expect(result?.title).toEqual('Book photographer');
    expect(result?.description).toEqual('Find and book wedding photographer');
    expect(result?.status).toEqual('pending');
    expect(result?.priority).toEqual('high');
    expect(result?.due_date).toBeInstanceOf(Date);
    expect(result?.assigned_to).toEqual('Jane');
    expect(result?.vendor_id).toEqual(vendorId);
    expect(result?.notes).toEqual('Research portfolios first');
    expect(result?.created_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent task ID', async () => {
    const result = await getTaskById(99999);

    expect(result).toBeNull();
  });

  it('should verify task exists in database', async () => {
    const result = await getTaskById(taskId);
    expect(result).toBeDefined();

    // Verify in database
    const dbTasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.id, taskId))
      .execute();

    expect(dbTasks).toHaveLength(1);
    expect(dbTasks[0].title).toEqual('Book photographer');
    expect(dbTasks[0].created_at).toBeInstanceOf(Date);
  });
});

describe('getTasksByVendor', () => {
  let task1Id: number;
  let task2Id: number;
  let vendor1Id: number;
  let vendor2Id: number;

  beforeEach(async () => {
    await createDB();
    
    // Create test vendors
    const vendor1Result = await db.insert(vendorsTable)
      .values({
        name: 'Photography Studio',
        service_type: 'photography',
        contact_person: 'John Photographer',
        email: 'john@photo.com',
        phone: '555-0123',
        address: null,
        website: null,
        contract_amount: null,
        contract_date: null,
        service_date: null,
        payment_terms: null,
        notes: null
      })
      .returning()
      .execute();

    const vendor2Result = await db.insert(vendorsTable)
      .values({
        name: 'Catering Services',
        service_type: 'catering',
        contact_person: 'Jane Chef',
        email: 'jane@catering.com',
        phone: '555-0456',
        address: null,
        website: null,
        contract_amount: null,
        contract_date: null,
        service_date: null,
        payment_terms: null,
        notes: null
      })
      .returning()
      .execute();

    vendor1Id = vendor1Result[0].id;
    vendor2Id = vendor2Result[0].id;
    
    // Create test tasks assigned to specific vendors
    const task1Result = await db.insert(tasksTable)
      .values({
        title: 'Schedule photo session',
        description: 'Book engagement photos',
        status: 'pending',
        priority: 'medium',
        due_date: new Date('2024-02-15'),
        assigned_to: 'Both',
        vendor_id: vendor1Id,
        notes: 'Outdoor location preferred'
      })
      .returning()
      .execute();

    const task2Result = await db.insert(tasksTable)
      .values({
        title: 'Confirm shot list',
        description: 'Finalize must-have photos',
        status: 'in_progress',
        priority: 'high',
        due_date: new Date('2024-03-01'),
        assigned_to: 'Jane',
        vendor_id: vendor2Id,
        notes: 'Family group shots priority'
      })
      .returning()
      .execute();

    task1Id = task1Result[0].id;
    task2Id = task2Result[0].id;
  });

  afterEach(resetDB);

  it('should fetch all tasks for a specific vendor', async () => {
    const results = await getTasksByVendor(vendor1Id);

    expect(results).toHaveLength(1);
    
    // Verify all returned tasks belong to the vendor
    results.forEach(task => {
      expect(task.vendor_id).toEqual(vendor1Id);
    });

    // Check that our test task is included
    const photoTask = results.find(t => t.title === 'Schedule photo session');
    expect(photoTask).toBeDefined();
    expect(photoTask?.status).toEqual('pending');
    expect(photoTask?.priority).toEqual('medium');
  });

  it('should return empty array for vendor with no tasks', async () => {
    // Create a vendor with no tasks
    const emptyVendorResult = await db.insert(vendorsTable)
      .values({
        name: 'Empty Vendor',
        service_type: 'flowers',
        contact_person: null,
        email: null,
        phone: null,
        address: null,
        website: null,
        contract_amount: null,
        contract_date: null,
        service_date: null,
        payment_terms: null,
        notes: null
      })
      .returning()
      .execute();

    const results = await getTasksByVendor(emptyVendorResult[0].id);
    expect(results).toHaveLength(0);
  });

  it('should return empty array for non-existent vendor', async () => {
    const results = await getTasksByVendor(99999);

    expect(results).toHaveLength(0);
  });

  it('should verify tasks are properly saved to database', async () => {
    // First fetch through handler
    const handlerResults = await getTasksByVendor(vendor1Id);
    expect(handlerResults).toHaveLength(1);

    // Then verify directly in database
    const dbTasks = await db.select()
      .from(tasksTable)
      .where(eq(tasksTable.vendor_id, vendor1Id))
      .execute();

    expect(dbTasks).toHaveLength(1);
    expect(dbTasks.every(task => task.vendor_id === vendor1Id)).toBe(true);
  });

  it('should handle multiple different vendor IDs', async () => {
    // Fetch tasks for each vendor
    const vendor1Tasks = await getTasksByVendor(vendor1Id);
    const vendor2Tasks = await getTasksByVendor(vendor2Id);

    // Each vendor should have exactly one task
    expect(vendor1Tasks).toHaveLength(1);
    expect(vendor2Tasks).toHaveLength(1);

    // Verify vendor IDs are consistent
    expect(vendor1Tasks[0].vendor_id).toEqual(vendor1Id);
    expect(vendor1Tasks[0].title).toEqual('Schedule photo session');
    
    expect(vendor2Tasks[0].vendor_id).toEqual(vendor2Id);
    expect(vendor2Tasks[0].title).toEqual('Confirm shot list');
  });
});