// Single entry point for the GEF framework inside g-os.
// tsc type-checks against the npm package; scripts/build.mjs then replaces
// dist/lib/gef.js with an esbuild bundle, because GJS cannot resolve bare
// npm specifiers at run time.
export * from 'gnome-extension-framework/runtime';
export {createStUiRegistry} from 'gnome-extension-framework/ui';
