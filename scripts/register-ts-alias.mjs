import { register } from 'node:module';

register('./ts-alias-loader.mjs', import.meta.url);

// The node suite exercises the mock adapter and its demo period, which only exist in mock mode;
// the app itself defaults to the live backend (src/config/env.ts).
process.env.EXPO_PUBLIC_USE_MOCK_API ??= 'true';
