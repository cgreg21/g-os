import assert from 'node:assert/strict';
import {register} from 'node:module';
import test from 'node:test';

register('./support/fake-gi-loader.mjs', import.meta.url);
const {St} = await import('./support/fake-st.mjs?St');
const {create} = await import('../dist/widgets/stopwatch/widget.js');

const walk = actor => [actor, ...actor.get_children().flatMap(walk)];
const labels = actor => walk(actor).filter(item => item instanceof St.Label).map(item => item.text);

function createApi(initialState = {}) {
    let state = initialState;
    let now = 10_000;
    const watchers = [];
    const timers = [];
    const buttons = [];
    const api = {
        state: () => state,
        advance: milliseconds => {
            now += milliseconds;
            for (const callback of timers)
                callback();
        },
        buttons,
        getState: () => state,
        saveState: changes => {
            state = {...state, ...changes};
            for (const callback of watchers)
                callback(state);
        },
        watchState: callback => watchers.push(callback),
        every: (_milliseconds, callback) => timers.push(callback),
        wallTime: () => now,
        formatDuration: milliseconds => `${Math.floor(milliseconds / 1000)}s`,
        button: (icon, title, callback) => {
            const button = new St.Button({accessible_name: title, style_class: 'g-os-widget-button',
                child: new St.Icon({icon_name: icon})});
            button.connect('clicked', () => callback());
            buttons.push(button);
            return button;
        },
    };
    return api;
}

const context = (api, target = 'desktop', extra = {}) => ({
    target, api, config: {}, instance: {id: 'stopwatch-1'}, iconSize: 32, square: false, ...extra,
});
const find = (api, title) => api.buttons.find(button => button.accessible_name === title);

test('the GEF stopwatch keeps the api.card actor tree and style classes', () => {
    const api = createApi();
    const widget = create(context(api));
    const [header, body] = widget.actor.get_children();
    assert.equal(widget.actor.style_class, 'g-os-desktop-widget g-os-utility-widget stopwatch-widget');
    assert.equal(header.style_class, 'g-os-utility-header');
    assert.equal(widget.dragHandle, header);
    assert.equal(body.style_class, 'g-os-utility-body');
    assert.deepEqual(labels(widget.actor).slice(0, 2), ['Chronometre', '0s']);
    assert.deepEqual(api.buttons.map(button => button.accessible_name),
        ['Demarrer ou mettre en pause', 'Enregistrer un tour', 'Reinitialiser le chronometre']);
    assert.ok(api.buttons.every(button => walk(widget.actor).includes(button)), 'api.button actors are mounted in the card');
    widget.actor.destroy();
    widget.destroy();
});

test('the GEF stopwatch saves start, laps and reset in the widget state', () => {
    const api = createApi();
    const widget = create(context(api));
    const play = find(api, 'Demarrer ou mettre en pause');
    play.emit('clicked', 1);
    assert.equal(api.state().running, true);
    assert.equal(play.get_child().icon_name, 'media-playback-pause-symbolic');
    api.advance(3000);
    assert.ok(labels(widget.actor).includes('3s'));
    find(api, 'Enregistrer un tour').emit('clicked', 1);
    assert.deepEqual(api.state().laps, [3000]);
    assert.equal(api.state().lapCount, 1);
    assert.ok(labels(widget.actor).includes('Tour 1 : 3s'));
    play.emit('clicked', 1);
    assert.equal(api.state().running, false);
    assert.equal(api.state().elapsed, 3000);
    assert.equal(play.get_child().icon_name, 'media-playback-start-symbolic');
    find(api, 'Reinitialiser le chronometre').emit('clicked', 1);
    assert.deepEqual(api.state(), {elapsed: 0, running: false, startedAt: 13_000, laps: [], lapCount: 0});
    assert.ok(labels(widget.actor).includes('0s'));
    widget.actor.destroy();
    widget.destroy();
});

test('the GEF stopwatch restores a running state and follows external state changes', () => {
    const api = createApi({elapsed: 1000, running: true, startedAt: 9000, laps: [1000, 2000, 3000, 4000], lapCount: 6});
    const widget = create(context(api));
    assert.ok(labels(widget.actor).includes('2s'));
    assert.deepEqual(labels(widget.actor).filter(text => text.startsWith('Tour')), ['Tour 4 : 2s', 'Tour 5 : 3s', 'Tour 6 : 4s']);
    api.saveState({running: false, elapsed: 7000});
    assert.ok(labels(widget.actor).includes('7s'));
    widget.actor.destroy();
    widget.destroy();
});

test('the GEF stopwatch shows only the value in the Dock and an icon when square', () => {
    const api = createApi();
    const dock = create(context(api, 'dock'));
    const [header, body] = dock.actor.get_children();
    assert.equal(dock.actor.style_class, 'g-os-utility-widget g-os-utility-dock stopwatch-widget');
    assert.equal(header.visible, false);
    assert.equal(api.buttons.length, 0);
    assert.deepEqual(labels(body), ['0s']);
    assert.equal(walk(body).filter(item => item instanceof St.Button).length, 0);
    dock.actor.destroy();
    dock.destroy();
    const square = create(context(api, 'dock', {square: true}));
    const icons = walk(square.actor.get_children()[1]).filter(item => item instanceof St.Icon);
    assert.equal(icons.length, 1);
    const [icon] = icons;
    assert.deepEqual(labels(square.actor.get_children()[1]), []);
    assert.equal(icon.icon_name, 'appointment-soon-symbolic');
    assert.equal(icon.icon_size, 32);
    square.actor.destroy();
    square.destroy();
});
