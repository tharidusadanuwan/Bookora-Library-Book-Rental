
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
  FaLinkedinIn,
} from "react-icons/fa";

import { env } from "../../config/env";



const CURRENT_YEAR = new Date().getFullYear();

const quickLinks = [
  { label: "Home", to: "/" },
  { label: "Books", to: "/#books" },
  { label: "Categories", to: "/#categories" },
  { label: "How It Works", to: "/#how-it-works" },
];

const supportLinks = [
  "FAQ",
  "Contact Us",
  "Terms & Conditions",
  "Privacy Policy",
];

const socialLinks = [
  { label: "Facebook", icon: FaFacebookF },
  { label: "Instagram", icon: FaInstagram },
  { label: "YouTube", icon: FaYoutube },
  { label: "LinkedIn", icon: FaLinkedinIn },
];

export const Footer = () => (
  <footer className="w-full bg-[#0e4b53] text-white">
    <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12">

      {/* Main Footer */}
      <div className="grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">

        {/* Brand Information */}
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-3"
          >
            <BookOpen
              aria-hidden="true"
              strokeWidth={1.6}
              className="h-11 w-11 text-white"
            />

            <div className="flex flex-col">
              <span className="text-2xl leading-tight font-bold tracking-tight">
                {env.appName}
              </span>

              <span className="text-[11px] font-medium tracking-wide text-[#c4d7d1]">
                Library &amp; Book Rental
              </span>
            </div>
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#c4d7d1]">
            A modern library and book rental platform
            that helps you discover, borrow and read
            your favorite books anytime, anywhere.
          </p>

          <p className="mt-4 text-sm font-semibold text-white">
            Discover. Borrow. Read. Repeat.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h2 className="mb-5 text-base font-semibold">
            Quick Links
          </h2>

          <ul className="space-y-3">
            {quickLinks.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className="text-sm text-[#c4d7d1] transition-colors duration-200 hover:text-white hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Support */}
        <div>
          <h2 className="mb-5 text-base font-semibold">
            Support
          </h2>

          <ul className="space-y-3">
            {supportLinks.map((label) => (
              <li
                key={label}
                className="text-sm text-[#c4d7d1]"
              >
                {label}
              </li>
            ))}
          </ul>
        </div>

        {/* Social Media */}
        <div>
          <h2 className="mb-5 text-base font-semibold">
            Follow Us
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            {socialLinks.map(({ label, icon: Icon }) => (
              <span
                key={label}
                title={`${label} — Coming soon`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <Icon
                  aria-hidden="true"
                  className="h-[18px] w-[18px]"
                />
                <span className="sr-only">
                  {label} — Coming soon
                </span>
              </span>
            ))}
          </div>

          <p className="mt-5 max-w-[220px] text-sm leading-relaxed text-[#c4d7d1]">
            Stay connected with the world of books
            and discover your next great read.
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-[#c4d7d1]/30 py-6 text-center sm:flex-row sm:text-left">

        <p className="text-xs text-[#c4d7d1]">
          © {CURRENT_YEAR} {env.appName}. All rights reserved.
        </p>

        <p className="text-xs text-[#c4d7d1]">
          Discover more. Read more.
        </p>

      </div>
    </div>
  </footer>
);
