import type {
  Book,
  BookCategory,
} from "../types/book.types";

const titles: {
  title: string;
  author: string;
  category: BookCategory;
  description: string;
}[] = [
  {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    category: "Fiction",
    description:
      "A classic story of ambition, wealth, love and the American dream.",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    category: "Non-Fiction",
    description:
      "Explore how small everyday habits can create meaningful long-term changes.",
  },
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    category: "Academic",
    description:
      "Learn practical principles for writing readable and maintainable software.",
  },
  {
    title: "Batman: Year One",
    author: "Frank Miller",
    category: "Comics",
    description:
      "Discover the early adventures of Batman in Gotham City.",
  },
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Fiction",
    description:
      "A timeless novel exploring relationships, society and personal growth.",
  },
  {
    title: "Deep Work",
    author: "Cal Newport",
    category: "Non-Fiction",
    description:
      "Discover strategies for improving focus and working without distractions.",
  },
  {
    title: "Introduction to Algorithms",
    author: "Thomas H. Cormen and others",
    category: "Academic",
    description:
      "A comprehensive introduction to algorithms and computational problem solving.",
  },
  {
    title: "Watchmen",
    author: "Alan Moore",
    category: "Comics",
    description:
      "A graphic novel exploring superheroes, morality and society.",
  },
  {
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    category: "Fiction",
    description:
      "An adventurous journey through a magical world of unexpected discoveries.",
  },
  {
    title: "The Psychology of Money",
    author: "Morgan Housel",
    category: "Non-Fiction",
    description:
      "Explore the relationship between human behavior and financial decisions.",
  },
  {
    title: "Design Patterns",
    author: "Erich Gamma and others",
    category: "Academic",
    description:
      "Reusable design solutions for object-oriented software development.",
  },
  {
    title: "Superman: Birthright",
    author: "Mark Waid",
    category: "Comics",
    description:
      "A modern retelling of Superman's origins and his journey as a hero.",
  },
];

export const mockBooks: Book[] = titles.map(
  (book, index) => ({
    ...book,

    _id: (index + 1)
      .toString(16)
      .padStart(24, "0"),

    coverImageId: null,

    formats: {
      Hardcover: {
        totalCopies: 5,
        availableCopies: index % 4 === 0 ? 0 : 3,
      },

      Paperback: {
        totalCopies: 8,
        availableCopies: index % 5 === 0 ? 0 : 5,
      },

      ...(index % 2 === 0
        ? {
            "E-Book": {
              totalCopies: 10,
              availableCopies: 8,
            },
          }
        : {}),
    },
  }),
);