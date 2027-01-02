import { createNavigation } from 'next-intl/navigation';
import { locales } from './i18n';

export const { Link, redirect, usePathname, useRouter } = 
  createNavigation({
    locales,
    localePrefix: 'always',
    localeCookie: { maxAge: 60 * 60 * 24 * 365, path: '/' },
  });