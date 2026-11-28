// Native ESLint flat config (Next 16 removed `next lint` and ships
// flat-config exports; no more @eslint/eslintrc shim is needed).
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "out/**", "build/**"] },
  ...coreWebVitals,
  ...typescript,
];

export default config;
