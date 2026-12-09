import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      // Apostrophes and quotes in JSX text render correctly in React; escaping
      // them everywhere hurts readability without catching real bugs.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default eslintConfig;
