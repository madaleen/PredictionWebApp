//  @ts-check

import { tanstackConfig } from "@tanstack/eslint-config";

export default [
  {
    ignores: [".output/**", "node_modules/**", "dist/**", "eslint.config.js"],
  },
  ...tanstackConfig,
  {
    rules: {
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/consistent-type-imports": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      "import/consistent-type-specifier-style": "off",
      "import/order": "off",
      "sort-imports": "off",
    },
  },
];
