import { createVuetify } from 'vuetify';
import 'vuetify/styles';
import { no, en } from 'vuetify/locale';
import { aliases, mdiIcons } from './icons';
import i18n from '../js/i18n';

export default createVuetify({
  // Built-in texts (table footers, "1-10 av 1 571") follow the site language.
  locale: {
    locale: i18n.global.locale === 'en' ? 'en' : 'no',
    fallback: 'en',
    messages: { no, en },
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi: mdiIcons },
  },
  theme: {
    themes: {
      light: {
        colors: {
          primary: '#3f72af',
          secondary: '#112d4e',
        },
      },
    },
  },
});
