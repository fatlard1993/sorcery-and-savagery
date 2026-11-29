import { Button, styled } from '@vanilla-bean/components';
import { enterGame } from '@vanilla-bean/web-game-framework/client';
import { ExitDialog } from '@vanilla-bean/web-game-framework/ui/GameRoom';
import { View } from '@vanilla-bean/web-game-framework/ui/layout';
import gameContext from '../shared/gameContext.js';
import { href, paths } from '../paths.js';
import { goldHeading } from '../shared/ui.js';
import Game from './Game.js';
import ResourceHUD from './ResourceHUD.js';
import createSocketRouter from './socketRouter/index.js';

export default class Play extends styled(View, goldHeading) {
	static schema = {
		gameId: {},
	};

	constructor(options, ...children) {
		super(
			{
				...options,
				toolbar: {
					heading: '',
					left: [
						new Button({
							content: 'Exit',
							onPointerPress: () => new ExitDialog({ gameId: gameContext.gameId, playerId: gameContext.playerId }),
						}),
					],
				},
			},
			...children,
		);
	}

	build() {
		super.build();
		this._init();
	}

	async _init() {
		const { gameId } = this.options;

		// A game before this one in the tab leaves nothing behind
		for (const collection of ['players', 'units', 'buildings', 'resources', 'selectedUnits']) {
			gameContext[collection].clear();
		}
		gameContext.selectedBuilding = null;
		gameContext.serverState = null;

		// The page says it's here as this tab's player in the game (each game remembers its own player, so another game in
		// this tab joins as someone new), and is sent the players again whenever they change
		// A game that's gone is said, its seat forgotten, and left for the hub (the framework's own)
		const { game, leave } = await enterGame(gameId, {
			home: href(paths.hub),
			onState: view => {
				this.showPlayers(view.players);
				// The whole world comes again with the first view after a lost connection: what changed while away is in it
				if (view.world) this.resync(view);
			},
			notMember: () => (window.location.href = href(paths.join, { gameId })),
		});

		if (!game) return;

		if (game.players.find(({ id }) => id === gameContext.playerId)?.choosingParty) {
			leave();
			window.location.href = href(paths.party, { gameId });
			return;
		}

		this.addCleanup('game', leave);
		// The map, units and buildings as fetched; they change from there by the game's broadcasts (socketRouter)
		gameContext.serverState = game;
		this._toolbar.options.heading = game.name;

		this.socketRouter = createSocketRouter();
		this.hud = new ResourceHUD({ appendTo: this._body });
		this.game = new Game({ appendTo: this._body });
	}

	// The map, units and buildings as the server has them now, drawn again from them: what the broadcasts carried while
	// this page was away is never lost. The first such view, as the page opens, is the one it was fetched with.
	resync(view) {
		if (!this.synced) {
			this.synced = true;

			return;
		}
		if (!this.game) return;

		for (const collection of ['units', 'buildings', 'resources', 'selectedUnits']) gameContext[collection].clear();
		gameContext.selectedBuilding = null;
		gameContext.serverState = { ...gameContext.serverState, ...view };
		this.game.destroy();
		this.socketRouter?.destroy();
		this.socketRouter = createSocketRouter();
		this.game = new Game({ appendTo: this._body });
	}

	// Each player as this page may see them: its own with resources and party, the others without
	showPlayers(players) {
		gameContext.players.clear();
		for (const player of players) gameContext.players.set(player.id, player);
		if (gameContext.serverState) gameContext.serverState.players = players;
		this.hud?.updateResources();
	}

	destroy() {
		this.game?.destroy();
		this.socketRouter?.destroy();
		super.destroy();
	}
}
