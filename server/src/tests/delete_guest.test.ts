import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { guestsTable } from '../db/schema';
import { type CreateGuestInput } from '../schema';
import { deleteGuest } from '../handlers/delete_guest';
import { eq } from 'drizzle-orm';

// Test data
const testGuest: CreateGuestInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '555-1234',
  rsvp_status: 'pending',
  meal_choice: 'chicken',
  plus_one: false,
  plus_one_name: null,
  plus_one_meal_choice: null,
  dietary_restrictions: 'No allergies',
  notes: 'Test guest'
};

const testGuestWithPlusOne: CreateGuestInput = {
  name: 'Jane Smith',
  email: 'jane.smith@example.com',
  phone: '555-5678',
  rsvp_status: 'accepted',
  meal_choice: 'vegetarian',
  plus_one: true,
  plus_one_name: 'John Smith',
  plus_one_meal_choice: 'beef',
  dietary_restrictions: 'Vegetarian',
  notes: 'Guest with plus one'
};

describe('deleteGuest', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing guest', async () => {
    // Create a guest first
    const insertResult = await db.insert(guestsTable)
      .values({
        name: testGuest.name,
        email: testGuest.email,
        phone: testGuest.phone,
        rsvp_status: testGuest.rsvp_status,
        meal_choice: testGuest.meal_choice,
        plus_one: testGuest.plus_one,
        plus_one_name: testGuest.plus_one_name,
        plus_one_meal_choice: testGuest.plus_one_meal_choice,
        dietary_restrictions: testGuest.dietary_restrictions,
        notes: testGuest.notes
      })
      .returning()
      .execute();

    const createdGuest = insertResult[0];

    // Verify guest exists before deletion
    const guestsBeforeDeletion = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, createdGuest.id))
      .execute();
    
    expect(guestsBeforeDeletion).toHaveLength(1);

    // Delete the guest
    await deleteGuest(createdGuest.id);

    // Verify guest no longer exists
    const guestsAfterDeletion = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, createdGuest.id))
      .execute();

    expect(guestsAfterDeletion).toHaveLength(0);
  });

  it('should delete a guest with plus one information', async () => {
    // Create a guest with plus one
    const insertResult = await db.insert(guestsTable)
      .values({
        name: testGuestWithPlusOne.name,
        email: testGuestWithPlusOne.email,
        phone: testGuestWithPlusOne.phone,
        rsvp_status: testGuestWithPlusOne.rsvp_status,
        meal_choice: testGuestWithPlusOne.meal_choice,
        plus_one: testGuestWithPlusOne.plus_one,
        plus_one_name: testGuestWithPlusOne.plus_one_name,
        plus_one_meal_choice: testGuestWithPlusOne.plus_one_meal_choice,
        dietary_restrictions: testGuestWithPlusOne.dietary_restrictions,
        notes: testGuestWithPlusOne.notes
      })
      .returning()
      .execute();

    const createdGuest = insertResult[0];

    // Delete the guest
    await deleteGuest(createdGuest.id);

    // Verify guest no longer exists
    const guestsAfterDeletion = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, createdGuest.id))
      .execute();

    expect(guestsAfterDeletion).toHaveLength(0);
  });

  it('should handle deletion of non-existent guest gracefully', async () => {
    // Try to delete a guest that doesn't exist
    const nonExistentId = 99999;

    // Should not throw an error
    await expect(deleteGuest(nonExistentId)).resolves.toBeUndefined();

    // Verify no guests exist in the database
    const allGuests = await db.select()
      .from(guestsTable)
      .execute();

    expect(allGuests).toHaveLength(0);
  });

  it('should only delete the specified guest', async () => {
    // Create multiple guests
    const insertResult = await db.insert(guestsTable)
      .values([
        {
          name: testGuest.name,
          email: testGuest.email,
          phone: testGuest.phone,
          rsvp_status: testGuest.rsvp_status,
          meal_choice: testGuest.meal_choice,
          plus_one: testGuest.plus_one,
          plus_one_name: testGuest.plus_one_name,
          plus_one_meal_choice: testGuest.plus_one_meal_choice,
          dietary_restrictions: testGuest.dietary_restrictions,
          notes: testGuest.notes
        },
        {
          name: testGuestWithPlusOne.name,
          email: testGuestWithPlusOne.email,
          phone: testGuestWithPlusOne.phone,
          rsvp_status: testGuestWithPlusOne.rsvp_status,
          meal_choice: testGuestWithPlusOne.meal_choice,
          plus_one: testGuestWithPlusOne.plus_one,
          plus_one_name: testGuestWithPlusOne.plus_one_name,
          plus_one_meal_choice: testGuestWithPlusOne.plus_one_meal_choice,
          dietary_restrictions: testGuestWithPlusOne.dietary_restrictions,
          notes: testGuestWithPlusOne.notes
        }
      ])
      .returning()
      .execute();

    const [guest1, guest2] = insertResult;

    // Delete only the first guest
    await deleteGuest(guest1.id);

    // Verify first guest is deleted
    const deletedGuest = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, guest1.id))
      .execute();
    
    expect(deletedGuest).toHaveLength(0);

    // Verify second guest still exists
    const remainingGuest = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, guest2.id))
      .execute();
    
    expect(remainingGuest).toHaveLength(1);
    expect(remainingGuest[0].name).toEqual(testGuestWithPlusOne.name);
  });

  it('should handle database constraints properly', async () => {
    // Create a guest
    const insertResult = await db.insert(guestsTable)
      .values({
        name: testGuest.name,
        email: testGuest.email,
        phone: testGuest.phone,
        rsvp_status: testGuest.rsvp_status,
        meal_choice: testGuest.meal_choice,
        plus_one: testGuest.plus_one,
        plus_one_name: testGuest.plus_one_name,
        plus_one_meal_choice: testGuest.plus_one_meal_choice,
        dietary_restrictions: testGuest.dietary_restrictions,
        notes: testGuest.notes
      })
      .returning()
      .execute();

    const createdGuest = insertResult[0];
    const guestId = createdGuest.id;

    // Delete the guest
    await deleteGuest(guestId);

    // Try to delete the same guest again (should handle gracefully)
    await expect(deleteGuest(guestId)).resolves.toBeUndefined();

    // Verify guest is still deleted
    const verifyDeleted = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, guestId))
      .execute();
    
    expect(verifyDeleted).toHaveLength(0);
  });
});