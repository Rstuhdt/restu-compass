import security from 'eslint-plugin-security';

export default [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'dist_pwa/**',
      '.archive_legacy/**',
      'worker/node_modules/**',
      'worker/.wrangler/**',
      'backend/**'
    ]
  },
  {
    files: ['src/**/*.js', 'public/assets/js/**/*.js', 'worker/src/**/*.js', 'scripts/**/*.mjs', 'tests/**/*.mjs'],
    plugins: {
      security
    },
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'module'
    },
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'security/detect-eval-with-expression': 'error',
      'security/detect-new-buffer': 'error',
      'security/detect-non-literal-fs-filename': 'off',
      'security/detect-non-literal-regexp': 'off',
      'security/detect-object-injection': 'off',
      'security/detect-possible-timing-attacks': 'off',
      'security/detect-unsafe-regex': 'warn'
    }
  }
];
