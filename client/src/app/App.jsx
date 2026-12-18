import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  adminRoutes,
  authRoutePaths,
  notFoundPath,
  publicRoutePaths,
  routePaths,
} from './routeConfig.js';
import AdminLayout from '../layouts/AdminLayout.jsx';
import PublicLayout from '../layouts/PublicLayout.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import RegisterPage from '../features/auth/RegisterPage.jsx';
import RequireAdmin from '../features/auth/RequireAdmin.jsx';
import RequireClient from '../features/auth/RequireClient.jsx';
import AdminHomePage from '../features/admin/AdminHomePage.jsx';
import AdminSectionPage from '../features/admin/AdminSectionPage.jsx';
import UsersPage from '../features/admin/UsersPage.jsx';
import AdminInquiriesPage from '../features/inquiries/AdminInquiriesPage.jsx';
import MyInquiriesPage from '../features/inquiries/MyInquiriesPage.jsx';
import ProfilePage from '../features/auth/ProfilePage.jsx';
import NotFoundPage from '../features/NotFoundPage.jsx';
import ConsultorioPage from '../features/consultorio/ConsultorioPage.jsx';
import MyCaseFilePage from '../features/consultorio/MyCaseFilePage.jsx';
import PrivacyPolicyPage from '../features/consultorio/PrivacyPolicyPage.jsx';
import MusicAdminPage from '../features/music/MusicAdminPage.jsx';
import ContentCrudPage from '../components/crud/ContentCrudPage.jsx';
import PublicContentListPage from '../components/crud/PublicContentListPage.jsx';
import PublicContentDetailPage from '../components/crud/PublicContentDetailPage.jsx';
import { contentConfigs } from '../features/contentConfigs.js';
import MyCoursesPage from '../features/courses/MyCoursesPage.jsx';
import AgendaPage from '../features/agenda/AgendaPage.jsx';
import MyBookingsPage from '../features/agenda/MyBookingsPage.jsx';
import AdminAgendaPage from '../features/agenda/AdminAgendaPage.jsx';

function EmptyPublicPage({ label }) {
  return (
    <main className="mx-auto min-h-64 max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-semibold text-navy">{label}</h1>
      <p className="mt-3 text-navy/70">Aún no hay contenido disponible.</p>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path={authRoutePaths.login} element={<LoginPage />} />
          <Route path={authRoutePaths.register} element={<RegisterPage />} />
          <Route element={<RequireClient />}>
            <Route
              path={routePaths.clientCourses.slice(1)}
              element={<MyCoursesPage />}
            />
            <Route
              path={routePaths.clientBookings.slice(1)}
              element={<MyBookingsPage />}
            />
            <Route
              path={routePaths.clientCaseFile.slice(1)}
              element={<MyCaseFilePage />}
            />
            <Route
              path={routePaths.clientProfile.slice(1)}
              element={<ProfilePage />}
            />
            <Route
              path={routePaths.clientInquiries.slice(1)}
              element={<MyInquiriesPage />}
            />
          </Route>
          {publicRoutePaths.map((route) => {
            const config = contentConfigs.find(
              (contentConfig) => contentConfig.publicPath === `/${route.path}`,
            );
            return (
              <Route
                key={route.path}
                index={route.index}
                path={route.index ? undefined : route.path}
                element={
                  route.index ? (
                    <Navigate to={routePaths.publicTechniques} replace />
                  
                  ) : config ? (
                    <PublicContentListPage config={config} />
                  ) : route.path === routePaths.publicAgenda.slice(1) ? (
                    <AgendaPage />
                  ) : (
                    <EmptyPublicPage label={route.label} />
                  )
                }
              />
            );
          })}
          {contentConfigs.map((config) => (
            <Route
              key={config.detailPath}
              path={config.detailPath}
              element={<PublicContentDetailPage config={config} />}
            />
          ))}
        </Route>
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            {adminRoutes.map((route) => {
              const config = contentConfigs.find(
                (contentConfig) => contentConfig.adminPath === route.path,
              );
              return (
                <Route
                  key={route.path}
                  index={route.index}
                  path={route.index ? undefined : route.path.slice('/admin/'.length)}
                  element={
                    route.index ? (
                      <AdminHomePage />
                    ) : route.path === routePaths.adminConsultorio ? (
                      <ConsultorioPage />
                    ) : route.path === routePaths.adminPrivacy ? (
                      <PrivacyPolicyPage />
                    ) : route.path === routePaths.adminMusic ? (
                      <MusicAdminPage />
                    ) : route.path === routePaths.adminAgenda ? (
                      <AdminAgendaPage />
                    ) : route.path === routePaths.adminProfile ? (
                      <ProfilePage />
                    ) : route.path === routePaths.adminUsers ? (
                      <UsersPage />
                    ) : route.path === routePaths.adminInquiries ? (
                      <AdminInquiriesPage />
                    ) : config ? (
                      <ContentCrudPage config={config} />
                    ) : (
                      <AdminSectionPage title={route.label} />
                    )
                  }
                />
              );
            })}
          </Route>
        </Route>
        <Route path={notFoundPath} element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
