/** Ortam ayarları (.env / .env.local). Bkz. .env.example */
export const AUTH_ENABLED = import.meta.env.VITE_AUTH_ENABLED === 'true';
export const PB_URL = (import.meta.env.VITE_PB_URL as string | undefined) || '';
export const LIVE = AUTH_ENABLED && !!PB_URL;
export const SITE_URL = 'https://gbntr.com';
export const CONTACT = {
  email: 'gbn@inovakademi.com',
  tel: '+90 (216) 709 73 32',
  telHref: 'tel:+902167097332',
  company: 'İnovakademi Eğitim ve Danışmanlık Hizmetleri Ltd. Şti.',
  instagram: 'https://www.instagram.com/gbnetworking/',
  kvkk: 'https://inovakademi.com/kvkk/',
};
