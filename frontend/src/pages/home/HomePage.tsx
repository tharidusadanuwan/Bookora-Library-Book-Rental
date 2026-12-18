
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Truck,
  ShieldCheck,
  Play,
} from "lucide-react";

import { ExploreCategories } from "./components/ExploreCategories";

import { NewArrivals } from "./components/NewArrivals";

import { AuthorInsights } from "./components/AuthorInsights";

import { HowItWorks } from "./components/HowItWorks";

const features = [
  {
    icon: BookOpen,
    title: "Wide Collection",
    description: "Browse a variety of books across categories",
  },
  {
    icon: CalendarDays,
    title: "Flexible Rental",
    description: "Rent books for a convenient period",
  },
  {
    icon: Truck,
    title: "Easy Process",
    description: "Add to cart, checkout and start reading",
  },
  {
    icon: ShieldCheck,
    title: "Secure & Reliable",
    description: "Your data and rentals are always safe",
  },
];

export const HomePage = () => {
  return (
    <main className="w-full overflow-hidden bg-[#f5f7f8]">

      {/* Hero Section */}
      <section
        className="
          relative
          isolate
          w-full
          overflow-hidden
          bg-[#eaf2f2]
        "
      >

        {/* Desktop Background Curves */}
        <svg
          viewBox="0 0 1200 340"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
          aria-hidden="true"
        >
          <path
            d="M0 220 C65 240 65 305 175 340 H0 Z"
            fill="#c4d7d1"
          />

          <path
            d="M0 260 C65 280 80 320 150 340 H0 Z"
            fill="#0f6e6a"
            opacity="0.18"
          />

          <path
            d="M660 0 C700 90 570 100 550 210 C530 290 480 320 420 340 H1200 V0 Z"
            fill="#c4d7d1"
          />
        </svg>

        {/* Desktop Hero Image */}
        <div
          className="
            pointer-events-none
            absolute
            inset-y-0
            right-0
            hidden
            w-[61%]
            overflow-hidden
            lg:block
          "
        >
          <img
            src="/assets/Home_image.png"
            alt="Books arranged in a library"
            className="
              absolute
              inset-0
              block
              h-full
              w-full
              object-fill
            "
            fetchPriority="high"
          />
        </div>

        {/* Mobile Background Decoration */}
        <div
          className="
            pointer-events-none
            absolute
            -right-28
            -top-28
            h-64
            w-64
            rounded-full
            bg-[#c4d7d1]/40
            lg:hidden
          "
          aria-hidden="true"
        />

        {/* Hero Content */}
        <div
          className="
            relative
            z-10
            mx-auto
            flex
            w-full
            max-w-[1440px]
            items-center
            px-5
            pb-5
            pt-8
            sm:px-10
            sm:py-12
            lg:min-h-[clamp(380px,34.2vw,600px)]
            lg:px-[7%]
            xl:px-[9.5%]
          "
        >

          <div className="w-full lg:w-[44%]">

            {/* Hero Label */}
            <p
              className="
                mb-4
                flex
                flex-wrap
                items-center
                gap-3
                text-xs
                font-bold
                tracking-wider
                text-[#0f6e6a]
                sm:text-sm
              "
            >
              <span>READ</span>
              <span>·</span>
              <span>BORROW</span>
              <span>·</span>
              <span>RETURN</span>
            </p>

            {/* Hero Heading */}
            <h1
              className="
                text-[28px]
                font-bold
                leading-[1.15]
                tracking-tight
                text-[#0e4b53]
                min-[360px]:text-[32px]
                min-[400px]:text-[36px]
                sm:text-[42px]
                lg:text-[clamp(30px,3.1vw,48px)]
              "
            >
              Your Library,
              <br />
              Anytime, Anywhere
            </h1>

            {/* Hero Description */}
            <p
              className="
                mt-4
                max-w-[480px]
                text-sm
                leading-relaxed
                text-[#0e4b53]
                sm:text-base
              "
            >
              Discover, borrow and enjoy your favorite books. A simple
              and affordable book rental experience.
            </p>

            {/* Hero Buttons */}
            <div
              className="
                mt-6
                grid
                grid-cols-1
                gap-3
                min-[360px]:grid-cols-2
                sm:flex
                sm:flex-wrap
                sm:items-center
                sm:gap-4
              "
            >

              {/* Browse Books Button */}
              <Link
                to="/books"
                className="
                  inline-flex
                  min-h-[48px]
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-[#0f6e6a]
                  px-3
                  py-3.5
                  text-center
                  text-sm
                  font-semibold
                  text-white
                  transition-colors
                  hover:bg-[#0e4b53]
                  sm:px-4
                  xl:px-6
                "
              >
                Browse Books
                <ArrowRight className="h-5 w-5 shrink-0" />
              </Link>

              {/* How It Works Button */}
              <a
                href="#how-it-works"
                className="
                  inline-flex
                  min-h-[48px]
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-[#0f6e6a]
                  px-3
                  py-3.5
                  text-center
                  text-sm
                  font-semibold
                  text-[#0f6e6a]
                  transition-colors
                  hover:bg-[#c4d7d1]
                  sm:px-4
                  xl:px-6
                "
              >
                <Play className="h-4 w-4 shrink-0 fill-current" />
                How It Works
              </a>

            </div>
          </div>
        </div>

        {/* Mobile and Tablet Hero Image */}
        <div
          className="
            relative
            h-[210px]
            w-full
            overflow-hidden
            min-[400px]:h-[240px]
            sm:h-[300px]
            md:h-[360px]
            lg:hidden
          "
        >
          <img
            src="/assets/Home_image.png"
            alt="Books arranged in a library"
            className="
              absolute
              bottom-0
              right-0
              block
              h-full
              w-[160%]
              max-w-none
              object-cover
              object-right-bottom
              sm:w-[140%]
            "
            fetchPriority="high"
          />

          {/* Soft Top Transition */}
          <div
            className="
              pointer-events-none
              absolute
              inset-x-0
              top-0
              h-10
              bg-gradient-to-b
              from-[#eaf2f2]
              to-transparent
            "
            aria-hidden="true"
          />

          {/* Mobile Bottom Curves */}
          <svg
            viewBox="0 0 180 120"
            preserveAspectRatio="none"
            className="
              pointer-events-none
              absolute
              bottom-0
              left-0
              h-[75px]
              w-[110px]
              sm:h-[110px]
              sm:w-[160px]
            "
            aria-hidden="true"
          >
            <path
              d="M0 0 C60 20 50 90 180 120 H0 Z"
              fill="#c4d7d1"
            />

            <path
              d="M0 40 C50 60 70 110 150 120 H0 Z"
              fill="#0f6e6a"
              opacity="0.18"
            />
          </svg>
        </div>
      </section>

      {/* Rental Benefits Section */}
      <section
        className="
    relative
    z-20
    mx-auto
    -mt-4
    w-[92%]
    max-w-[1320px]
    pb-6
    md:w-[88%]
  "
      >
        <div
          className="
            grid
            grid-cols-2
            gap-x-3
            gap-y-5
            rounded-2xl
            bg-[#e8f1f1]
            px-4
            py-5
            sm:gap-6
            sm:px-6
            sm:py-6
            lg:grid-cols-4
            lg:gap-8
            lg:px-10
            lg:py-7
          "
        >
          {features.map(
            ({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="
                  flex
                  min-w-0
                  flex-col
                  items-start
                  gap-2
                  sm:flex-row
                  sm:items-center
                  sm:gap-4
                "
              >
                <Icon
                  strokeWidth={1.8}
                  className="
                    h-8
                    w-8
                    shrink-0
                    text-[#0f6e6a]
                    sm:h-10
                    sm:w-10
                  "
                />

                <div>
                  <h2
                    className="
                      text-xs
                      font-bold
                      leading-snug
                      text-[#0e4b53]
                      min-[400px]:text-sm
                    "
                  >
                    {title}
                  </h2>

                  <p
                    className="
                      mt-1
                      max-w-[190px]
                      text-[11px]
                      leading-relaxed
                      text-[#0e4b53]
                      min-[400px]:text-xs
                      sm:text-[13px]
                    "
                  >
                    {description}
                  </p>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      {/* Explore by Category */}
      <ExploreCategories />

      {/* New Arrivals */}
      <NewArrivals />

      {/* Author Insights Section */}
      <AuthorInsights />

      {/* How It Works */}
      <HowItWorks />

    </main>
  );
};
