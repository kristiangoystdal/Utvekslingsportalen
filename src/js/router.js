// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router';
import Home from '../components/home/Home.vue';

const Exchanges = () => import('../components/exchanges/Exchanges.vue');
const Contact = () => import('../components/windows/Contact.vue');
const Account = () => import('../components/profile/Account.vue');
const Login = () => import('../components/profile/Login.vue');
const FAQ = () => import('../components/windows/FAQ.vue');
const Admin = () => import('../components/admin/Admin.vue');
const NotFound = () => import('../components/error/NotFound.vue');
const Courses = () => import('../components/courses/Courses.vue');
const Legal = () => import('../components/docs/Legal.vue');
const University = () => import('../components/universities/University.vue');
const Statistics = () => import('../components/statistics/Statistics.vue');
const BeforeYouGo = () => import('../components/beforeYouGo/BeforeYouGo.vue');
const Experiences = () => import('../components/experiences/Experiences.vue');
const DestinationPage = () => import('../components/destinations/DestinationPage.vue');
const DestinationIndex = () => import('../components/destinations/DestinationIndex.vue');
const CreateExperience = () => import('../components/experiences/CreateExperience.vue');
const EditExperience = () => import('../components/experiences/CreateExperience.vue');

import store, { authReadyPromise } from './store.js';
import { updatePageMeta, setCanonical } from './pageMeta.js';
import { safeRedirect } from './safeRedirect.js';

// Page title/description text lives in seo.json (no/en), keyed by route
// name, and is applied locale-aware in router.afterEach — see pageMeta.js.
const routes = [
  {
    path: '/',
    name: 'Home',
    component: Home,
  },

  {
    path: '/utvekslinger',
    name: 'Exchanges',
    component: Exchanges,
  },

  {
    path: '/min_utveksling',
    redirect: { path: '/profil', query: { tab: 'exchange' } },
  },

  // Old upload page, still listed in Google.
  {
    path: '/last_opp',
    redirect: { path: '/profil', query: { tab: 'exchange' } },
  },

  {
    path: '/kontakt',
    name: 'Contact',
    component: Contact,
  },

  {
    path: '/profil',
    name: 'Account',
    component: Account,
    meta: {
      requiresAuth: true,
    }
  },

  {
    path: '/logg_inn',
    name: 'Login',
    component: Login,
  },

  {
    path: '/admin',
    name: 'Admin',
    component: Admin,
    meta: {
      requiresAuth: true,
    }
  },

  {
    path: '/faq',
    name: 'FAQ',
    component: FAQ,
  },

  {
    path: '/erfaringer',
    name: 'Experiences',
    component: Experiences,
  },

  {
    path: '/erfaringer/:id',
    name: 'ExperienceDetail',
    component: Experiences,
  },

  {
    path: '/erfaringer/ny',
    redirect: '/profil',
  },

  {
    path: '/erfaringer/:id/rediger',
    name: 'EditExperience',
    component: EditExperience,
    meta: {
      requiresAuth: true,
    }
  },

  // Old address, kept so links and search results still work.
  {
    path: '/kurs',
    redirect: (to) => ({ path: '/fag', query: to.query, hash: to.hash }),
  },
  {
    path: '/fag',
    name: 'Courses',
    component: Courses,
  },
  {
    path: '/for-du-drar',
    name: 'BeforeYouGo',
    component: BeforeYouGo,
  },
  {
    path: '/statistikk',
    name: 'Statistics',
    component: Statistics,
  },
  {
    path: '/universitet/:country/:university',
    name: 'University',
    component: University,
  },
  { path: '/land', name: 'Countries', component: DestinationIndex },
  { path: '/land/:slug', name: 'Country', component: DestinationPage },
  { path: '/skole', name: 'Schools', component: DestinationIndex },
  { path: '/skole/:slug', name: 'School', component: DestinationPage },
  {
    path: '/terms_and_conditions',
    name: 'Terms and Conditions',
    component: Legal,
  },

  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound,
  }
];


const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (to.path === from.path) {
      return false;
    }

    const isExperienceNav = to.path.startsWith('/erfaringer') && from.path.startsWith('/erfaringer');
    if (isExperienceNav) return false;

    return { top: 0 };
  }
});

router.beforeEach(async (to, from, next) => {
  const needsAuthState = to.name === 'Admin' || to.name === 'Login' || to.matched.some(record => record.meta.requiresAuth);

  // Public routes (e.g. Home) don't need to wait on Firebase auth to resolve
  // before rendering — only routes whose navigation outcome depends on auth
  // state (protected routes, Admin, Login) do.
  if (!needsAuthState) {
    return next();
  }

  await authReadyPromise;

  const isAuthenticated = store.getters.isAuthenticated;
  const adminUserId = import.meta.env.VITE_ADMIN_USER_ID;
  const currentUserId = store.getters.user?.uid;

  if (to.name === 'Admin' && (!adminUserId || !isAuthenticated || String(currentUserId) !== String(adminUserId))) {
    return next({ name: 'Home' });
  }

  if (to.name === 'Login' && isAuthenticated) {
    return next(safeRedirect(to.query.redirect));
  }

  if (to.matched.some(record => record.meta.requiresAuth) && !isAuthenticated) {
    // Remember where they were going, e.g. /profil?tab=exchange, so the
    // exchange form still opens after logging in.
    return next({ name: 'Login', query: { redirect: to.fullPath } });
  }

  next();
});

// Page views are not sent from here: gtag("config") in consent.js counts the
// first load, and GA4 enhanced measurement counts history changes.
router.afterEach((to) => {
  updatePageMeta(to.name);
  setCanonical(to.path);
});

export default router;
