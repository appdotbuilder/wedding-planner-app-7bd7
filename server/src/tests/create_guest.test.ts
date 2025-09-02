import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { guestsTable } from '../db/schema';
import { type CreateGuestInput } from '../schema';
import { createGuest } from '../handlers/create_guest';
import { eq } from 'drizzle-orm';

// Test input with all required fields
const testInput: CreateGuestInput = {
  name: 'John Doe',
  email: 'john.doe@example.com',
  phone: '+1234567890',
  rsvp_status: 'pending',
  meal_choice: 'chicken',
  plus_one: false,
  plus_one_name: null,
  plus_one_meal_choice: null,
  dietary_restrictions: 'No nuts',
  notes: 'VIP guest'
};

// Test input with plus-one
const testInputWithPlusOne: CreateGuestInput = {
  name: 'Jane Smith',
  email: 'jane.smith@example.com',
  phone: '+1987654321',
  rsvp_status: 'accepted',
  meal_choice: 'vegetarian',
  plus_one: true,
  plus_one_name: 'John Smith',
  plus_one_meal_choice: 'beef',
  dietary_restrictions: null,
  notes: null
};

// Minimal input with defaults
const minimalInput: CreateGuestInput = {
  name: 'Minimal Guest',
  email: null,
  phone: null,
  rsvp_status: 'pending',
  meal_choice: null,
  plus_one: false,
  plus_one_name: null,
  plus_one_meal_choice: null,
  dietary_restrictions: null,
  notes: null
};

describe('createGuest', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a guest with complete information', async () => {
    const result = await createGuest(testInput);

    // Basic field validation
    expect(result.name).toEqual('John Doe');
    expect(result.email).toEqual('john.doe@example.com');
    expect(result.phone).toEqual('+1234567890');
    expect(result.rsvp_status).toEqual('pending');
    expect(result.meal_choice).toEqual('chicken');
    expect(result.plus_one).toEqual(false);
    expect(result.plus_one_name).toEqual(null);
    expect(result.plus_one_meal_choice).toEqual(null);
    expect(result.dietary_restrictions).toEqual('No nuts');
    expect(result.notes).toEqual('VIP guest');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a guest with plus-one information', async () => {
    const result = await createGuest(testInputWithPlusOne);

    expect(result.name).toEqual('Jane Smith');
    expect(result.email).toEqual('jane.smith@example.com');
    expect(result.rsvp_status).toEqual('accepted');
    expect(result.meal_choice).toEqual('vegetarian');
    expect(result.plus_one).toEqual(true);
    expect(result.plus_one_name).toEqual('John Smith');
    expect(result.plus_one_meal_choice).toEqual('beef');
    expect(result.dietary_restrictions).toEqual(null);
    expect(result.notes).toEqual(null);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create a guest with minimal required information', async () => {
    const result = await createGuest(minimalInput);

    expect(result.name).toEqual('Minimal Guest');
    expect(result.email).toEqual(null);
    expect(result.phone).toEqual(null);
    expect(result.rsvp_status).toEqual('pending');
    expect(result.meal_choice).toEqual(null);
    expect(result.plus_one).toEqual(false);
    expect(result.plus_one_name).toEqual(null);
    expect(result.plus_one_meal_choice).toEqual(null);
    expect(result.dietary_restrictions).toEqual(null);
    expect(result.notes).toEqual(null);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should save guest to database', async () => {
    const result = await createGuest(testInput);

    // Query the database to verify the guest was saved
    const guests = await db.select()
      .from(guestsTable)
      .where(eq(guestsTable.id, result.id))
      .execute();

    expect(guests).toHaveLength(1);
    expect(guests[0].name).toEqual('John Doe');
    expect(guests[0].email).toEqual('john.doe@example.com');
    expect(guests[0].phone).toEqual('+1234567890');
    expect(guests[0].rsvp_status).toEqual('pending');
    expect(guests[0].meal_choice).toEqual('chicken');
    expect(guests[0].plus_one).toEqual(false);
    expect(guests[0].dietary_restrictions).toEqual('No nuts');
    expect(guests[0].notes).toEqual('VIP guest');
    expect(guests[0].created_at).toBeInstanceOf(Date);
  });

  it('should handle different RSVP statuses', async () => {
    // Test accepted status
    const acceptedGuest = await createGuest({
      ...testInput,
      name: 'Accepted Guest',
      rsvp_status: 'accepted'
    });
    expect(acceptedGuest.rsvp_status).toEqual('accepted');

    // Test declined status
    const declinedGuest = await createGuest({
      ...testInput,
      name: 'Declined Guest',
      rsvp_status: 'declined'
    });
    expect(declinedGuest.rsvp_status).toEqual('declined');

    // Verify both guests are saved correctly
    const allGuests = await db.select()
      .from(guestsTable)
      .execute();

    expect(allGuests).toHaveLength(2);
    expect(allGuests.find(g => g.rsvp_status === 'accepted')).toBeDefined();
    expect(allGuests.find(g => g.rsvp_status === 'declined')).toBeDefined();
  });

  it('should handle different meal choices', async () => {
    const mealChoices = ['chicken', 'beef', 'fish', 'vegetarian', 'vegan', 'none'] as const;
    
    // Create guests with different meal choices
    for (const mealChoice of mealChoices) {
      const guest = await createGuest({
        ...minimalInput,
        name: `Guest with ${mealChoice}`,
        meal_choice: mealChoice
      });
      expect(guest.meal_choice).toEqual(mealChoice);
    }

    // Verify all guests were created
    const allGuests = await db.select()
      .from(guestsTable)
      .execute();

    expect(allGuests).toHaveLength(mealChoices.length);
    mealChoices.forEach(choice => {
      expect(allGuests.find(g => g.meal_choice === choice)).toBeDefined();
    });
  });

  it('should create multiple guests independently', async () => {
    const guest1 = await createGuest({
      ...testInput,
      name: 'First Guest',
      email: 'first@example.com'
    });

    const guest2 = await createGuest({
      ...testInput,
      name: 'Second Guest',
      email: 'second@example.com'
    });

    // Verify they have different IDs
    expect(guest1.id).not.toEqual(guest2.id);
    
    // Verify both are in the database
    const allGuests = await db.select()
      .from(guestsTable)
      .execute();

    expect(allGuests).toHaveLength(2);
    expect(allGuests.find(g => g.name === 'First Guest')).toBeDefined();
    expect(allGuests.find(g => g.name === 'Second Guest')).toBeDefined();
  });
});