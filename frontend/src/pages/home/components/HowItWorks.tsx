import { Link } from "react-router-dom";

import {
  BookOpen,
  ShoppingCart,
  CreditCard,
  CalendarCheck,
  CalendarDays,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

const rentalSteps = [
  {
    number: "01",
    icon: BookOpen,
    title: "Discover Your Books",
    description:
      "Explore our collection and find your favorite books across different categories.",
  },
  {
    number: "02",
    icon: ShoppingCart,
    title: "Choose & Rent",
    description:
      "Select your preferred book format and quantity, then add it to your rental cart.",
  },
  {
    number: "03",
    icon: CreditCard,
    title: "Complete Checkout",
    description:
      "Review your rental details, rental fees and refundable deposit before confirming your order.",
  },
  {
    number: "04",
    icon: CalendarCheck,
    title: "Read & Return",
    description:
      "Enjoy your favorite books for 14 days and return them before the rental due date.",
  },
];

export const HowItWorks = () => {
  return (
    <section
      id="how-it-works"
      className="
        w-full scroll-mt-24
        bg-[#e8f1f1]/50
        py-12 sm:py-16 lg:py-20
      "
    >
      <div
        className="
          mx-auto w-full max-w-[1440px]
          px-5 sm:px-8 lg:px-12
        "
      >
        {/* Section Header */}
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p
            className="
              mb-3 text-xs font-bold
              uppercase tracking-[0.2em]
              text-[#0f6e6a]
            "
          >
            Simple · Affordable · Convenient
          </p>

          <h2
            className="
              text-3xl font-bold tracking-tight
              text-[#0e4b53]
              sm:text-4xl
            "
          >
            How It Works
          </h2>

          <p
            className="
              mt-4 text-sm leading-relaxed
              text-neutral-600 sm:text-base
            "
          >
            A simple and affordable book rental experience.
            Your next great read is just four simple steps away.
          </p>
        </div>

        {/* Rental Process Cards */}
        <div
          className="
            grid grid-cols-1 gap-5
            sm:grid-cols-2
            lg:grid-cols-4
          "
        >
          {rentalSteps.map((step) => {
            const Icon = step.icon;

            return (
              <article
                key={step.number}
                className="
                  group relative flex h-full
                  flex-col overflow-hidden
                  rounded-2xl border
                  border-[#c4d7d1]/70
                  bg-white p-6
                  transition-all duration-300
                  hover:-translate-y-1
                  hover:border-[#0f6e6a]/40
                  hover:shadow-lg
                  lg:p-7
                "
              >
                {/* Icon and Step Number */}
                <div className="mb-6 flex items-center justify-between">
                  <div
                    className="
                      flex h-14 w-14
                      items-center justify-center
                      rounded-xl bg-[#e0eeeb]
                      text-[#0f6e6a]
                      transition-colors duration-300
                      group-hover:bg-[#0f6e6a]
                      group-hover:text-white
                    "
                  >
                    <Icon
                      className="h-7 w-7"
                      strokeWidth={1.7}
                    />
                  </div>

                  <span
                    aria-hidden="true"
                    className="
                      text-4xl font-bold
                      tracking-tight text-[#c4d7d1]
                    "
                  >
                    {step.number}
                  </span>
                </div>

                {/* Step Label */}
                <p
                  className="
                    mb-2 text-[10px] font-bold
                    uppercase tracking-[0.18em]
                    text-[#0f6e6a]
                  "
                >
                  Step {step.number}
                </p>

                {/* Step Title */}
                <h3
                  className="
                    text-lg font-bold
                    leading-tight text-[#0e4b53]
                  "
                >
                  {step.title}
                </h3>

                {/* Step Description */}
                <p
                  className="
                    mt-3 text-sm leading-6
                    text-neutral-600
                  "
                >
                  {step.description}
                </p>

                {/* Decorative Bottom Line */}
                <div
                  aria-hidden="true"
                  className="
                    absolute bottom-0 left-0
                    h-1 w-0 rounded-full
                    bg-[#0f6e6a]
                    transition-all duration-300
                    group-hover:w-full
                  "
                />
              </article>
            );
          })}
        </div>

        {/* Rental Information */}
        <div
          className="
            mt-8 grid grid-cols-1
            overflow-hidden rounded-2xl
            border border-[#c4d7d1]/70
            bg-[#e0eeeb]
            md:grid-cols-2
          "
        >
          {/* Rental Period */}
          <div
            className="
              flex items-center gap-4
              border-b border-[#c4d7d1]
              p-5 sm:p-7
              md:border-b-0 md:border-r
            "
          >
            <div
              className="
                flex h-14 w-14 shrink-0
                items-center justify-center
                rounded-xl bg-white/80
                text-[#0f6e6a]
              "
            >
              <CalendarDays
                className="h-7 w-7"
                strokeWidth={1.7}
              />
            </div>

            <div>
              <h3
                className="
                  text-base font-bold
                  text-[#0e4b53]
                "
              >
                14-Day Rental Period
              </h3>

              <p
                className="
                  mt-1 text-sm leading-relaxed
                  text-neutral-600
                "
              >
                More time to read. Less money to spend.
              </p>
            </div>
          </div>

          {/* Refundable Deposit */}
          <div
            className="
              flex items-center gap-4
              p-5 sm:p-7
            "
          >
            <div
              className="
                flex h-14 w-14 shrink-0
                items-center justify-center
                rounded-xl bg-white/80
                text-[#0f6e6a]
              "
            >
              <ShieldCheck
                className="h-7 w-7"
                strokeWidth={1.7}
              />
            </div>

            <div>
              <h3
                className="
                  text-base font-bold
                  text-[#0e4b53]
                "
              >
                Refundable Deposit
              </h3>

              <p
                className="
                  mt-1 text-sm leading-relaxed
                  text-neutral-600
                "
              >
                Deposits are refundable subject to
                the rental return conditions.
              </p>
            </div>
          </div>
        </div>

        {/* Start Your Reading Journey Banner */}
        <div
          className="
            relative mt-10 w-full
            overflow-hidden rounded-2xl
            bg-gradient-to-r
            from-[#c4d7d1]
            via-[#e0eeeb]
            to-[#b4d8d2]
            sm:mt-12
          "
        >
          <div
            className="
              relative flex flex-col
              items-center gap-5
              px-6 pb-7 pt-5
              text-center
              md:min-h-[150px]
              md:flex-row
              md:gap-6
              md:py-6 md:pl-[23%] md:pr-7
              md:text-left
              lg:min-h-[160px]
              lg:pl-[24%] lg:pr-10
            "
          >
            {/* Book Image */}
            <div
              className="
                pointer-events-none
                relative flex
                h-[140px] w-full
                shrink-0 items-end
                justify-center
                md:absolute md:bottom-0
                md:left-0 md:top-0
                md:h-full md:w-[22%]
              "
            >
              <img
                src="/assets/lot_of_books.png"
                alt="A collection of stacked books"
                loading="lazy"
                className="
                  h-full w-full
                  max-w-[220px]
                  object-contain
                  object-bottom
                  md:max-w-none
                  md:px-3
                  lg:px-5
                "
              />
            </div>

            {/* Banner Text */}
            <div className="min-w-0 flex-1">
              <h3
                className="
                  text-xl font-bold
                  leading-tight tracking-tight
                  text-[#0e4b53]
                  sm:text-2xl
                  lg:text-[26px]
                "
              >
                Start Your Reading Journey Today
              </h3>

              <p
                className="
                  mt-2 text-sm
                  leading-relaxed
                  text-[#0e4b53]
                  sm:text-base
                "
              >
                Create a free account, rent your favorite
                books and enjoy reading without limits.
              </p>
            </div>

            {/* Get Started Button */}
            <Link
              to="/?auth=register"
              className="
                group inline-flex
                min-h-[46px] shrink-0
                items-center justify-center
                gap-3 rounded-xl
                bg-[#0f6e6a]
                px-6 py-3.5
                text-sm font-semibold
                text-white
                transition-colors duration-200
                hover:bg-[#0e4b53]
                focus-visible:outline-2
                focus-visible:outline-offset-4
                focus-visible:outline-[#0f6e6a]
                lg:px-7
              "
            >
              Get Started

              <ArrowRight
                className="
                  h-5 w-5
                  transition-transform duration-200
                  group-hover:translate-x-1
                "
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};