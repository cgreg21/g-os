// GTPL templates are compiled by scripts/build.mjs into `<name>.gtpl.js` next to
// the compiled component, so TypeScript only sees their default export.
declare module '*.gtpl.js' {
    const render: import('gnome-extension-framework/runtime').GtplRenderFunction<any, any>;
    export default render;
}
