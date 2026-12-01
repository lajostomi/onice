// Things that last as long as one player is at the iPad (nothing here is saved).
import { resetStory } from './session.js';

export const player = {
  badgedIn: false,
  badgeIn() { this.badgedIn = true; },
  /** Back to the title: the next player has to badge in again and starts the story on Monday. */
  clockOut() { this.badgedIn = false; resetStory(); },
};
