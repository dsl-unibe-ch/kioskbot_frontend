import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

const base = process.argv.includes('dev') ? '' : process.env.BASE_PATH;
if (base && !base.startsWith('/')) {
	throw new Error('BASE_PATH must be empty or start with "/"');
}

export default defineConfig(({ command, mode }) => {
	const target = loadEnv(mode, process.cwd(), 'PUBLIC_').PUBLIC_API;
	if (command === 'serve' && !target) {
		throw new Error('PUBLIC_API must be set to the backend URL for the development proxy');
	}

	return {
		server: {
			proxy: target
				? {
						'^/__backend(?:/|$)': {
							target,
							changeOrigin: true,
							rewrite: (path) => path.replace(/^\/__backend(?=\/|$)/, ''),
							cookieDomainRewrite: '',
							cookiePathRewrite: { '/': '/', '*': '/__backend' },
							configure: (proxy) => {
								proxy.on('proxyReq', (proxyRequest, request) => {
									const { origin, host } = request.headers;
									if (host && (origin === `http://${host}` || origin === `https://${host}`)) {
										proxyRequest.removeHeader('origin');
									}
								});
							}
						}
					}
				: undefined
		},
		preview: { proxy: {} },
		plugins: [
			tailwindcss(),
			sveltekit({
				// Consult https://svelte.dev/docs/kit/integrations
				// for more information about preprocessors
				preprocess: vitePreprocess(),
				adapter: adapter({ fallback: '404.html' }),
				paths: {
					base: base === undefined ? undefined : base === '' ? '' : `/${base.slice(1)}`
				}
			}),
			paraglideVitePlugin({ project: './project.inlang', outdir: './src/lib/paraglide' })
		]
	};
});
