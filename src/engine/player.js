// Things that last as long as the game is open (nothing here is saved).
export const player = {
  badgedIn: false,
  badgeIn() { this.badgedIn = true; },
};
