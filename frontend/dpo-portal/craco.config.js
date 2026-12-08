const path = require('path');

module.exports = {
  webpack: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  jest: {
    configure: {
      moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
      transformIgnorePatterns: ['node_modules/(?!(react-markdown|remark-.*|micromark.*|mdast-.*|unist-.*|vfile.*|bail|trough|unified|is-plain-obj|decode-named-character-reference|character-entities|property-information|hast-.*|space-separated-tokens|comma-separated-tokens|html-url-attributes|devlop|zwitch|longest-streak|ccount|markdown-table|escape-string-regexp|trim-lines|estree-util-is-identifier-name|axios)/)'],
    },
  },
};
