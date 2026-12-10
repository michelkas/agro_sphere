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
