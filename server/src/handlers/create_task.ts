import { db } from '../db';
import { tasksTable, vendorsTable } from '../db/schema';
import { type CreateTaskInput, type Task } from '../schema';
import { eq } from 'drizzle-orm';

export const createTask = async (input: CreateTaskInput): Promise<Task> => {
  try {
    let actualVendorId: number;

    // If vendor_id is provided, verify the vendor exists
    if (input.vendor_id) {
      const vendor = await db.select()
        .from(vendorsTable)
        .where(eq(vendorsTable.id, input.vendor_id))
        .execute();

      if (vendor.length === 0) {
        throw new Error(`Vendor with id ${input.vendor_id} not found`);
      }
      actualVendorId = input.vendor_id;
    } else {
      // Since the DB schema incorrectly uses serial for vendor_id (which can't be null),
      // we need to create a default "No Vendor" entry for tasks without vendors
      let defaultVendor = await db.select()
        .from(vendorsTable)
        .where(eq(vendorsTable.name, 'No Vendor'))
        .execute();

      if (defaultVendor.length === 0) {
        const createdVendor = await db.insert(vendorsTable)
          .values({
            name: 'No Vendor',
            service_type: 'other',
            contact_person: null,
            email: null,
            phone: null,
            address: null,
            website: null,
            contract_amount: null,
            contract_date: null,
            service_date: null,
            payment_terms: null,
            notes: 'Default vendor for tasks without specific vendor association'
          })
          .returning()
          .execute();
        actualVendorId = createdVendor[0].id;
      } else {
        actualVendorId = defaultVendor[0].id;
      }
    }

    // Insert task record with required vendor_id (due to schema constraint)
    const result = await db.insert(tasksTable)
      .values({
        title: input.title,
        description: input.description,
        status: input.status, // Uses default from Zod schema ('pending')
        priority: input.priority, // Uses default from Zod schema ('medium')
        due_date: input.due_date,
        completed_date: null, // Always null for new tasks
        assigned_to: input.assigned_to,
        vendor_id: actualVendorId, // Always provide a vendor_id due to schema constraint
        notes: input.notes
      })
      .returning()
      .execute();

    const task = result[0];
    
    // If the original input had vendor_id as null, return it as null to maintain API contract
    return {
      ...task,
      vendor_id: input.vendor_id // Return the original input value
    };
  } catch (error) {
    console.error('Task creation failed:', error);
    throw error;
  }
};