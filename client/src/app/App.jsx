import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  adminRoutes,
  authRoutePaths,
  notFoundPath,
  publicRoutePaths,
} from './routeConfig.js';
import AdminLayout from '../layouts/AdminLayout.jsx';
import PublicLayout from '../layouts/PublicLayout.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import RegisterPage from '../features/auth/RegisterPage.jsx';
import RequireAdmin from '../features/auth/RequireAdmin.jsx';
import AdminHomePage from '../features/admin/AdminHomePage.jsx';
import AdminSectionPage from '../features/admin/AdminSectionPage.jsx';
import NotFoundPage from '../features/NotFoundPage.jsx';

function EmptyPublicPage({ label }) {
  return (
    <main className="mx-auto min-h-64 max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-semibold text-navy">{label}</h1>
      <p className="mt-3 text-navy/70">Aún no hay contenido disponible.</p>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path={authRoutePaths.login} element={<LoginPage />} />
          <Route path={authRoutePaths.register} element={<RegisterPage />} />
          {publicRoutePaths.map((route) => (
            <Route
              key={route.path}
              index={route.index}
              path={route.index ? undefined : route.path}
              element={
                route.index ? (
                  <Navigate to="/tecnicas" replace />
                ) : (
                  <EmptyPublicPage label={route.label} />
                )
              }
            />
          ))}
        </Route>
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            {adminRoutes.map((route) => (
              <Route
                key={route.path}
                index={route.index}
                path={route.index ? undefined : route.path.slice('/admin/'.length)}
                element={
                  route.index ? (
                    <AdminHomePage />
                  ) : (
                    <AdminSectionPage title={route.label} />
                  )
                }
              />
            ))}
          </Route>
        </Route>
        <Route path={notFoundPath} element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
