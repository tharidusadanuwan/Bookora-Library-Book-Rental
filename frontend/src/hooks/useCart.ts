
import {
  useEffect,
  useState,
  useCallback,
} from "react";

import { cartStore } from "../store/cart.store";

import { authSession } from "../api/auth.session";

import { calculateCartTotals } from "../config/rental.config";

import type {
  Book,
  BookFormat,
} from "../types/book.types";

import type { CartItem } from "../types/cart.types";

const getSessionKey = (): string => {
  const customer = authSession.getUser();

  return authSession.getToken() && customer
    ? customer._id
    : "guest";
};

export const useCart = () => {
  const [snapshot, setSnapshot] = useState<{
    owner: string;
    items: CartItem[];
  } | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    let requestId = 0;

    const loadItems = async () => {
      const currentRequest = ++requestId;
      const owner = getSessionKey();

      try {
        const cartItems = await cartStore.getItems();

        if (
          mounted &&
          currentRequest === requestId &&
          owner === getSessionKey()
        ) {
          setSnapshot({
            owner,
            items: cartItems,
          });

          setError("");
        }
      } catch (err) {
        if (
          mounted &&
          currentRequest === requestId &&
          owner === getSessionKey()
        ) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load rental cart.",
          );
        }
      } finally {
        if (
          mounted &&
          currentRequest === requestId &&
          owner === getSessionKey()
        ) {
          setLoading(false);
        }
      }
    };

    const unsubscribe = cartStore.subscribe(() => {
      setLoading(true);
      void loadItems();
    });

    const timer = window.setTimeout(() => {
      void loadItems();
    }, 0);

    return () => {
      mounted = false;
      requestId++;

      window.clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const items =
    snapshot?.owner === getSessionKey()
      ? snapshot.items
      : [];

  const totals = calculateCartTotals(items);

  const addItem = useCallback(
    async (
      book: Book,
      format: BookFormat,
      quantity: number,
    ): Promise<void> => {
      await cartStore.addItem(
        book,
        format,
        quantity,
      );
    },
    [],
  );

  const updateQuantity = useCallback(
    async (
      bookId: string,
      format: BookFormat,
      quantity: number,
    ): Promise<void> => {
      await cartStore.updateQuantity(
        bookId,
        format,
        quantity,
      );
    },
    [],
  );

  const removeItem = useCallback(
    async (
      bookId: string,
      format: BookFormat,
    ): Promise<void> => {
      await cartStore.removeItem(
        bookId,
        format,
      );
    },
    [],
  );

  const clearCart = useCallback(
    async (): Promise<void> => {
      await cartStore.clear();
    },
    [],
  );

  return {
    items,
    totals,
    loading,
    error,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };
};
