import { styled } from '@vanilla-bean/components';
import { Create as BaseCreate } from '@vanilla-bean/web-game-framework/ui/GameRoom';

import { fantasyName } from './shared/names.js';
import { goldHeading } from './shared/ui.js';
import { href, paths } from './paths.js';

export default class Create extends styled(BaseCreate, goldHeading) {
	constructor(options, ...children) {
		super(
			{
				formData: { name: `${fantasyName()}'s Realm` },
				formInputs: [{ key: 'name', label: 'Realm Name', validate: value => (/\S/.test(value) ? null : 'Required') }],
				...options,
				toolbar: { heading: 'New Game', backText: 'Lobby', backHref: href(paths.hub), createText: 'Create' },
			},
			...children,
		);
	}
}
