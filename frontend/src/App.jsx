import Home from './pages/Home.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import StoreLayout from './layouts/StoreLayout.jsx'
import SellerLayout from './seller/layout/SellerLayout.jsx'
import SellerDashboard from './seller/pages/SellerDashboard.jsx'
import InventoryPage from './seller/pages/InventoryPage.jsx'
import OrdersPage from './seller/pages/OrdersPage.jsx'
import ReportsPage from './seller/pages/ReportsPage.jsx'
import SettingsPage from './seller/pages/SettingsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import CartPage from './pages/CartPage.jsx'
import FavoritesPage from './pages/FavoritesPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import OrdersHistoryPage from './pages/OrdersHistoryPage.jsx'
import OrderDetailPage from './pages/OrderDetailPage.jsx'
import RequireAuth from './components/auth/RequireAuth.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/inscription" element={<RegisterPage />} />
          <Route element={<StoreLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/articles" element={<CatalogPage />} />
            <Route path="/produit/:slug" element={<ProductDetail />} />
            <Route path="/compte" element={<RequireAuth><AccountPage /></RequireAuth>} />
            <Route path="/panier" element={<RequireAuth role="buyer"><CartPage /></RequireAuth>} />
            <Route path="/favoris" element={<RequireAuth role="buyer"><FavoritesPage /></RequireAuth>} />
            <Route path="/commande" element={<RequireAuth role="buyer"><CheckoutPage /></RequireAuth>} />
            <Route path="/commandes" element={<RequireAuth role="buyer"><OrdersHistoryPage /></RequireAuth>} />
            <Route path="/commandes/:id" element={<RequireAuth role="buyer"><OrderDetailPage /></RequireAuth>} />
          </Route>
          <Route path="/seller" element={<RequireAuth role="seller"><SellerLayout /></RequireAuth>}>
            <Route index element={<SellerDashboard />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
