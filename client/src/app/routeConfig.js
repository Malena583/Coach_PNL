import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Headphones,
  Home,
  Library,
  MessagesSquare,
  Puzzle,
  ShieldCheck,
  Theater,
  Users,
  UserRound,
  WandSparkles,
} from 'lucide-react';

export const routePaths = {
  publicTechniques: '/tecnicas',
  publicMusic: '/musica',
  publicMockups: '/maquetas',
  publicLibrary: '/biblioteca',
  techniqueDetail: 'tecnicas/:slug',
  mockupDetail: 'maquetas/:slug',
  libraryDetail: 'biblioteca/:slug',
  clientCaseFile: '/mi-ficha',
  adminTechniques: '/admin/tecnicas',
  adminMusic: '/admin/musica',
  adminMockups: '/admin/maquetas',
  adminLibrary: '/admin/biblioteca',
  adminConsultorio: '/admin/consultorio',
  adminPrivacy: '/admin/privacidad',
};

export const publicRoutes = [
  {
    path: routePaths.publicTechniques.slice(1),
    label: 'Técnicas',
    icon: WandSparkles,
  },
  { path: routePaths.publicMusic.slice(1), label: 'Música', icon: Headphones },
  { path: 'maquetas', label: 'Maquetas', icon: Theater },
  { path: 'juegos', label: 'Juegos', icon: Puzzle },
  {
    path: routePaths.publicLibrary.slice(1),
    label: 'Biblioteca',
    icon: Library,
  },
  { path: 'cursos', label: 'Cursos', icon: GraduationCap },
  { path: 'al-servicio', label: 'Al servicio', icon: BookOpen },
  { path: 'agenda', label: 'Agenda', icon: CalendarDays },
];

export const adminRouteGroups = [
  {
    label: 'Inicio',
    routes: [{ path: '/admin', label: 'Inicio', icon: Home, index: true }],
  },
  {
    label: 'Contenido',
    routes: publicRoutes.slice(0, 5).map((route) => ({
      ...route,
      path:
        route.path === routePaths.publicTechniques.slice(1)
          ? routePaths.adminTechniques
          : `/admin/${route.path}`,
    })),
  },
  {
    label: 'Gestión',
    routes: [
      ...publicRoutes.slice(5).map((route) => ({
        ...route,
        path: `/admin/${route.path}`,
      })),
      {
        path: routePaths.adminConsultorio,
        label: 'Consultorio',
        icon: MessagesSquare,
      },
      {
        path: routePaths.adminPrivacy,
        label: 'Privacidad',
        icon: ShieldCheck,
      },
    ],
  },
  {
    label: 'Cuenta',
    routes: [
      { path: '/admin/usuarios', label: 'Usuarios', icon: Users },
      { path: '/admin/perfil', label: 'Mi perfil', icon: UserRound },
    ],
  },
];

export const publicRoutePaths = [
  { path: '/', label: 'Inicio', index: true },
  ...publicRoutes,
];

export const authRoutePaths = {
  login: 'login',
  register: 'register',
};

export const notFoundPath = '*';

export const adminRoutes = adminRouteGroups.flatMap((group) => group.routes);

export const allAdminSections = adminRoutes.filter((route) => !route.index);

export const adminProfileRoute = adminRoutes.find(
  (route) => route.path === '/admin/perfil',
);

