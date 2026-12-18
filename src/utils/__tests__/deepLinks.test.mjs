import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_LINK_PREFIX,
  DEEP_LINK_SCREENS,
  WIDGET_LINKS,
} from '../../app/navigation/deepLinks.ts';

const configuredPaths = Object.values(DEEP_LINK_SCREENS).map((screen) =>
  typeof screen === 'string' ? screen : screen.path
);

describe('widget deep links', () => {
  it('points every widget button at a screen the navigator knows', () => {
    for (const url of Object.values(WIDGET_LINKS)) {
      assert.ok(url.startsWith(APP_LINK_PREFIX), url);
      const path = url.slice(APP_LINK_PREFIX.length).split('?')[0];
      assert.ok(configuredPaths.includes(path), `${url} has no screen`);
    }
  });

  it('starts voice only for autoStartVoice=1', () => {
    const { parse } = DEEP_LINK_SCREENS.SahabatWondr;
    assert.equal(parse.autoStartVoice('1'), true);
    assert.equal(parse.autoStartVoice('0'), false);
  });
});

describe('naraPromptLink', () => {
  it('opens chat with the prompt encoded', async () => {
    const { naraPromptLink } = await import('../../app/navigation/deepLinks.ts');
    const url = naraPromptLink('Transfer ke Siti 200rb');
    assert.equal(url, 'wondr://nara?initialPrompt=Transfer%20ke%20Siti%20200rb');
    assert.equal(new URL(url).searchParams.get('initialPrompt'), 'Transfer ke Siti 200rb');
  });
});
