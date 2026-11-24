// Tiny navigation hub so screens can switch screens without importing main.js (which would be circular).
// main.js fills in nav.go at boot.

export const nav = {
  go(_screen) { throw new Error('nav.go is not wired yet'); },
};
