/** Reconstructed from the compiled CSS of the live deployment.
 *  The original tailwind.config was not shipped; these font stacks are the only
 *  theme overrides found in the output (.font-serif / .font-mono / .font-sans). */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["Papernotes", "DM Serif Display", "DM Serif Text", "serif"],
        mono: ["Departure Mono", "DM Mono", "ui-monospace", "monospace"],
        sans: ["DM Sans", "sans-serif"],
      },
    },
  },
  plugins: [],
};
