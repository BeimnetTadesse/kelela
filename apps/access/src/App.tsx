import Accessibility from './pages/Accessibility'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import About from './pages/About'
import PlatformLayout from './pages/platform/PlatformLayout'
import { AuditTrail, Knowledge, Numbers, Organisations, Overview, Services as PlatformServices } from './pages/platform/Sections'
import Dashboard from './pages/provider/Dashboard'
import Inbox from './pages/provider/Inbox'
import Organisation from './pages/provider/Organisation'
import ProviderLogin from './pages/provider/Login'
import ProviderLayout from './pages/provider/ProviderLayout'
import ProviderMfa from './pages/provider/Mfa'
import RequestDetail from './pages/provider/RequestDetail'
import GetApp from './pages/GetApp'
import Home from './pages/Home'
import MyRequests from './pages/MyRequests'
import OnlineAbuse from './pages/OnlineAbuse'
import Placeholder from './pages/Placeholder'
import RequestContact from './pages/RequestContact'
import Rights from './pages/Rights'
import WhatsHappening from './pages/WhatsHappening'
import ServiceDetail from './pages/ServiceDetail'
import Ussd from './pages/Ussd'
import Services from './pages/Services'
import { ChatProvider } from './context/Chat'
import { ServiceFiltersProvider } from './context/ServiceFilters'
import { LanguageProvider, useT } from './i18n/LanguageContext'

function Routing() {
  const { t } = useT()
  return (
    <Routes>
      <Route path="provider/login" element={<ProviderLogin />} />
      <Route path="provider/mfa" element={<ProviderMfa />} />
      <Route path="platform/login" element={<ProviderLogin realm="platform" />} />
      <Route path="platform/mfa" element={<ProviderMfa realm="platform" />} />
      <Route path="platform" element={<PlatformLayout />}>
        <Route path="home" element={<Overview />} />
        <Route path="organisations" element={<Organisations />} />
        <Route path="services" element={<PlatformServices />} />
        <Route path="numbers" element={<Numbers />} />
        <Route path="knowledge" element={<Knowledge />} />
        <Route path="audit" element={<AuditTrail />} />
      </Route>
      <Route path="provider" element={<ProviderLayout />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="organisation" element={<Organisation />} />
        <Route path="requests/:id" element={<RequestDetail />} />
      </Route>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="whats-happening" element={<WhatsHappening />} />
        <Route path="services" element={<Services />} />
        <Route path="services/:id" element={<ServiceDetail />} />
        <Route path="services/:id/request" element={<RequestContact />} />
        <Route path="my-requests" element={<MyRequests />} />
        <Route path="about" element={<About />} />
        <Route path="guide" element={<About />} />
        <Route path="online-abuse" element={<OnlineAbuse />} />
        <Route path="rights" element={<Rights />} />
        <Route path="app" element={<GetApp />} />
        <Route path="accessibility" element={<Accessibility />} />
        <Route path="ussd" element={<Ussd />} />
        <Route path="*" element={<Placeholder title={t.notFound} />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <ServiceFiltersProvider>
        <ChatProvider>
          <BrowserRouter>
            <Routing />
          </BrowserRouter>
        </ChatProvider>
      </ServiceFiltersProvider>
    </LanguageProvider>
  )
}
