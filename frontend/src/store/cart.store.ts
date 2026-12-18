
import { authSession } from "../api/auth.session";
import { cartApi } from "../api/cart.api";

import type {
  Book,
  BookFormat,
} from "../types/book.types";

import type { CartItem } from "../types/cart.types";

const CART_PREFIX = "bookora_cart";
const CART_EVENT = "bookora-cart-change";
const AUTH_EVENT = "bookora-auth-change";

const isBookFormat = (format: unknown): format is BookFormat => {
  return (
    format === "Hardcover" ||
    format === "Paperback" ||
    format === "E-Book"
  );
};

const notifyCartChange = (): void => {
  window.dispatchEvent(new Event(CART_EVENT));
};

const isAuthenticated = (): boolean => {
  return !!(
    authSession.getToken() &&
    authSession.getUser()
  );
};

const getStorageKey = (): string => {
  const customer = authSession.getUser();

  return customer && authSession.getToken()
    ? `${CART_PREFIX}_${customer._id}`
    : `${CART_PREFIX}_guest`;
};

const getLocalItems = (): CartItem[] => {
  try {
    const value = localStorage.getItem(
      getStorageKey(),
    );

    if (!value) {
      return [];
    }

    const items: unknown = JSON.parse(value);

    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
};

const saveLocalItems = (
  items: CartItem[],
): void => {
  localStorage.setItem(
    getStorageKey(),
    JSON.stringify(items),
  );

  notifyCartChange();
};

const getAvailableCopies = (
  book: Book | undefined,
  format: BookFormat,
): number => {
  return book?.formats[format]?.availableCopies ?? 0;
};

const migrateGuestCartToUser = async (): Promise<void> => {
  const guestKey = `${CART_PREFIX}_guest`;

  const guestItems = localStorage.getItem(guestKey);

  if (!guestItems) {
    return;
  }

  const token = authSession.getToken();
  const customerId = authSession.getUser()?._id;

  try {
    const items: CartItem[] = JSON.parse(guestItems);

    if (!Array.isArray(items) || !items.length) {
      return;
    }

    let remainingItems = [...items];

    for (const item of items) {
      if (
        authSession.getToken() !== token ||
        authSession.getUser()?._id !== customerId
      ) {
        break;
      }

      const response = await cartApi.addItem({
        bookId: item.bookId,
        format: item.format,
        quantity: item.quantity,
      });

      if (!response.success) {
        throw new Error(
          response.message ||
            "Failed to migrate guest cart.",
        );
      }

      remainingItems = remainingItems.slice(1);

      if (remainingItems.length === 0) {
        localStorage.removeItem(guestKey);
      } else {
        localStorage.setItem(
          guestKey,
          JSON.stringify(remainingItems),
        );
      }
    }
  } finally {
    notifyCartChange();
  }
};

let migrationPromise: Promise<void> | null = null;

export const cartStore = {
  async getItems(): Promise<CartItem[]> {
  if (isAuthenticated()) {
    const response = await cartApi.getCart();

    if (!response.success || !response.data) {
      throw new Error(
        response.message ||
          "Failed to load rental cart.",
      );
    }

    return response.data.items.map((item): CartItem => {
      const format = item.format;

      if (!isBookFormat(format)) {
        throw new Error(
          `Invalid book format: ${format}`,
        );
      }

      return {
        ...item,
        format,
      };
    });
  }

  return getLocalItems();
},

  async getCount(): Promise<number> {
    const items = await this.getItems();

    return items.reduce(
      (total, item) => total + item.quantity,
      0,
    );
  },

  async addItem(
    book: Book,
    format: BookFormat,
    quantity: number,
  ): Promise<void> {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid rental quantity.");
    }

    const availableCopies = getAvailableCopies(
      book,
      format,
    );

    if (availableCopies < 1) {
      throw new Error(
        "This book format is currently unavailable.",
      );
    }

    if (isAuthenticated()) {
      const response = await cartApi.addItem({
        bookId: book._id,
        format,
        quantity,
      });

      if (!response.success) {
        throw new Error(
          response.message ||
            "Failed to add item to cart.",
        );
      }

      notifyCartChange();

      return;
    }

    // Guest cart
    const items = getLocalItems();

    const existingItem = items.find(
      (item) =>
        item.bookId === book._id &&
        item.format === format,
    );

    const newQuantity =
      (existingItem?.quantity ?? 0) + quantity;

    if (newQuantity > availableCopies) {
      throw new Error(
        `Only ${availableCopies} copies are available for this format.`,
      );
    }

    if (existingItem) {
      const updatedItems = items.map((item) =>
        item.bookId === book._id &&
        item.format === format
          ? {
              ...item,
              book,
              quantity: newQuantity,
            }
          : item,
      );

      saveLocalItems(updatedItems);

      return;
    }

    saveLocalItems([
      ...items,
      {
        bookId: book._id,
        book,
        format,
        quantity,
      },
    ]);
  },

  async updateQuantity(
    bookId: string,
    format: BookFormat,
    quantity: number,
  ): Promise<void> {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid rental quantity.");
    }

    if (isAuthenticated()) {
      const response = await cartApi.updateQuantity({
        bookId,
        format,
        quantity,
      });

      if (!response.success) {
        throw new Error(
          response.message ||
            "Failed to update cart.",
        );
      }

      notifyCartChange();

      return;
    }

    // Guest cart
    const items = getLocalItems();

    const existingItem = items.find(
      (item) =>
        item.bookId === bookId &&
        item.format === format,
    );

    if (!existingItem) {
      throw new Error("Cart item not found.");
    }

    const availableCopies = getAvailableCopies(
      existingItem.book,
      format,
    );

    if (quantity > availableCopies) {
      throw new Error(
        `Only ${availableCopies} copies are available.`,
      );
    }

    saveLocalItems(
      items.map((item) =>
        item.bookId === bookId &&
        item.format === format
          ? {
              ...item,
              quantity,
            }
          : item,
      ),
    );
  },

  async removeItem(
    bookId: string,
    format: BookFormat,
  ): Promise<void> {
    if (isAuthenticated()) {
      await cartApi.removeItem(bookId, format);

      notifyCartChange();

      return;
    }

    // Guest cart
    saveLocalItems(
      getLocalItems().filter(
        (item) =>
          !(
            item.bookId === bookId &&
            item.format === format
          ),
      ),
    );
  },

  async clear(): Promise<void> {
    if (isAuthenticated()) {
      await cartApi.clearCart();

      notifyCartChange();

      return;
    }

    saveLocalItems([]);
  },

  subscribe(callback: () => void): () => void {
    window.addEventListener(
      CART_EVENT,
      callback,
    );

    window.addEventListener(
      AUTH_EVENT,
      callback,
    );

    window.addEventListener(
      "storage",
      callback,
    );

    return () => {
      window.removeEventListener(
        CART_EVENT,
        callback,
      );

      window.removeEventListener(
        AUTH_EVENT,
        callback,
      );

      window.removeEventListener(
        "storage",
        callback,
      );
    };
  },

  async migrateGuestCart(): Promise<void> {
    if (!isAuthenticated()) {
      return;
    }

    if (migrationPromise) {
      return migrationPromise;
    }

    migrationPromise = migrateGuestCartToUser()
      .finally(() => {
        migrationPromise = null;
      });

    return migrationPromise;
  },
};
