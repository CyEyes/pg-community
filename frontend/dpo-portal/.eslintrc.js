module.exports = {
  extends: ['react-app', 'react-app/jest'],
  rules: {
    // Treat these as warnings instead of errors during development
    '@typescript-eslint/no-unused-vars': ['warn', {
      varsIgnorePattern: '^_',
      argsIgnorePattern: '^_',
      ignoreRestSiblings: true
    }],
    'react-hooks/exhaustive-deps': 'warn',
    'import/no-anonymous-default-export': 'warn',
    'jsx-a11y/no-redundant-roles': 'warn',
    // No HTML from strings (Row 76/78): build React elements or DOM nodes instead.
    'react/no-danger': 'error',
    'no-restricted-properties': ['error',
      { property: 'innerHTML', message: 'Do not write HTML from strings: build nodes (textContent / React elements). See changenotes/2026-11-02-eslint-no-danger.md.' },
      { property: 'outerHTML', message: 'Do not write HTML from strings: build nodes (textContent / React elements).' },
      { property: 'insertAdjacentHTML', message: 'Do not write HTML from strings: build nodes (textContent / React elements).' },
    ],
  }
};