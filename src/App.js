import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop/ScrollToTop";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
import Slider from "./components/Slider/Slider";
import OurProductsAndOffer from "./components/OurProductsAndOffer/OurProductsAndOffer";
import HomeFeaturedProducts from "./components/HomeFeaturedProducts/HomeFeaturedProducts";
// import SummerDiscount from "./components/SummerDiscount/SummerDiscount";
// import SpecialSale from "./components/SpecialSale/SpecialSale";
import About from "./components/About/About";
import ProductList from "./components/ProductList/ProductList";
import CategoryProducts from "./components/CategoryProducts/CategoryProducts";
import Blog from "./components/Blog/Blog";
import Faqs from "./components/Faqs/Faqs";
import ContactUs from "./components/ContactUs/ContactUs";
import Cart from "./components/Cart/Cart";
import UserProfile from "./components/UserProfile/UserProfile";
import UserOrders from "./components/UserOrders/UserOrders";
import CheckoutProcess from "./components/CheckoutProcess/CheckoutProcess";
import TrackOrder from "./components/TrackOrder/TrackOrder";

import NotFoundPage from "./components/NotFoundPage/NotFoundPage";

import TermsConditions from "./components/TermsConditions/TermsConditions";
import PrivacyPolicy from "./components/PrivacyPolicy/PrivacyPolicy";

import SignIn from "./components/SignIn/SignIn";
import SignUp from "./components/SignUp/SignUp";
import ForgotPassword from "./components/ForgotPassword/ForgotPassword";

import AdminDashboard from "./components/admin/AdminDashboard/AdminDashboard";
import Dashboard from "./components/admin/Dashboard/Dashboard";
// import AdminProfile from "./components/admin/AdminProfile/AdminProfile";
import AdminCategories from "./components/admin/AdminCategories/AdminCategories";
import AdminProducts from "./components/admin/AdminProducts/AdminProducts";
import AdminOrderDetails from "./components/admin/AdminOrderDetails/AdminOrderDetails";
import AdminCarousel from "./components/admin/AdminCarousel/AdminCarousel";
import AdminCoupons from "./components/admin/AdminCoupons/AdminCoupons";
import AdminUserList from "./components/admin/AdminUserList/AdminUserList";
import AdminSignIn from "./components/admin/AdminSignIn/AdminSignIn";
import AdminNotify from "./components/admin/AdminNotify/AdminNotify";
import Membership from "./components/Membership/Membership";
import AdminMembership from "./components/admin/AdminMembership/AdminMembership";
import MembershipOverview from "./components/admin/AdminMembership/MembershipOverview";
import MembershipPlans from "./components/admin/AdminMembership/MembershipPlans";
import MembershipMembers from "./components/admin/AdminMembership/MembershipMembers";
import PlanForm from "./components/admin/AdminMembership/PlanForm";
import MemberDetails from "./components/admin/AdminMembership/MemberDetails";
import UserMembership from "./components/UserMembership/UserMembership";
import ChangePlan from "./components/UserMembership/ChangePlan";
import PlanCheckout from "./components/UserMembership/PlanCheckout";
import SchedulePlanSwitch from "./components/UserMembership/SchedulePlanSwitch";
import MembershipSuccess from "./components/UserMembership/MembershipSuccess";

function Layout({ children }) {
  const location = useLocation();

  // List the paths where header and footer should be hidden
  const hideHeaderFooterPaths = [
    "/signin",
    "/signup",
    "/forgot-password",
    "/admin-signin",
  ];
  const shouldHideHeaderFooter =
    location.pathname.startsWith("/admin-dashboard") ||
    hideHeaderFooterPaths.includes(location.pathname);

  return (
    <>
      {!shouldHideHeaderFooter && <Header />}
      <ToastContainer autoClose={1000} />
      {children}
      {!shouldHideHeaderFooter && <Footer />}
    </>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Slider />
                <OurProductsAndOffer />
                <HomeFeaturedProducts />
                {/* <SummerDiscount /> */}
                {/* <SpecialSale /> */}
              </>
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="/productList" element={<ProductList />} />
          <Route
            path="/category/:categoryName"
            element={<CategoryProducts />}
          />
          <Route path="/blog" element={<Blog />} />
          <Route path="/faqs" element={<Faqs />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/user-profile" element={<UserProfile />} />
          <Route path="/user-orders" element={<UserOrders />} />

          {/* user-membership */}
          <Route path="/user-membership" element={<UserMembership />} />
          <Route path="/user-membership/change-plan" element={<ChangePlan />} />
          <Route path="/user-membership/checkout" element={<PlanCheckout />} />
          <Route path="/user-membership/schedule-switch" element={<SchedulePlanSwitch />} />
          <Route path="/user-membership/success" element={<MembershipSuccess />} />

          <Route path="/checkout" element={<CheckoutProcess />} />
          <Route path="/track-orders" element={<TrackOrder />} />
          <Route path="/terms-and-conditions" element={<TermsConditions />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />

          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* admin-login's */}
          <Route path="/admin-signin" element={<AdminSignIn />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />}>
            <Route path="dashboard" element={<Dashboard />} />
            {/* <Route path="profile" element={<AdminProfile />} /> */}
            <Route path="categories" element={<AdminCategories />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrderDetails />} />
            <Route path="carousel" element={<AdminCarousel />} />
            <Route path="coupons" element={<AdminCoupons />} />
            <Route path="users-list" element={<AdminUserList />} />
            <Route path="notify" element={<AdminNotify />} />

            {/* Membership Module */}
            <Route path="membership" element={<AdminMembership />}>
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<MembershipOverview />} />
              <Route path="plans" element={<MembershipPlans />} />
              <Route path="members" element={<MembershipMembers />} />

                    {/* Redirect Sub-Pages */}
              <Route path="plans/add" element={<PlanForm />} />
              <Route path="plans/edit/:planId" element={<PlanForm />} />
              <Route path="members/:memberId" element={<MemberDetails />} />
            </Route>
          </Route>

          {/* notfoundpage */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
