import { href, pathsWith } from '@vanilla-bean/web-game-framework/client';

/** The game's routes: the framework's, with this game's home and the screen where a starting party is chosen */
export const paths = pathsWith({ home: '/', party: '/party/:gameId' });

export { href };
