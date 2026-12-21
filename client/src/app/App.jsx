import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Loader from "../components/Loader.jsx";
import AdminRoutes from "../admin/AdminRoutes.jsx";

import SiteShell from "../components/layout/SiteShell.jsx";
import ErrorBoundary from "../components/ui/ErrorBoundary.jsx";
import PlaceholderPage from "../pages/PlaceholderPage.jsx";
import OurStoryPage from "../pages/home/OurStoryPage.jsx";
import ActivitiesPage from "../pages/home/ActivitiesPage.jsx";
import ExperiencesPage from "../pages/home/ExperiencesPage.jsx";
import BoutiqueSuitesPage from "../pages/home/BoutiqueSuitesPage.jsx";
import PrivateDiningPage from "../pages/home/PrivateDiningPage.jsx";
import RestaurantDiningPage from "../pages/home/RestaurantDiningPage.jsx";
import OffersPage from "../pages/home/OffersPage.jsx";
import SocialEventsPage from "../pages/home/SocialEventsPage.jsx";
import WeddingsPage from "../pages/home/WeddingsPage.jsx";
import MeetingsPage from "../pages/home/MeetingsPage.jsx";
import ContactUsPage from "../pages/home/ContactUsPage.jsx";
import HomePage from "../pages/home/HomePage.jsx";
import ReservationsPage from "../pages/Reservations/ReservationsPage.jsx";
import NewsPage from "../pages/home/NewsPage.jsx";
import SearchPage from "../pages/home/SearchPage.jsx";
import LoginPage from "../pages/account/LoginPage.jsx";
import RegisterPage from "../pages/account/RegisterPage.jsx";
import ForgotPasswordPage from "../pages/account/ForgotPasswordPage.jsx";
import ResetPasswordPage from "../pages/account/ResetPasswordPage.jsx";
import ConfirmEmailPage from "../pages/account/ConfirmEmailPage.jsx";
import AccountStatusPage from "../pages/account/AccountStatusPage.jsx";
import ExternalLoginConfirmationPage from "../pages/account/ExternalLoginConfirmationPage.jsx";
import SendCodePage from "../pages/account/SendCodePage.jsx";
import VerifyCodePage from "../pages/account/VerifyCodePage.jsx";
import LegacyInfoPage from "../pages/home/LegacyInfoPage.jsx";
import { publicPages, accountPages } from "./routes.js";
import PaymentPage from "../pages/Reservations/PaymentPage.jsx";
import CustomerAccountPage from "../pages/Reservations/account/CustomerAccountPage.jsx";

function App() {
  const location = useLocation();

  const reservationsEnabled =
    import.meta.env.VITE_RESERVATIONS_ENABLED === "true";

  const isReservationRoute =
    /^\/reservations(?:\/|$)/i.test(location.pathname);

  const isCustomerAccountRoute =
  /^\/reservations\/account(?:\/|$)/i.test(
    location.pathname
  );

  const isAdminRoute = /^\/admin(?:\/|$)/i.test(location.pathname);
  // FOR LOADING
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 900);

    return () => clearTimeout(timer);
  }, []);

  if (isAdminRoute) {
    return (
      <ErrorBoundary>
        <Routes>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Routes>
      </ErrorBoundary>
    );
  }

  if (!reservationsEnabled && isReservationRoute) {
    return <Navigate to="/" replace />;
  }

  if (isCustomerAccountRoute && reservationsEnabled) {
  return (
    <ErrorBoundary>
      <Routes>
        <Route
          path="/reservations/account"
          element={<CustomerAccountPage key="account" mode="login" />}
        />

        <Route
          path="/reservations/account/login"
          element={<CustomerAccountPage key="login" mode="login" />}
        />

        <Route
          path="/reservations/account/register"
          element={<CustomerAccountPage key="register" mode="register" />}
        />

        <Route
          path="/reservations/account/forgot-password"
          element={<CustomerAccountPage key="forgot" mode="forgot" />}
        />

        <Route
          path="/reservations/account/reset-password"
          element={<CustomerAccountPage key="reset" mode="reset" />}
        />

        <Route
          path="/reservations/account/confirm"
          element={<CustomerAccountPage key="confirm" mode="confirm" />}
        />

        <Route
          path="/reservations/account/dashboard"
          element={<CustomerAccountPage key="dashboard" mode="dashboard" />}
        />
      </Routes>
    </ErrorBoundary>
  );
}

  if (loading) {
    return <Loader />;
  }

  return (
    <ErrorBoundary>
      <SiteShell>
        <Routes>
          <Route path="/" element={<HomePage />} />

          <Route
            path="/reservations"
            element={
              reservationsEnabled
                ? <ReservationsPage />
                : <Navigate to="/" replace />
            }
          />

          {!reservationsEnabled && (
            <Route
              path="/reservations/*"
              element={<Navigate to="/" replace />}
            />
          )}
          <Route path="/Home/Index" element={<HomePage />} />
          <Route path="/Home/About" element={<LegacyInfoPage type="about" />} />
          <Route
            path="/Home/Contact"
            element={<LegacyInfoPage type="contact" />}
          />
          <Route
            path="/reservations/payment"
            element={
              reservationsEnabled
                ? <PaymentPage />
                : <Navigate to="/" replace />
            }
          />
          <Route path="/Error" element={<LegacyInfoPage type="error" />} />
          <Route path="/Home/News" element={<NewsPage />} />
          <Route path="/Home/Search" element={<SearchPage />} />
          <Route path="/Account/Login" element={<LoginPage />} />
          <Route path="/Account/Register" element={<RegisterPage />} />
          <Route
            path="/Account/ForgotPassword"
            element={<ForgotPasswordPage />}
          />
          <Route
            path="/Account/ResetPassword"
            element={<ResetPasswordPage />}
          />
          <Route path="/Account/ConfirmEmail" element={<ConfirmEmailPage />} />
          <Route
            path="/Account/Lockout"
            element={<AccountStatusPage type="lockout" />}
          />
          <Route
            path="/Account/ExternalLoginFailure"
            element={<AccountStatusPage type="external-failure" />}
          />
          <Route
            path="/Account/ExternalLoginConfirmation"
            element={<ExternalLoginConfirmationPage />}
          />
          <Route path="/Account/SendCode" element={<SendCodePage />} />
          <Route path="/Account/VerifyCode" element={<VerifyCodePage />} />
          <Route path="/Home/OurStory" element={<OurStoryPage />} />
          <Route path="/Home/Activities" element={<ActivitiesPage />} />
          <Route path="/Home/Experiences" element={<ExperiencesPage />} />
          <Route path="/Home/BoutiqueSuites" element={<BoutiqueSuitesPage />} />
          <Route path="/Home/PrivateDining" element={<PrivateDiningPage />} />
          <Route
            path="/Home/RestaurantDining"
            element={<RestaurantDiningPage />}
          />
          <Route path="/Home/Offers" element={<OffersPage />} />
          <Route path="/Home/SocialEvents" element={<SocialEventsPage />} />
          <Route path="/Home/Weddings" element={<WeddingsPage />} />
          <Route path="/Home/Meetings" element={<MeetingsPage />} />
          <Route path="/Home/ContactUs" element={<ContactUsPage />} />
          {[...publicPages, ...accountPages]
            .filter(
              ({ path }) =>
                ![
                  "/Home/Index",
                  "/Home/About",
                  "/Home/Contact",
                  "/Home/OurStory",
                  "/Home/Activities",
                  "/Home/Experiences",
                  "/Home/BoutiqueSuites",
                  "/Home/PrivateDining",
                  "/Home/RestaurantDining",
                  "/Home/Offers",
                  "/Home/SocialEvents",
                  "/Home/Weddings",
                  "/Home/Meetings",
                  "/Home/ContactUs",
                  "/Home/News",
                  "/Home/Search",
                  "/Account/Login",
                  "/Account/Register",
                  "/Account/ForgotPassword",
                  "/Account/ResetPassword",
                  "/Account/ConfirmEmail",
                  "/Account/Lockout",
                  "/Account/ExternalLoginFailure",
                  "/Account/ExternalLoginConfirmation",
                  "/Account/SendCode",
                  "/Account/VerifyCode",
                ].includes(path),
            )
            .map(({ path, name }) => (
              <Route
                key={path}
                path={path}
                element={<PlaceholderPage pageName={name} />}
              />
            ))}
          <Route
            path="*"
            element={<PlaceholderPage pageName="Page not found" />}
          />
        </Routes>
      </SiteShell>
    </ErrorBoundary>
  );
}

export default App;
