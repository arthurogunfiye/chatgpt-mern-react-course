import { afterEach, beforeEach, describe, expect, it, test } from 'vitest';
import loadSavedCart from '../utils/loadSavedCart';
import { CART_STORAGE_KEYS } from '../utils/storageKeys';

describe('loadSavedCart', () => {
  beforeEach(() => {
    localStorage.removeItem(CART_STORAGE_KEYS.static);
  });

  it('returns initial cart when nothing is saved', () => {
    // TODO 1:
    // Call loadSavedCart([]).
    // Assert the result is [].
    const initialCart = [];

    const result = loadSavedCart(initialCart);

    expect(result).toBe(initialCart);
  });

  it('restores valid cart items', () => {
    // TODO 2:
    // Save this cart using localStorage.setItem:
    //
    // [{ id: 104, quantity: 2 }]
    //
    // Call loadSavedCart([]).
    // Assert that Samsung Monitor is restored
    // with quantity 2 and price 116.1.
    const cart = [{ id: 104, quantity: 2 }];
    const serialisedCart = JSON.stringify(cart);
    localStorage.setItem(CART_STORAGE_KEYS.static, serialisedCart);

    const savedCart1 = loadSavedCart([]);

    expect(savedCart1).toHaveLength(1);
    expect(savedCart1[0].quantity).toBe(2);
    expect(savedCart1[0].price).toBe(116.1);
  });

  it('rejects corrupted JSON', () => {
    // TODO 3:
    // Save an invalid JSON string.
    // Call loadSavedCart([]).
    // Assert it returns [].
    const initialCart = [];
    const invalidJsonStr = '{ "id": 104, "quantity": 2 ';
    localStorage.setItem(CART_STORAGE_KEYS.static, invalidJsonStr);

    const savedCart2 = loadSavedCart(initialCart);

    expect(savedCart2).toBe(initialCart);
  });

  it('combines duplicate products', () => {
    const cart = [
      { id: 104, quantity: 3 },
      { id: 104, quantity: 2 }
    ];
    const serialisedCart = JSON.stringify(cart);
    localStorage.setItem(CART_STORAGE_KEYS.static, serialisedCart);

    const savedCart3 = loadSavedCart([]);

    expect(savedCart3).toHaveLength(1);
    expect(savedCart3[0].quantity).toBe(5);
  });

  it('ensures combined quantities does not exceed current stock', () => {
    const cart = [
      { id: 104, quantity: 7 },
      { id: 104, quantity: 3 }
    ];
    const serialisedCart = JSON.stringify(cart);
    localStorage.setItem(CART_STORAGE_KEYS.static, serialisedCart);

    const savedCart4 = loadSavedCart([]);

    expect(savedCart4).toHaveLength(1);
    expect(savedCart4[0].quantity).toBe(7);
  });

  it('rejects valid JSON that is not an array', () => {
    const initialCart = [];

    // TODO 1:
    // Store the following object as JSON:
    // { id: 104, quantity: 2 }
    const invalidCartJson = { id: 104, quantity: 2 };
    localStorage.setItem(
      CART_STORAGE_KEYS.static,
      JSON.stringify(invalidCartJson)
    );

    // TODO 2:
    // Call loadSavedCart(initialCart).
    const result = loadSavedCart(initialCart);

    // TODO 3:
    // Assert that the result is initialCart.
    expect(result).toBe(initialCart);
  });

  afterEach(() => {
    localStorage.removeItem(CART_STORAGE_KEYS.static);
  });
});

describe('loadSavedCart() — storage key and catalogue options', () => {
  const STATIC_KEY = CART_STORAGE_KEYS.static;
  const API_KEY = CART_STORAGE_KEYS.api;

  // ID 9001 does not exist in testProducts, so it can only be restored
  // when the custom catalogue is actually used.
  const makeApiCatalogue = (overrides = {}) => [
    {
      id: 9001,
      name: 'API Desk Lamp',
      price: 50,
      category: 'Home',
      quantity: 10,
      inStock: true,
      onSale: false,
      discount: 0,
      ...overrides
    }
  ];

  beforeEach(() => {
    localStorage.removeItem(STATIC_KEY);
    localStorage.removeItem(API_KEY);
  });

  afterEach(() => {
    localStorage.removeItem(STATIC_KEY);
    localStorage.removeItem(API_KEY);
  });

  test('W9D4-TC-037: with no options, reads mystore-cart and validates against static products', () => {
    localStorage.setItem(
      STATIC_KEY,
      JSON.stringify([
        { id: 104, quantity: 2 },
        { id: 9001, quantity: 1 } // not in the static catalogue
      ])
    );

    const result = loadSavedCart([]);

    expect(result).toEqual([
      {
        id: 104,
        name: 'Samsung Monitor',
        price: 116.1,
        originalPrice: 129,
        quantity: 2
      }
    ]);
  });

  test('W9D4-TC-038: with a custom storage key, reads mystore-api-cart and not the static cart key', () => {
    localStorage.setItem(
      STATIC_KEY,
      JSON.stringify([{ id: 104, quantity: 2 }])
    );
    localStorage.setItem(API_KEY, JSON.stringify([{ id: 104, quantity: 5 }]));

    const result = loadSavedCart([], { storageKey: API_KEY });

    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(5);

    // With nothing under the API key, the static cart must not be used.
    localStorage.removeItem(API_KEY);
    const initialCart = [];

    expect(loadSavedCart(initialCart, { storageKey: API_KEY })).toBe(
      initialCart
    );
  });

  test('W9D4-TC-039: restores an API product that exists only in the custom catalogue', () => {
    localStorage.setItem(API_KEY, JSON.stringify([{ id: 9001, quantity: 2 }]));

    const result = loadSavedCart([], {
      storageKey: API_KEY,
      catalogue: makeApiCatalogue()
    });

    expect(result).toEqual([
      {
        id: 9001,
        name: 'API Desk Lamp',
        price: 50,
        originalPrice: 50,
        quantity: 2
      }
    ]);

    // Same saved data without the custom catalogue: 9001 is unknown.
    expect(loadSavedCart([], { storageKey: API_KEY })).toEqual([]);
  });

  test('W9D4-TC-040: reconciles quantity and pricing when the API product has reduced stock or a changed price', () => {
    localStorage.setItem(
      API_KEY,
      JSON.stringify([
        { id: 9001, quantity: 5, price: 999, name: 'Stale Lamp Name' }
      ])
    );

    const catalogue = makeApiCatalogue({
      quantity: 3,
      price: 60,
      onSale: true,
      discount: 25
    });

    const result = loadSavedCart([], { storageKey: API_KEY, catalogue });

    expect(result).toEqual([
      {
        id: 9001,
        name: 'API Desk Lamp',
        price: 45,
        originalPrice: 60,
        quantity: 3
      }
    ]);
  });
});
