import { useEffect, useState } from "react";

import {
  ChevronLeft,
  ChevronRight,
  Quote,
  BookOpen,
  Pause,
  Play,
} from "lucide-react";

const authors = [
  {
    id: 1,
    name: "James Clear",
    book: "Atomic Habits",
    image: "/assets/authors/james_clear.jpg",
    insight:
      "Small, consistent improvements can lead to remarkable changes over time.",
  },
  {
    id: 2,
    name: "Paulo Coelho",
    book: "The Alchemist",
    image: "/assets/authors/paulo_coelho.jpg",
    insight:
      "Pursuing your dreams requires courage, patience and trust in your own journey.",
  },
  {
    id: 3,
    name: "J.K. Rowling",
    book: "Harry Potter",
    image: "/assets/authors/jk_rowling.jpg",
    insight:
      "Imagination can help us understand others and see possibilities beyond our own experiences.",
  },
];

export const AuthorInsights = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);

  const author = authors[activeIndex]!;

  const nextAuthor = () => {
    setActiveIndex(
      (previous) => (previous + 1) % authors.length,
    );
  };

  const previousAuthor = () => {
    setActiveIndex(
      (previous) =>
        (previous - 1 + authors.length) %
        authors.length,
    );
  };

  // Automatically change author every 7 seconds.
  useEffect(() => {
    if (isPaused || isHovered || hasFocus) return;

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex(
        (previous) =>
          (previous + 1) % authors.length,
      );
    }, 7000);

    return () => window.clearInterval(timer);
  }, [isPaused, isHovered, hasFocus]);

  return (
    <section
      id="author-insights"
      aria-label="Author insights"
      className="
        relative isolate w-full overflow-hidden
        bg-[#0e4b53] py-14
        sm:py-16 lg:py-20
      "
    >
      {/* Background decorative elements */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -left-40 -top-40
          h-112 w-112 rounded-full
          border border-white/5
        "
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -left-28 -top-28
          h-88 w-88 rounded-full
          border border-white/5
        "
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -bottom-56 -right-40
          h-136 w-136 rounded-full
          bg-[#0f6e6a]/40
        "
      />

      <BookOpen
        aria-hidden="true"
        strokeWidth={0.5}
        className="
          pointer-events-none absolute
          -bottom-12 -right-10
          h-72 w-72 rotate-[-20deg]
          text-white/5
        "
      />

      {/* Main container */}
      <div
        className="
          relative z-10 mx-auto
          max-w-7xl px-5
          sm:px-8 lg:px-12
        "
      >
        {/* Section heading */}
        <div className="mb-10 text-center lg:mb-12">

          <div
            className="
              mb-4 inline-flex items-center
              gap-2 rounded-full
              border border-white/15
              bg-white/5 px-4 py-2
            "
          >
            <BookOpen
              size={15}
              className="text-[#c4d7d1]"
            />

            <span
              className="
                text-[10px] font-semibold uppercase
                tracking-[0.2em] text-[#c4d7d1]
              "
            >
              Words That Inspire
            </span>
          </div>

          <h2
            className="
              text-3xl font-bold tracking-tight
              text-white sm:text-4xl
            "
          >
            Wisdom From{" "}

            <span className="text-[#c4d7d1]">
              Great Authors
            </span>
          </h2>

          <p
            className="
              mx-auto mt-4 max-w-xl
              text-sm leading-relaxed
              text-[#c4d7d1] sm:text-base
            "
          >
            Discover timeless insights from the minds
            behind some of the world's most remarkable
            books.
          </p>

        </div>

        {/* Author carousel */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured authors"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setHasFocus(true)}
          onBlurCapture={(event) => {
            if (
              !event.currentTarget.contains(
                event.relatedTarget,
              )
            ) {
              setHasFocus(false);
            }
          }}
          className="
            relative mx-auto max-w-5xl
          "
        >
          {/* Desktop previous button */}
          <button
            type="button"
            aria-label="Previous author"
            onClick={previousAuthor}
            className="
              absolute left-0 top-1/2 z-20
              hidden h-12 w-12
              -translate-y-1/2
              items-center justify-center
              rounded-full border border-white/15
              bg-white/10 text-white
              transition hover:bg-[#0f6e6a]
              focus-visible:outline-2
              focus-visible:outline-white
              lg:flex
            "
          >
            <ChevronLeft size={23} />
          </button>

          {/* Active author */}
          <div
            key={author.id}
            className="
              grid items-center gap-7
              md:grid-cols-[220px_minmax(0,1fr)]
              md:gap-10 lg:mx-20
            "
          >
            {/* Author portrait */}
            <div className="flex flex-col items-center">

              <div className="relative">

                <div
                  className="
                    absolute -inset-3 rounded-full
                    border border-white/15
                  "
                />

                <div
                  className="
                    absolute -inset-6 rounded-full
                    border border-white/5
                  "
                />

                <img
                  src={author.image}
                  alt={author.name}
                  loading="lazy"
                  className="
                    relative h-36 w-36
                    rounded-full
                    border-4 border-[#c4d7d1]
                    bg-[#c4d7d1]
                    object-cover
                    sm:h-44 sm:w-44
                    lg:h-48 lg:w-48
                  "
                />

              </div>

              <p
                className="
                  mt-6 text-xs font-semibold uppercase
                  tracking-[0.2em] text-[#c4d7d1]
                "
              >
                Featured Author
              </p>

            </div>

            {/* Insight card */}
            <div
              aria-live={
                isPaused || hasFocus ? "polite" : "off"
              }
              className="
                relative flex min-h-65
                flex-col items-center justify-center
                overflow-hidden rounded-2xl
                border border-white/20
                bg-[#f5f7f8]
                px-6 py-8 text-center
                sm:px-10 sm:py-10
              "
            >
              {/* Decorative quote */}
              <Quote
                aria-hidden="true"
                size={42}
                strokeWidth={1.5}
                className="mb-5 text-[#0f6e6a]"
              />

              {/* Author insight */}
              <p
                className="
                  max-w-lg text-lg font-medium
                  leading-relaxed text-[#0e4b53]
                  sm:text-xl
                "
              >
                {author.insight}
              </p>

              <div
                className="
                  my-6 h-0.5 w-12
                  rounded-full bg-[#c4d7d1]
                "
              />

              {/* Author information */}
              <h3
                className="
                  text-lg font-bold text-[#0e4b53]
                "
              >
                {author.name}
              </h3>

              <div
                className="
                  mt-2 flex items-center justify-center
                  gap-2 text-sm text-[#0f6e6a]
                "
              >
                <BookOpen
                  size={15}
                  className="shrink-0"
                />

                <span>
                  Author of{" "}

                  <span className="font-semibold">
                    {author.book}
                  </span>
                </span>
              </div>

              <p
                className="
                  mt-3 text-[11px]
                  text-slate-500
                "
              >
                Insight inspired by the author's work
              </p>

            </div>

          </div>

          {/* Desktop next button */}
          <button
            type="button"
            aria-label="Next author"
            onClick={nextAuthor}
            className="
              absolute right-0 top-1/2 z-20
              hidden h-12 w-12
              -translate-y-1/2
              items-center justify-center
              rounded-full border border-white/15
              bg-white/10 text-white
              transition hover:bg-[#0f6e6a]
              focus-visible:outline-2
              focus-visible:outline-white
              lg:flex
            "
          >
            <ChevronRight size={23} />
          </button>

          {/* Mobile navigation */}
          <div
            className="
              mt-6 flex items-center
              justify-center gap-4 lg:hidden
            "
          >
            <button
              type="button"
              aria-label="Previous author"
              onClick={previousAuthor}
              className="
                flex h-10 w-10 items-center
                justify-center rounded-full
                border border-white/15
                bg-white/10 text-white
                hover:bg-[#0f6e6a]
              "
            >
              <ChevronLeft size={20} />
            </button>

            <span className="text-sm text-[#c4d7d1]">
              {activeIndex + 1} / {authors.length}
            </span>

            <button
              type="button"
              aria-label="Next author"
              onClick={nextAuthor}
              className="
                flex h-10 w-10 items-center
                justify-center rounded-full
                border border-white/15
                bg-white/10 text-white
                hover:bg-[#0f6e6a]
              "
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Pagination dots and autoplay control */}
          <div
            className="
              mt-8 flex items-center
              justify-center gap-3
            "
          >
            {authors.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.name}`}
                aria-pressed={activeIndex === index}
                onClick={() => setActiveIndex(index)}
                className="
                  flex h-6 min-w-6 items-center
                  justify-center
                "
              >
                <span
                  className={`
                    h-2 rounded-full transition-all
                    duration-300
                    ${
                      activeIndex === index
                        ? "w-8 bg-[#c4d7d1]"
                        : "w-2 bg-white/30 hover:bg-white/60"
                    }
                  `}
                />
              </button>
            ))}

            <button
              type="button"
              aria-label={
                isPaused
                  ? "Resume automatic slideshow"
                  : "Pause automatic slideshow"
              }
              onClick={() =>
                setIsPaused((previous) => !previous)
              }
              className="
                ml-2 flex h-8 w-8
                items-center justify-center
                rounded-full border border-white/15
                text-[#c4d7d1]
                transition hover:bg-white/10
              "
            >
              {isPaused ? (
                <Play size={13} />
              ) : (
                <Pause size={13} />
              )}
            </button>

          </div>

        </div>

      </div>

    </section>
  );
};