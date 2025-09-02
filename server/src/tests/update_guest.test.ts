import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { guestsTable } from '../db/schema';
import { type CreateGuestInput, type UpdateGuestInput } from '../schema';
import { updateGuest } from '../handlers/update_guest';
import { eq } from 'drizzle-orm';

// Test data
const initialGuestData: CreateGuestInput = {
  name: 'John Doe',
  email: 'john@example.com',
  phone: '555-1234',
  rsvp_status: 'pending',
  meal_choice: 'chicken',
  plus_one: false,
  plus_one_name: null,
  plus_one_meal_choice: null,
  dietary_restrictions: 'None',
  notes: 'Original notes'
};

describe('updateGuest', () => {
  let testGuestId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a test guest for updating
    const result = await db.insert(guestsTable)
      .values(initialGuestData)
      .returning()
      .execute();
    
    testGuestId = result[0].id;
  });

  afterEach(resetDB);

  it('should update a guest with all fields', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      name: 'Jane Smith',
      email: 'jane@example.com',
      phone: '555-9876',
      rsvp_status: 'accepted',
      meal_choice: 'vegetarian',
      plus_one: true,
      plus_one_name: 'John Smith',
      plus_one_meal_choice: 'vegan',
      dietary_restrictions: 'Gluten-free',
      notes: 'Updated notes'
    };

    const result = await updateGuest(updateInput);

    // Verify all updated fields
    expect(result.id).toEqual(testGuestId);
    expect(result.name).toEqual('Jane Smith');
    expect(result.email).toEqual('jane@example.com');
    expect(result.phone).toEqual('555-9876');
    expect(result.rsvp_status).toEqual('accepted');
    expect(result.meal_choice).toEqual('vegetarian');
    expect(result.plus_one).toEqual(true);
    expect(result.plus_one_name).toEqual('John Smith');
    expect(result.plus_one_meal_choice).toEqual('vegan');
    expect(result.dietary_restrictions).toEqual('Gluten-free');
    expect(result.notes).toEqual('Updated notes');
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should update only provided fields, preserving existing data', async () => {
    const partialUpdate: UpdateGuestInput = {
      id: testGuestId,
      name: 'Updated Name',
      rsvp_status: 'accepted'
    };

    const result = await updateGuest(partialUpdate);

    // Verify updated fields
    expect(result.name).toEqual('Updated Name');
    expect(result.rsvp_status).toEqual('accepted');
    
    // Verify preserved fields
    expect(result.email).toEqual('john@example.com');
    expect(result.phone).toEqual('555-1234');
    expect(result.meal_choice).toEqual('chicken');
    expect(result.plus_one).toEqual(false);
    expect(result.dietary_restrictions).toEqual('None');
    expect(result.notes).toEqual('Original notes');
  });

  it('should handle nullable fields being set to null', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      email: null,
      phone: null,
      meal_choice: null,
      plus_one_name: null,
      plus_one_meal_choice: null,
      dietary_restrictions: null,
      notes: null
    };

    const result = await updateGuest(updateInput);

    // Verify nullable fields are set to null
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.meal_choice).toBeNull();
    expect(result.plus_one_name).toBeNull();
    expect(result.plus_one_meal_choice).toBeNull();
    expect(result.dietary_restrictions).toBeNull();
    expect(result.notes).toBeNull();
    
    // Verify non-nullable fields are preserved
    expect(result.name).toEqual('John Doe');
    expect(result.rsvp_status).toEqual('pending');
    expect(result.plus_one).toEqual(false);
  });

  it('should update plus_one and related fields correctly', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      plus_one: true,
      plus_one_name: 'Guest Plus One',
      plus_one_meal_choice: 'fish'
    };

    const result = await updateGuest(updateInput);

    expect(result.plus_one).toEqual(true);
    expect(result.plus_one_name).toEqual('Guest Plus One');
    expect(result.plus_one_meal_choice).toEqual('fish');
  });

  it('should save updated guest to database', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      name: 'Database Test',
      rsvp_status: 'declined'
    };

    await updateGuest(updateInput);

    // Query database directly to verify changes
    const guests = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, testGuestId))
      .execute();

    expect(guests).toHaveLength(1);
    expect(guests[0].name).toEqual('Database Test');
    expect(guests[0].rsvp_status).toEqual('declined');
    expect(guests[0].email).toEqual('john@example.com'); // Preserved field
  });

  it('should handle updating RSVP status from pending to accepted', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      rsvp_status: 'accepted',
      meal_choice: 'beef'
    };

    const result = await updateGuest(updateInput);

    expect(result.rsvp_status).toEqual('accepted');
    expect(result.meal_choice).toEqual('beef');
  });

  it('should handle updating RSVP status to declined', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId,
      rsvp_status: 'declined',
      meal_choice: null // Typically cleared when declining
    };

    const result = await updateGuest(updateInput);

    expect(result.rsvp_status).toEqual('declined');
    expect(result.meal_choice).toBeNull();
  });

  it('should throw error when guest does not exist', async () => {
    const nonExistentId = 99999;
    const updateInput: UpdateGuestInput = {
      id: nonExistentId,
      name: 'Non-existent Guest'
    };

    await expect(updateGuest(updateInput)).rejects.toThrow(/Guest with id 99999 not found/i);
  });

  it('should handle empty update (no fields provided except id)', async () => {
    const updateInput: UpdateGuestInput = {
      id: testGuestId
    };

    const result = await updateGuest(updateInput);

    // All original data should be preserved
    expect(result.name).toEqual('John Doe');
    expect(result.email).toEqual('john@example.com');
    expect(result.phone).toEqual('555-1234');
    expect(result.rsvp_status).toEqual('pending');
    expect(result.meal_choice).toEqual('chicken');
  });
});