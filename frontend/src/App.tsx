import { Routes, Route } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import Layout from '@/components/Layout'
import HomePage from '@/pages/HomePage'
import PlansPage from '@/pages/PlansPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import RedeemPage from '@/pages/RedeemPage'
import UserDashboard from '@/pages/user/Dashboard'
import UserSubscription from '@/pages/user/Subscription'
import UserServers from '@/pages/user/Servers'
import UserReferral from '@/pages/user/Referral'
import UserOrders from '@/pages/user/Orders'
import UserProfile from '@/pages/user/Profile'
import AdminDashboard from '@/pages/admin/Dashboard'
import AdminUsers from '@/pages/admin/Users'
import AdminPlans from '@/pages/admin/Plans'
import AdminServers from '@/pages/admin/Servers'
import AdminOrders from '@/pages/admin/Orders'
import AdminRedemption from '@/pages/admin/Redemption'
import AdminReferrals from '@/pages/admin/Referrals'
import AdminFinance from '@/pages/admin/Finance'
import AdminSettings from '@/pages/admin/Settings'
import NotFoundPage from '@/pages/NotFoundPage'

function App() {
  return (
    <>
      <Helmet>
        <title>VPN销售管理系统</title>
        <meta name="description" content="专业的VPN服务销售平台" />
      </Helmet>
      <Routes>
        {/* 公开页面 */}
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="redeem" element={<RedeemPage />} />
          
          {/* 用户中心 */}
          <Route path="user" element={<Layout />}>
            <Route index element={<UserDashboard />} />
            <Route path="subscription" element={<UserSubscription />} />
            <Route path="servers" element={<UserServers />} />
            <Route path="referral" element={<UserReferral />} />
            <Route path="orders" element={<UserOrders />} />
            <Route path="profile" element={<UserProfile />} />
          </Route>
          
          {/* 管理后台 */}
          <Route path="admin" element={<Layout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="plans" element={<AdminPlans />} />
            <Route path="servers" element={<AdminServers />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="redemption" element={<AdminRedemption />} />
            <Route path="referrals" element={<AdminReferrals />} />
            <Route path="finance" element={<AdminFinance />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
          
          {/* 404页面 */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}

export default App