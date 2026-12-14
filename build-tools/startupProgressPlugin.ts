import type { Plugin } from 'vite';

/** Keep the loader independent of the module graph it is downloading. */
export function startupProgressPlugin(): Plugin {
  let worker = true;
  let standalone = false;
  return {
    name: 'startup-progress',
    enforce: 'post',
    apply: 'build',
    configResolved(config) {
      worker = !['android', 'ios', 'steam'].includes(config.env.VITE_APP_PLATFORM || '') && config.env.VITE_OFFLINE_DISTRIBUTABLE !== 'true';
      standalone = worker && config.env.VITE_ENABLE_DEBUG_FEATURES === 'true' && config.env.VITE_PAID_EDITION !== 'true';
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const html = bundle['index.html'];
        if (!html || html.type !== 'asset') throw new Error('Startup HTML is missing');
        const chunks = Object.values(bundle).filter(item => item.type === 'chunk');
        const entry = chunks.find(item => item.isEntry && item.name === 'index');
        const app = chunks.find(item => item.moduleIds.some(id => id.replaceAll('\\', '/').endsWith('/src/App.tsx')));
        const quiz = chunks.find(item => item.moduleIds.some(id => id.replaceAll('\\', '/').endsWith('/src/quiz-show/QuizShow.tsx')));
        if (!entry || !app) throw new Error('Startup entry or App chunk is missing');
        const resources = new Map<string, { url: string; bytes: number; style: boolean }>();
        const visit = (file: string) => {
          if (resources.has(file)) return;
          const item = bundle[file];
          if (!item || item.type !== 'chunk') return;
          resources.set(file, { url: `./${file}`, bytes: Buffer.byteLength(item.code), style: false });
          for (const dependency of item.imports) visit(dependency);
          const css = (item as typeof item & { viteMetadata?: { importedCss: Set<string> } }).viteMetadata?.importedCss;
          for (const file of css || []) {
            const asset = bundle[file];
            if (asset?.type === 'asset') resources.set(file, {
              url: `./${file}`, bytes: typeof asset.source === 'string' ? Buffer.byteLength(asset.source) : asset.source.byteLength, style: true,
            });
          }
        };
        visit(entry.fileName);
        // Only the loader and its CSS precede the read-only standalone checks.
        const entryResources = standalone ? [...resources.values()] : undefined;
        visit(app.fileName);
        const mainResources = [...resources.values()];
        resources.clear();
        visit(entry.fileName); if (quiz) visit(quiz.fileName);
        const config = JSON.stringify({ worker, entry: `./${entry.fileName}`, resources: mainResources, entryResources,
          ...(quiz ? { quizResources: [...resources.values()] } : {}) }).replaceAll('<', '\\u003c');
        let source = String(html.source);
        source = source.replace(/<script\b[^>]*\btype="module"[^>]*\bsrc="[^"]+"[^>]*><\/script>/g, '');
        source = source.replace(/<link\b[^>]*\brel="(?:modulepreload|stylesheet)"[^>]*>/g, '');
        html.source = source.replace('</head>', `<script type="application/json" id="startup-config">${config}</script>\n</head>`);
        if (standalone) {
          // iOS may capture install metadata before JavaScript executes.
          const pocket = String(html.source)
            .replace('<title>学習ローグ</title>', '<title>GAKURO POCKET</title>')
            .replace('id="shortcut-apple-title" name="apple-mobile-web-app-title" content="学習ローグ"', 'id="shortcut-apple-title" name="apple-mobile-web-app-title" content="GAKURO POCKET"')
            .replace(/(id="shortcut-manifest"[^>]*href=")[^"]+/, '$1./manifest-arduboy.webmanifest')
            .replace(/(id="shortcut-favicon"[^>]*href=")[^"]+/, '$1./shortcut-icons/arduboy-192.png')
            .replace(/(id="shortcut-touch-icon"[^>]*href=")[^"]+/, '$1./shortcut-icons/arduboy-180.png');
          this.emitFile({ type: 'asset', fileName: 'gakuro-pocket.html', source: pocket });
        }
      },
    },
  };
}
