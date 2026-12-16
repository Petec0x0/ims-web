import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "pages/Layout";
import Login from "pages/Login";
import Onboard from "pages/Onboard";
import NotFound from "pages/NotFound";
import DashboardLayout from "pages/DashboardLayout";
import Overview from "pages/Overview";
import Brands from "pages/Brands";
import Categories from "pages/Categories";
import Customers from "pages/Customers";
import Inventory from "pages/Inventory";
import Sales from "pages/Sales";
import Suppliers from "pages/Suppliers";
import Invoice from "pages/Invoice";
import Cart from "pages/Cart";
import Departments from "pages/Departments";
import Users from "pages/Users";
import Settings from "pages/Settings";
import Account from "pages/Account";
import { RequireFeature, RequireAdmin, DashboardHome } from "components/Guards";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Login />} />
          <Route path="onboard" element={<Onboard />} />
          <Route path="login" element={<Login />} />
        </Route>
        <Route path="dashboard/" element={<DashboardLayout />}>
          <Route index element={<DashboardHome />} />
          <Route path="overview" element={<RequireFeature feature="overview"><Overview /></RequireFeature>} />
          <Route path="cart" element={<RequireFeature feature="pos"><Cart /></RequireFeature>} />
          <Route path="brands" element={<RequireFeature feature="brands"><Brands /></RequireFeature>} />
          <Route path="categories" element={<RequireFeature feature="categories"><Categories /></RequireFeature>} />
          <Route path="customers" element={<RequireFeature feature="customers"><Customers /></RequireFeature>} />
          <Route path="inventory" element={<RequireFeature feature="inventory"><Inventory /></RequireFeature>} />
          <Route path="sales" element={<RequireFeature feature="sales"><Sales /></RequireFeature>} />
          <Route path="suppliers" element={<RequireFeature feature="suppliers"><Suppliers /></RequireFeature>} />
          <Route path="departments" element={<RequireAdmin><Departments /></RequireAdmin>} />
          <Route path="users" element={<RequireAdmin><Users /></RequireAdmin>} />
          <Route path="settings" element={<RequireAdmin><Settings /></RequireAdmin>} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="invoice/:reference" element={<Invoice />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
