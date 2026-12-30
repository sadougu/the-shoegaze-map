import js from '@eslint/js';
import globals from 'globals';

const HAND_WRITTEN_SCRIPTS = ['i18n.js', 'search.js', 'view.js', 'map.js', 'globe.js', 'app.js'];

const SHARED_GLOBALS = {
  I18N: 'readonly',
  LIBRARY: 'readonly',
  ATLAS: 'readonly',
  WORLD: 'readonly',
  RELIEF: 'readonly',
  SIMILAR: 'readonly',
  createSearch: 'readonly',
  createArtistSearch: 'readonly',
  createView: 'readonly',
  createMap: 'readonly',
  createGlobe: 'readonly',
  fold: 'readonly',
};

export default [
  {
    ignores: [
      'node_modules/**',
      'songs.js',
      'artists.js',
      'world.js',
      'relief.js',
      'similar/**',
      'assets/**',
      'relief/**',
    ],
  },
  {
    files: HAND_WRITTEN_SCRIPTS,
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        ...SHARED_GLOBALS,
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    files: ['i18n.js'],
    languageOptions: {
      globals: {
        I18N: 'off',
        module: 'readonly',
      },
    },
  },
  {
    files: ['search.js'],
    languageOptions: {
      globals: {
        createSearch: 'off',
        createArtistSearch: 'off',
        fold: 'off',
        module: 'readonly',
      },
    },
  },
  {
    files: ['view.js'],
    languageOptions: {
      globals: {
        createView: 'off',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^createView$' }],
    },
  },
  {
    files: ['map.js'],
    languageOptions: {
      globals: {
        createMap: 'off',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^createMap$' }],
    },
  },
  {
    files: ['globe.js'],
    languageOptions: {
      globals: {
        createGlobe: 'off',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^createGlobe$' }],
    },
  },
  {
    files: ['eslint.config.mjs'],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
];
