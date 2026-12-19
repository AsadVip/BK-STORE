import { Suspense } from "react";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { StorefrontLayout } from "@/app/layouts/StorefrontLayout";
import { DashboardLayout } from "@/app/layouts/DashboardLayout";
import { AdminLayout } from "@/app/layouts/AdminLayout";
import { RequireAuth, RequireAdmin, RedirectIfAuthed } from "@/app/guards";
import { SimpleLoader } from "@/components/ui/simple-loader";
import { RouteErrorFallback, lazyWithRetry } from "@/components/ui/error-boundary";

// ---- Core Storefront Pages (eagerly bundled for zero chunk-load errors & instant ad-traffic navigation) ----
import HomePage from "@/features/storefront/pages/HomePage";
import ShopPage from "@/features/storefront/pages/ShopPage";
import ComboDealsPage from "@/features/storefront/pages/ComboDealsPage";
import ProductPage from "@/features/storefront/pages/ProductPage";
import CategoriesPage from "@/features/storefront/pages/CategoriesPage";
import SearchPage from "@/features/storefront/pages/SearchPage";
import WishlistPage from "@/features/storefront/pages/WishlistPage";
import CartPage from "@/features/storefront/pages/CartPage";
import CheckoutPage from "@/features/storefront/pages/CheckoutPage";
import TrackOrderPage from "@/features/storefront/pages/TrackOrderPage";
import OrderSuccessPage from "@/features/storefront/pages/OrderSuccessPage";
import NotFoundPage from "@/features/storefront/pages/NotFoundPage";

// ---- Secondary Storefront Pages (lazy with automatic retry & stale-deploy recovery) ----
const LoginPage = lazyWithRetry(() => import("@/features/storefront/pages/LoginPage"));
const RegisterPage = lazyWithRetry(() => import("@/features/storefront/pages/RegisterPage"));
const ForgotPasswordPage = lazyWithRetry(() => import("@/features/storefront/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazyWithRetry(() => import("@/features/storefront/pages/ResetPasswordPage"));
const StaticPage = lazyWithRetry(() => import("@/features/storefront/pages/StaticPage"));
const PrivacyPolicyPage = lazyWithRetry(() => import("@/features/storefront/pages/PrivacyPolicyPage"));

// ---- Customer Dashboard (lazy with retry) ----
const AccountDashboard = lazyWithRetry(() => import("@/features/dashboard/pages/AccountDashboard"));
const OrdersPage = lazyWithRetry(() => import("@/features/dashboard/pages/OrdersPage"));
const OrderDetailPage = lazyWithRetry(() => import("@/features/dashboard/pages/OrderDetailPage"));
const AccountWishlistPage = lazyWithRetry(() => import("@/features/dashboard/pages/AccountWishlistPage"));
const AddressesPage = lazyWithRetry(() => import("@/features/dashboard/pages/AddressesPage"));
const ProfilePage = lazyWithRetry(() => import("@/features/dashboard/pages/ProfilePage"));
const ChangePasswordPage = lazyWithRetry(() => import("@/features/dashboard/pages/ChangePasswordPage"));
const NotificationsPage = lazyWithRetry(() => import("@/features/dashboard/pages/NotificationsPage"));
const ReviewsPage = lazyWithRetry(() => import("@/features/dashboard/pages/ReviewsPage"));

// ---- Admin Panel (lazy with retry) ----
const AdminDashboard = lazyWithRetry(() => import("@/features/admin/pages/AdminDashboard"));
const AdminProductsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminProductsPage"));
const AdminCategoriesPage = lazyWithRetry(() => import("@/features/admin/pages/AdminCategoriesPage"));
const AdminBrandsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminBrandsPage"));
const AdminBannersPage = lazyWithRetry(() => import("@/features/admin/pages/AdminBannersPage"));
const AdminOrdersPage = lazyWithRetry(() => import("@/features/admin/pages/AdminOrdersPage"));
const AdminCustomersPage = lazyWithRetry(() => import("@/features/admin/pages/AdminCustomersPage"));
const AdminReviewsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminReviewsPage"));
const AdminCouponsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminCouponsPage"));
const AdminComboDealsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminComboDealsPage"));
const AdminCampaignsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminCampaignsPage"));
const AdminInventoryPage = lazyWithRetry(() => import("@/features/admin/pages/AdminInventoryPage"));
const AdminShippingPage = lazyWithRetry(() => import("@/features/admin/pages/AdminShippingPage"));
const AdminPaymentsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminPaymentsPage"));
const AdminTaxPage = lazyWithRetry(() => import("@/features/admin/pages/AdminTaxPage"));
const AdminNotificationsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminNotificationsPage"));
const AdminMediaPage = lazyWithRetry(() => import("@/features/admin/pages/AdminMediaPage"));
const AdminSeoPage = lazyWithRetry(() => import("@/features/admin/pages/AdminSeoPage"));
const AdminStoreSettingsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminStoreSettingsPage"));
const AdminWebsiteSettingsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminWebsiteSettingsPage"));
const AdminReportsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminReportsPage"));
const AdminAnalyticsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminAnalyticsPage"));
const AdminRolesPage = lazyWithRetry(() => import("@/features/admin/pages/AdminRolesPage"));
const AdminAuditLogsPage = lazyWithRetry(() => import("@/features/admin/pages/AdminAuditLogsPage"));
const AdminBackupPage = lazyWithRetry(() => import("@/features/admin/pages/AdminBackupPage"));

function PageFallback() {
    return <SimpleLoader minHeight="min-h-[70vh]" label="Loading page..." />;
}

const router = createBrowserRouter(
    [
        {
            element: <StorefrontLayout />,
            errorElement: <RouteErrorFallback />,
            children: [
                { index: true, element: <HomePage /> },
                { path: "shop", element: <ShopPage /> },
                { path: "shop/:categorySlug", element: <ShopPage /> },
                { path: "combo-deals", element: <ComboDealsPage /> },
                { path: "product/:slug", element: <ProductPage /> },
                { path: "categories", element: <CategoriesPage /> },
                { path: "search", element: <SearchPage /> },
                { path: "wishlist", element: <WishlistPage /> },
                { path: "cart", element: <CartPage /> },
                { path: "checkout", element: <CheckoutPage /> },
                { path: "track-order", element: <TrackOrderPage /> },
                { path: "order-success/:orderNumber", element: <OrderSuccessPage /> },
                {
                    path: "login",
                    element: (
                        <RedirectIfAuthed>
                            <Suspense fallback={<PageFallback />}>
                                <LoginPage />
                            </Suspense>
                        </RedirectIfAuthed>
                    ),
                },
                {
                    path: "register",
                    element: (
                        <RedirectIfAuthed>
                            <Suspense fallback={<PageFallback />}>
                                <RegisterPage />
                            </Suspense>
                        </RedirectIfAuthed>
                    ),
                },
                {
                    path: "forgot-password",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <ForgotPasswordPage />
                        </Suspense>
                    ),
                },
                {
                    path: "reset-password",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <ResetPasswordPage />
                        </Suspense>
                    ),
                },
                {
                    path: "about",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="about" />
                        </Suspense>
                    ),
                },
                {
                    path: "contact",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="contact" />
                        </Suspense>
                    ),
                },
                {
                    path: "faq",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="faq" />
                        </Suspense>
                    ),
                },
                {
                    path: "privacy-policy",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <PrivacyPolicyPage />
                        </Suspense>
                    ),
                },
                {
                    path: "terms",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="terms" />
                        </Suspense>
                    ),
                },
                {
                    path: "shipping-policy",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="shipping-policy" />
                        </Suspense>
                    ),
                },
                {
                    path: "return-policy",
                    element: (
                        <Suspense fallback={<PageFallback />}>
                            <StaticPage slug="return-policy" />
                        </Suspense>
                    ),
                },
                { path: "404", element: <NotFoundPage /> },
                { path: "*", element: <NotFoundPage /> },
            ],
        },
        {
            path: "/account",
            element: (
                <RequireAuth>
                    <DashboardLayout />
                </RequireAuth>
            ),
            errorElement: <RouteErrorFallback />,
            children: [
                { index: true, element: <Suspense fallback={<PageFallback />}><AccountDashboard /></Suspense> },
                { path: "orders", element: <Suspense fallback={<PageFallback />}><OrdersPage /></Suspense> },
                { path: "orders/:orderNumber", element: <Suspense fallback={<PageFallback />}><OrderDetailPage /></Suspense> },
                { path: "wishlist", element: <Suspense fallback={<PageFallback />}><AccountWishlistPage /></Suspense> },
                { path: "addresses", element: <Suspense fallback={<PageFallback />}><AddressesPage /></Suspense> },
                { path: "profile", element: <Suspense fallback={<PageFallback />}><ProfilePage /></Suspense> },
                { path: "password", element: <Suspense fallback={<PageFallback />}><ChangePasswordPage /></Suspense> },
                { path: "notifications", element: <Suspense fallback={<PageFallback />}><NotificationsPage /></Suspense> },
                { path: "reviews", element: <Suspense fallback={<PageFallback />}><ReviewsPage /></Suspense> },
            ],
        },
        {
            path: "/admin",
            element: (
                <RequireAdmin>
                    <AdminLayout />
                </RequireAdmin>
            ),
            errorElement: <RouteErrorFallback />,
            children: [
                { index: true, element: <Suspense fallback={<PageFallback />}><AdminDashboard /></Suspense> },
                { path: "products", element: <Suspense fallback={<PageFallback />}><AdminProductsPage /></Suspense> },
                { path: "categories", element: <Suspense fallback={<PageFallback />}><AdminCategoriesPage /></Suspense> },
                { path: "brands", element: <Suspense fallback={<PageFallback />}><AdminBrandsPage /></Suspense> },
                { path: "banners", element: <Suspense fallback={<PageFallback />}><AdminBannersPage /></Suspense> },
                { path: "orders", element: <Suspense fallback={<PageFallback />}><AdminOrdersPage /></Suspense> },
                { path: "customers", element: <Suspense fallback={<PageFallback />}><AdminCustomersPage /></Suspense> },
                { path: "reviews", element: <Suspense fallback={<PageFallback />}><AdminReviewsPage /></Suspense> },
                { path: "coupons", element: <Suspense fallback={<PageFallback />}><AdminCouponsPage /></Suspense> },
                { path: "combo-deals", element: <Suspense fallback={<PageFallback />}><AdminComboDealsPage /></Suspense> },
                { path: "campaigns", element: <Suspense fallback={<PageFallback />}><AdminCampaignsPage /></Suspense> },
                { path: "inventory", element: <Suspense fallback={<PageFallback />}><AdminInventoryPage /></Suspense> },
                { path: "shipping", element: <Suspense fallback={<PageFallback />}><AdminShippingPage /></Suspense> },
                { path: "payments", element: <Suspense fallback={<PageFallback />}><AdminPaymentsPage /></Suspense> },
                { path: "tax", element: <Suspense fallback={<PageFallback />}><AdminTaxPage /></Suspense> },
                { path: "notifications", element: <Suspense fallback={<PageFallback />}><AdminNotificationsPage /></Suspense> },
                { path: "media", element: <Suspense fallback={<PageFallback />}><AdminMediaPage /></Suspense> },
                { path: "seo", element: <Suspense fallback={<PageFallback />}><AdminSeoPage /></Suspense> },
                { path: "store-settings", element: <Suspense fallback={<PageFallback />}><AdminStoreSettingsPage /></Suspense> },
                { path: "website-settings", element: <Suspense fallback={<PageFallback />}><AdminWebsiteSettingsPage /></Suspense> },
                { path: "reports", element: <Suspense fallback={<PageFallback />}><AdminReportsPage /></Suspense> },
                { path: "analytics", element: <Suspense fallback={<PageFallback />}><AdminAnalyticsPage /></Suspense> },
                { path: "roles", element: <Suspense fallback={<PageFallback />}><AdminRolesPage /></Suspense> },
                { path: "audit-logs", element: <Suspense fallback={<PageFallback />}><AdminAuditLogsPage /></Suspense> },
                { path: "backup", element: <Suspense fallback={<PageFallback />}><AdminBackupPage /></Suspense> },
            ],
        },
        { path: "/admin/*", element: <Navigate to="/admin" replace /> },
    ],
    {
        future: {
            v7_relativeSplatPath: true,
            v7_fetcherPersist: true,
            v7_normalizeFormMethod: true,
            v7_partialHydration: true,
            v7_skipActionErrorRevalidation: true,
        },
    },
);

export function AppRouter() {
    return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
