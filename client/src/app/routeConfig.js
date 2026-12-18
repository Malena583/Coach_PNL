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
  publicGames: '/juegos',
  publicLibrary: '/biblioteca',
  publicCourses: '/cursos',
  publicServices: '/al-servicio',
  publicAgenda: '/agenda',
  techniqueDetail: 'tecnicas/:slug',
  mockupDetail: 'maquetas/:slug',
  gameDetail: 'juegos/:slug',
  libraryDetail: 'biblioteca/:slug',
  courseDetail: 'cursos/:slug',
  serviceDetail: 'al-servicio/:slug',
  clientCaseFile: '/mi-ficha',
  clientProfile: '/mi-perfil',
  clientInquiries: '/mis-consultas',
  clientCourses: '/mis-cursos',
  adminProfile: '/admin/perfil',
  adminUsers: '/admin/usuarios',
  adminInquiries: '/admin/consultas',
  adminTechniques: '/admin/tecnicas',
  adminMusic: '/admin/musica',
  adminMockups: '/admin/maquetas',
  adminGames: '/admin/juegos',
  adminLibrary: '/admin/biblioteca',
  adminCourses: '/admin/cursos',
  adminServices: '/admin/al-servicio',
  adminAgenda: '/admin/agenda',
  clientBookings: '/mis-reservas',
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
  { path: routePaths.publicGames.slice(1), label: 'Juegos', icon: Puzzle },
  {
    path: routePaths.publicLibrary.slice(1),
    label: 'Biblioteca',
    icon: Library,
  },
  { path: routePaths.publicCourses.slice(1), label: 'Cursos', icon: GraduationCap },
  { path: routePaths.publicServices.slice(1), label: 'Al servicio', icon: BookOpen },
  { path: routePaths.publicAgenda.slice(1), label: 'Agenda', icon: CalendarDays },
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
        path: routePaths.adminInquiries,
        label: 'Consultas',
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
      { path: routePaths.adminUsers, label: 'Usuarios', icon: Users },
      { path: routePaths.adminProfile, label: 'Mi perfil', icon: UserRound },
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
  (route) => route.path === routePaths.adminProfile,
);

