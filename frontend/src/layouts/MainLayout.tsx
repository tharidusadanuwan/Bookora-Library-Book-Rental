
import { Outlet, useLocation } from "react-router-dom";

import { Navbar } from "../components/navigation/Navbar";
import { Footer } from "../components/navigation/Footer";
import { Container } from "../components/common/Container";

export const MainLayout = () => {
  const { pathname } = useLocation();
  const isHomePage = pathname === "/";

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#f5f7f8]">
      <Navbar />

      <div className="w-full flex-1">
        {isHomePage ? (
          <Outlet />
        ) : (
          <Container>
            <Outlet />
          </Container>
        )}
      </div>

      <Footer />
    </div>
  );
};
