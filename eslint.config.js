// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/*",
      "android/*",
      "ios/*",
      "apps/*", // the website and admin dashboard have their own setups
      "supabase/functions/*", // Deno, not React Native
      "modules/*/ios/*",
    ],
  },
  {
    rules: {
      // The code base writes Array<T> for anything non-trivial and T[] for simple lists; both read fine.
      "@typescript-eslint/array-type": "off",
      // Apostrophes and quotes inside <Text> are plain characters in React Native, not HTML entities.
      "react/no-unescaped-entities": "off",
    },
  },
  {
    // Jest: mocks are set up before the module under test is loaded, often with require() inside
    // jest.isolateModules, so imports cannot always come first.
    files: ["**/__tests__/**", "**/*.test.ts", "**/*.test.tsx", "jest.globalSetup.js"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      "import/first": "off",
    },
  },
]);
