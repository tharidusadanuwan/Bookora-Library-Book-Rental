import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CalendarDays,
  Minus,
  Plus,
  ShoppingCart,
  ShieldCheck,
  Package,
  LoaderCircle,
  AlertCircle,
  UserRound,
  Lock,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";

import { BookCover } from "../../components/books/BookCover";
import { BookCard } from "../../components/books/BookCard";
import { AuthModal } from "../../components/auth/AuthModal";

import { bookApi } from "../../api/book.api";
import { cartStore } from "../../store/cart.store";
import { authSession } from "../../api/auth.session";
import { authApi } from "../../api/auth.api";

import {
  BOOK_FORMATS,
  DEFAULT_BOOK_FILTERS,
  type Book,
  type BookFormat,
} from "../../types/book.types";

const RELATED_BOOKS_LIMIT = 6;

// Inline login form for modal
const LoginForm = ({ onSuccess }: { onSuccess: () => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      });

      if (!response.success || !response.data.accessToken) {
        throw new Error(response.message || "Login failed.");
      }

      authSession.save(response.data.accessToken, response.data.user);
      onSuccess();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `
    h-12 w-full rounded-lg
    border border-[#c4d7d1]
    bg-[#f5f7f8] pl-12 pr-4
    text-sm text-[#0e4b53]
    outline-none
    focus:border-[#0f6e6a]
    focus:ring-2 focus:ring-[#0f6e6a]/10
    disabled:opacity-60
  `;

  const labelClass = "mb-2 block text-sm font-semibold text-[#0e4b53]";

  const iconClass = "absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0f6e6a]";

  return (
    <form className="space-y-5" onSubmit={handleLogin}>
      {error && (
        <div
          role="alert"
          className="
            mb-5 flex items-start gap-3
            rounded-lg border border-red-200
            bg-red-50 p-3 text-sm text-red-700
          "
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Email */}
      <div>
        <label htmlFor="modal-login-email" className={labelClass}>
          Email address
        </label>
        <div className="relative">
          <Mail className={iconClass} />
          <input
            id="modal-login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            disabled={loading}
            required
            className={inputClass}
          />
        </div>
      </div>

      {/* Password */}
      <div>
        <label htmlFor="modal-login-password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <Lock className={iconClass} />
          <input
            id="modal-login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
            required
            className={`${inputClass} !pr-12`}
          />
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-500"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="
          flex h-12 w-full items-center
          justify-center gap-2 rounded-lg
          bg-[#0f6e6a] text-sm font-semibold
          text-white transition-colors
          hover:bg-[#0e4b53]
          disabled:cursor-not-allowed
          disabled:opacity-60
        "
      >
        {loading ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Signing in...
          </>
        ) : (
          "Sign In"
        )}
      </button>
    </form>
  );
};

interface BookDetailsContentProps {
  book: Book;
}

// Main book details
const BookDetailsContent = ({
  book,
}: BookDetailsContentProps) => {
  const [selectedFormat, setSelectedFormat] =
    useState<BookFormat | "">(
      () =>
        BOOK_FORMATS.find(
          (format) =>
            (book.formats[format]?.availableCopies ?? 0) > 0,
        ) ??
        BOOK_FORMATS.find(
          (format) => Boolean(book.formats[format]),
        ) ??
        "",
    );

  const [quantity, setQuantity] = useState(1);

  const [cartError, setCartError] = useState("");
  const [cartSuccess, setCartSuccess] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingAddToCart, setPendingAddToCart] = useState<{ format: BookFormat; quantity: number } | null>(null);

  const availableCopies = selectedFormat
    ? book.formats[selectedFormat]?.availableCopies ?? 0
    : 0;

  const isAvailable = availableCopies > 0;

  // Change selected book format
  const handleFormatChange = (format: BookFormat) => {
    setSelectedFormat(format);
    setQuantity(1);
    setCartError("");
    setCartSuccess("");
  };

  // Add selected book to rental cart
  const handleAddToCart = async () => {
    if (isAdding) return;

    setCartError("");
    setCartSuccess("");

    if (!selectedFormat || !isAvailable) {
      setCartError(
        "Please select an available book format.",
      );
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > availableCopies
    ) {
      setCartError(
        "Please select a valid quantity.",
      );
      return;
    }

    // Check authentication
    const token = authSession.getToken();
    if (!token) {
      // Store the pending cart addition and show login modal
      setPendingAddToCart({ format: selectedFormat, quantity });
      setShowAuthModal(true);
      return;
    }

    setIsAdding(true);

    try {
      await cartStore.addItem(
        book,
        selectedFormat,
        quantity,
      );

      setCartSuccess(
        "Book added to your rental cart successfully.",
      );
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : "Unable to add book to your rental cart.",
      );
    } finally {
      setIsAdding(false);
    }
  };

  // Handle successful authentication
  const handleAuthSuccess = () => {
    setShowAuthModal(false);
    if (pendingAddToCart) {
      setPendingAddToCart(null);
      // Re-attempt adding to cart after successful auth
      handleAddToCart();
    }
  };

  // Render the login modal when needed
  const authModalContent = showAuthModal ? (
    <AuthModal title="Sign in to add to cart">
      <div className="w-full">
        <div className="mb-6 p-4 rounded-xl bg-[#e8f1f1]">
          <div className="flex items-center gap-3">
            <UserRound className="h-6 w-6 text-[#0f6e6a]" />
            <div>
              <p className="font-semibold text-[#0e4b53]">Sign in required</p>
              <p className="text-sm text-neutral-500">
                Please sign in to add books to your rental cart.
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm text-neutral-600">
            You were trying to add <strong>{book.title}</strong> ({pendingAddToCart?.format}) to your cart.
          </p>
        </div>
        <LoginForm onSuccess={handleAuthSuccess} />
      </div>
    </AuthModal>
  ) : null;

  return (
    <>
      {authModalContent}
      {/* Main Book Information */}
      <section
        className="
          grid overflow-hidden rounded-2xl
          border border-[#c4d7d1] bg-white
          md:grid-cols-[40%_60%]
        "
      >
        {/* Book Cover Section */}
        <div
          className="
            flex items-center justify-center
            bg-[#e8f1f1] px-8 py-12
            sm:p-12
          "
        >
          <div className="w-full max-w-[250px]">
            <BookCover book={book} />
          </div>
        </div>

        {/* Book Information */}
        <div className="min-w-0 p-6 sm:p-8 lg:p-10">

          {/* Category */}
          <Link
            to={`/books?category=${encodeURIComponent(
              book.category,
            )}`}
            className="
              inline-flex rounded-full
              bg-[#e8f1f1] px-3 py-1.5
              text-xs font-semibold
              text-[#0f6e6a]
              transition-colors
              hover:bg-[#c4d7d1]
            "
          >
            {book.category}
          </Link>

          {/* Book Title */}
          <h1
            className="
              mt-4 text-3xl font-bold
              leading-tight tracking-tight
              text-[#0e4b53] lg:text-4xl
            "
          >
            {book.title}
          </h1>

          {/* Author */}
          <p className="mt-3 text-sm text-neutral-500">
            By{" "}

            <span className="font-semibold text-[#0e4b53]">
              {book.author}
            </span>
          </p>

          {/* Description */}
          <p className="mt-6 text-sm leading-7 text-neutral-600">
            {book.description}
          </p>

          <div className="my-6 border-t border-[#c4d7d1]/60" />

          {/* Book Format Selection */}
          <fieldset disabled={isAdding}>
            <legend className="mb-4 text-sm font-bold text-[#0e4b53]">
              Select Book Format
            </legend>

            <div className="grid gap-3 sm:grid-cols-2">
              {BOOK_FORMATS.filter(
                (format) => book.formats[format],
              ).map((format) => {
                const inventory = book.formats[format];

                const copies =
                  inventory?.availableCopies ?? 0;

                const active =
                  selectedFormat === format;

                return (
                  <button
                    key={format}
                    type="button"
                    aria-pressed={active}
                    disabled={copies <= 0 || isAdding}
                    onClick={() =>
                      handleFormatChange(format)
                    }
                    className={`
                      rounded-xl border p-4
                      text-left transition-colors
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                      ${
                        active
                          ? "border-[#0f6e6a] bg-[#e8f1f1] ring-1 ring-[#0f6e6a]"
                          : "border-[#c4d7d1] bg-white hover:bg-[#f5f7f8]"
                      }
                    `}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0e4b53]">
                        {format}
                      </span>

                      {active && (
                        <CheckCircle2 className="h-4 w-4 text-[#0f6e6a]" />
                      )}
                    </div>

                    <p
                      className={`
                        mt-2 text-xs
                        ${
                          copies > 0
                            ? "text-[#0f6e6a]"
                            : "text-red-500"
                        }
                      `}
                    >
                      {copies > 0
                        ? `${copies} copies available`
                        : "Currently unavailable"}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Quantity Selection */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

            <div>
              <p className="text-sm font-bold text-[#0e4b53]">
                Quantity
              </p>

              <p className="mt-1 text-xs text-neutral-500">
                {availableCopies} available
              </p>
            </div>

            <div
              className="
                flex items-center overflow-hidden
                rounded-lg border border-[#c4d7d1]
              "
            >
              {/* Decrease Quantity */}
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={
                  quantity <= 1 ||
                  !isAvailable ||
                  isAdding
                }
                onClick={() => {
                  setQuantity((value) =>
                    Math.max(1, value - 1),
                  );

                  setCartError("");
                  setCartSuccess("");
                }}
                className="
                  flex h-10 w-10 items-center
                  justify-center text-[#0e4b53]
                  hover:bg-[#e8f1f1]
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <Minus className="h-4 w-4" />
              </button>

              {/* Current Quantity */}
              <span
                aria-live="polite"
                className="
                  flex h-10 w-12 items-center
                  justify-center border-x
                  border-[#c4d7d1]
                  text-sm font-bold text-[#0e4b53]
                "
              >
                {isAvailable ? quantity : 0}
              </span>

              {/* Increase Quantity */}
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={
                  !isAvailable ||
                  quantity >= availableCopies ||
                  isAdding
                }
                onClick={() => {
                  setQuantity((value) =>
                    Math.min(
                      availableCopies,
                      value + 1,
                    ),
                  );

                  setCartError("");
                  setCartSuccess("");
                }}
                className="
                  flex h-10 w-10 items-center
                  justify-center text-[#0e4b53]
                  hover:bg-[#e8f1f1]
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Rental Information */}
          <div className="mt-6 flex items-center gap-3 rounded-xl bg-[#f5f7f8] p-4">

            <CalendarDays className="h-6 w-6 shrink-0 text-[#0f6e6a]" />

            <div>
              <p className="text-sm font-semibold text-[#0e4b53]">
                14-Day Rental Period
              </p>

              <p className="mt-1 text-xs text-neutral-500">
                Enjoy your book and return it before
                the due date.
              </p>
            </div>

          </div>

          {/* Add to Rental Cart */}
          <button
            type="button"
            disabled={
              !isAvailable ||
              !selectedFormat ||
              quantity > availableCopies ||
              isAdding
            }
            onClick={() => void handleAddToCart()}
            className="
              mt-6 flex min-h-12 w-full
              items-center justify-center gap-3
              rounded-xl bg-[#0f6e6a]
              px-5 py-3 text-sm font-semibold
              text-white transition-colors
              hover:bg-[#0e4b53]
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            {isAdding ? (
              <LoaderCircle className="h-5 w-5 animate-spin" />
            ) : (
              <ShoppingCart className="h-5 w-5" />
            )}

            {isAdding
              ? "Adding to Cart..."
              : isAvailable
                ? "Add to Rental Cart"
                : "Currently Unavailable"}
          </button>

          {/* Cart Error Message */}
          {cartError && (
            <div
              role="alert"
              className="
                mt-4 flex items-start gap-3
                rounded-xl border border-red-200
                bg-red-50 p-4 text-sm text-red-600
              "
            >
              <AlertCircle className="h-5 w-5 shrink-0" />

              <p>{cartError}</p>
            </div>
          )}

          {/* Cart Success Message */}
          {cartSuccess && (
            <div
              role="status"
              className="
                mt-4 flex flex-wrap items-center
                justify-between gap-4 rounded-xl
                border border-[#c4d7d1]
                bg-[#e8f1f1] p-4
              "
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0f6e6a]" />

                <p className="text-sm font-medium text-[#0e4b53]">
                  {cartSuccess}
                </p>
              </div>

              <Link
                to="/cart"
                className="
                  inline-flex items-center gap-2
                  text-sm font-semibold text-[#0f6e6a]
                  hover:underline
                "
              >
                View Cart

                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

        </div>
      </section>

      {/* Rental Benefits */}
      <section
        className="
          mt-6 grid gap-4 rounded-2xl
          border border-[#c4d7d1]/60
          bg-[#e8f1f1] p-6
          sm:grid-cols-3
        "
      >
        {[
          {
            icon: CalendarDays,
            title: "Flexible Rental",
            description: "Convenient rental period",
          },
          {
            icon: Package,
            title: "Multiple Formats",
            description: "Choose your preferred format",
          },
          {
            icon: ShieldCheck,
            title: "Secure & Reliable",
            description: "Safe rental experience",
          },
        ].map(
          ({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-center gap-3"
            >
              <Icon className="h-8 w-8 shrink-0 text-[#0f6e6a]" />

              <div>
                <h2 className="text-sm font-bold text-[#0e4b53]">
                  {title}
                </h2>

                <p className="mt-1 text-xs text-neutral-600">
                  {description}
                </p>
              </div>
            </div>
          ),
        )}
      </section>
    </>
  );
};

// Related Books Section
const RelatedBooks = ({
  book,
}: BookDetailsContentProps) => {
  const [relatedBooks, setRelatedBooks] =
    useState<Book[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRelatedBooks() {
      setLoading(true);
      setError("");

      try {
        const result = await bookApi.getAll(
          {
            ...DEFAULT_BOOK_FILTERS,
            category: book.category,
          },
          1,
          RELATED_BOOKS_LIMIT + 1,
          controller.signal,
        );

        // Exclude the currently selected book.
        // Only show books from the same category.
        const filteredBooks = result.books
          .filter(
            (item) =>
              item._id !== book._id &&
              item.category === book.category,
          )
          .slice(0, RELATED_BOOKS_LIMIT);

        if (!controller.signal.aborted) {
          setRelatedBooks(filteredBooks);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load related books.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void loadRelatedBooks();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [book._id, book.category, retryCount]);

  return (
    <section
      id="related-books"
      aria-labelledby="related-books-title"
      className="
        mt-12 border-t border-[#c4d7d1]/60
        pt-8 sm:mt-16 sm:pt-10
      "
    >
      {/* Related Books Header */}
      <div
        className="
          mb-6 flex flex-wrap items-center
          justify-between gap-4
        "
      >
        <div>
          <h2
            id="related-books-title"
            className="
              text-2xl font-bold tracking-tight
              text-[#0e4b53] md:text-3xl
            "
          >
            Related Books
          </h2>

          <p className="mt-2 text-sm text-neutral-500">
            Explore more books in{" "}

            <span className="font-semibold text-[#0f6e6a]">
              {book.category}
            </span>
          </p>
        </div>

        <Link
          to={`/books?category=${encodeURIComponent(
            book.category,
          )}`}
          className="
            inline-flex items-center gap-2
            text-sm font-semibold text-[#0f6e6a]
            hover:text-[#0e4b53]
          "
        >
          View All

          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          className="
            flex min-h-[180px] flex-col
            items-center justify-center gap-3
            rounded-xl bg-[#e8f1f1]
          "
        >
          <LoaderCircle className="h-8 w-8 animate-spin text-[#0f6e6a]" />

          <p className="text-sm text-[#0e4b53]">
            Loading related books...
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div
          role="alert"
          className="
            rounded-xl border border-[#c4d7d1]
            bg-white p-6 text-center
          "
        >
          <p className="text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              setRetryCount((count) => count + 1)
            }
            className="
              mt-4 rounded-lg bg-[#0f6e6a]
              px-4 py-2 text-sm font-semibold
              text-white hover:bg-[#0e4b53]
            "
          >
            Try Again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading &&
        !error &&
        relatedBooks.length === 0 && (
          <div
            className="
              flex flex-col items-center
              justify-center gap-3 rounded-xl
              bg-[#e8f1f1] px-6 py-10
              text-center
            "
          >
            <BookOpen className="h-10 w-10 text-[#0f6e6a]" />

            <h3 className="font-semibold text-[#0e4b53]">
              No Related Books Yet
            </h3>

            <p className="text-sm text-neutral-500">
              More books in this category will
              appear here soon.
            </p>

            <Link
              to="/books"
              className="
                mt-2 text-sm font-semibold
                text-[#0f6e6a] hover:underline
              "
            >
              Explore All Books
            </Link>
          </div>
        )}

      {/* Related Book Cards */}
      {!loading &&
        !error &&
        relatedBooks.length > 0 && (
          <div
            className="
              grid grid-cols-1 gap-4
              min-[420px]:grid-cols-2
              sm:gap-5 lg:grid-cols-3
            "
          >
            {relatedBooks.map((relatedBook) => (
              <BookCard
                key={relatedBook._id}
                book={relatedBook}
              />
            ))}
          </div>
        )}
    </section>
  );
};

// Main Book Details Page
export const BookDetailsPage = () => {
  const { id } = useParams();

  const [book, setBook] = useState<Book | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Load book details from MongoDB through the API.
  useEffect(() => {
    const controller = new AbortController();

    async function loadBook() {
      setLoading(true);
      setBook(null);
      setError("");

      try {
        if (!id) {
          throw new Error("Missing book ID.");
        }

        const result = await bookApi.getById(
          id,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setBook(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load book.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void loadBook();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [id, retryCount]);

  // Scroll to the top when opening another book.
  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }, [id]);

  const currentBook =
    book && book._id === id ? book : null;

  return (
    <main className="w-full py-8 sm:py-12">

      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="
          mb-6 flex flex-wrap items-center
          gap-2 text-sm
        "
      >
        <Link
          to="/books"
          className="
            font-semibold text-[#0f6e6a]
            transition-colors
            hover:text-[#0e4b53]
            hover:underline
          "
        >
          Books
        </Link>

        <span
          aria-hidden="true"
          className="text-neutral-400"
        >
          /
        </span>

        <span
          aria-current="page"
          className="font-medium text-[#0e4b53]"
        >
          {currentBook?.title ?? "Book Details"}
        </span>
      </nav>

      {/* Loading State */}
      {loading ? (
        <div
          role="status"
          className="
            flex min-h-[400px] flex-col
            items-center justify-center gap-4
            rounded-2xl border border-[#c4d7d1]
            bg-white
          "
        >
          <LoaderCircle className="h-10 w-10 animate-spin text-[#0f6e6a]" />

          <p className="text-sm text-[#0e4b53]">
            Loading book details...
          </p>
        </div>
      ) : currentBook ? (
        <div key={currentBook._id}>

          {/* Main Book Details */}
          <BookDetailsContent book={currentBook} />

          {/* Related Books */}
          <RelatedBooks book={currentBook} />

        </div>
      ) : (
        /* Book Error State */
        <div
          className="
            flex min-h-[400px] flex-col
            items-center justify-center
            rounded-2xl border border-[#c4d7d1]
            bg-white p-8 text-center
          "
        >
          <BookOpen className="mb-5 h-16 w-16 text-[#0f6e6a]" />

          <h1 className="text-2xl font-bold text-[#0e4b53]">
            Unable to Load Book
          </h1>

          <p className="mt-3 text-sm text-neutral-500">
            {error ||
              "The book you are looking for is unavailable or does not exist."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">

            <button
              type="button"
              onClick={() =>
                setRetryCount((count) => count + 1)
              }
              className="
                rounded-lg border border-[#0f6e6a]
                px-6 py-3 text-sm font-semibold
                text-[#0f6e6a] hover:bg-[#e8f1f1]
              "
            >
              Try Again
            </button>

            <Link
              to="/books"
              className="
                rounded-lg bg-[#0f6e6a]
                px-6 py-3 text-sm font-semibold
                text-white hover:bg-[#0e4b53]
              "
            >
              Browse Books
            </Link>

          </div>
        </div>
      )}
    </main>
  );
};