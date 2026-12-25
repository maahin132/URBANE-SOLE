import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import StoreLayout from './layouts/StoreLayout';
import AdminLayout from './layouts/AdminLayout';

import HomePage from './pages/HomePage';
import ShopPage from './pages/ShopPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages';
import AccountPage from './pages/AccountPage';
import { ContactPage, ContentPage } from './pages/InfoPages';

import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import { AdminCustomersPage, AdminInventoryPage } from './pages/admin/AdminCustomersInventoryPage';
import {
  AdminBannersPage,
  AdminContentPage,
  AdminCouponsPage,
  AdminMessagesPage,
  AdminReviewsPage,
} from './pages/admin/AdminMarketingContentPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <AnimatePresence mode="wait">
              <Routes>
                <Route element={<StoreLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/shop" element={<ShopPage />} />
                  <Route path="/product/:slug" element={<ProductDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
                  <Route
                    path="/account"
                    element={
                      <ProtectedRoute>
                        <AccountPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/about" element={<ContentPage slug="about" fallbackTitle="About Us" />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faq" element={<ContentPage slug="faq" fallbackTitle="FAQ" />} />
                  <Route path="/shipping-policy" element={<ContentPage slug="shipping-policy" fallbackTitle="Shipping Policy" />} />
                  <Route path="/return-policy" element={<ContentPage slug="return-policy" fallbackTitle="Return & Refund Policy" />} />
                  <Route path="/privacy-policy" element={<ContentPage slug="privacy-policy" fallbackTitle="Privacy Policy" />} />
                  <Route path="/terms" element={<ContentPage slug="terms" fallbackTitle="Terms & Conditions" />} />
                </Route>

                <Route
                  path="/admin-panel"
                  element={
                    <ProtectedRoute adminOnly>
                      <AdminLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="banners" element={<AdminBannersPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="messages" element={<AdminMessagesPage />} />
                  <Route path="content" element={<AdminContentPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatePresence>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
