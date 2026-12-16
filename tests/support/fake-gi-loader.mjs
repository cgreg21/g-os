// Node module hooks for tests: resolves gi:// imports to the fake St/Clutter in fake-st.mjs.
const fake = new URL('./fake-st.mjs', import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
    if (specifier === 'gi://St' || specifier === 'gi://Clutter')
        return {url: `${fake}?${specifier.slice(5)}`, shortCircuit: true};
    return nextResolve(specifier, context);
}
