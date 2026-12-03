import { Component, Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { SettingsProvider } from "./context/SettingsContext";
import { ToastProvider } from "./context/ToastContext";
import { SiteLayout } from "./layouts/SiteLayout";
import { ProtectedAdminRoute } from "./components/ProtectedAdminRoute";
import { HomePage } from "./pages/HomePage";
import { CatalogPage } from "./pages/CatalogPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";

const CheckoutPage = lazy(() => import("./pages/CheckoutPage").then((m) => ({ default: m.CheckoutPage })));
const CartPage = lazy(() => import("./pages/CartPage").then((m) => ({ default: m.CartPage })));
const OrderTrackingPage = lazy(() =>
  import("./pages/OrderTrackingPage").then((m) => ({ default: m.OrderTrackingPage }))
);
const WishlistPage = lazy(() => import("./pages/WishlistPage").then((m) => ({ default: m.WishlistPage })));
const AccountPage = lazy(() => import("./pages/AccountPage").then((m) => ({ default: m.AccountPage })));
const BoutiquePage = lazy(() => import("./pages/BoutiquePage").then((m) => ({ default: m.BoutiquePage })));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() =>
  import("./pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected rendering error" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="page-shell container" style={{ textAlign: "center", paddingBlock: 120 }}>
          <h1 className="display-title">Minutes2Style</h1>
          <p style={{ color: "var(--muted)", marginBlock: 16 }}>{this.state.message}</p>
          <a href="/" className="btn btn-gold">
            Reload Storefront
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.documentElement.style.overflow = "";
    document.querySelector("[data-topbar]")?.classList.remove("on-dark");
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function RouteFallback() {
  return (
    <div className="page-shell container" style={{ display: "grid", placeItems: "center" }}>
      <p style={{ color: "var(--muted)" }}>Loading Minutes2Style...</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollManager />
        <ToastProvider>
          <AuthProvider>
            <SettingsProvider>
              <CartProvider>
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route element={<SiteLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/collections" element={<CatalogPage />} />
                      <Route path="/collections/:slug" element={<CatalogPage />} />
                      <Route path="/products/:slug" element={<ProductDetailPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/orders" element={<OrderTrackingPage />} />
                      <Route path="/orders/:orderNumber" element={<OrderTrackingPage />} />
                      <Route path="/account" element={<AccountPage />} />
                      <Route path="/about" element={<BoutiquePage />} />
                      <Route path="/contact" element={<BoutiquePage />} />
                      <Route path="/admin/login" element={<AdminLoginPage />} />
                    </Route>

                    <Route
                      path="/admin"
                      element={
                        <ProtectedAdminRoute>
                          <AdminDashboardPage />
                        </ProtectedAdminRoute>
                      }
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </CartProvider>
            </SettingsProvider>
          </AuthProvider>
        </ToastProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
