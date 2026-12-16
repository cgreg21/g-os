// Minimal in-memory St/Clutter stand-ins, enough to mount GEF widgets in Node tests.
const which = new URL(import.meta.url).search.slice(1);

class FakeActor {
    constructor(properties = {}) {
        this._children = [];
        this._handlers = new Map();
        this._nextId = 1;
        this._parent = null;
        this.destroyed = false;
        this.visible = true;
        Object.assign(this, properties);
    }

    set_property(name, value) { this[name] = value; }
    get_property(name) { return this[name]; }
    get_parent() { return this._parent; }
    get_children() { return [...this._children]; }
    get_first_child() { return this._children[0] ?? null; }
    get_n_children() { return this._children.length; }

    add_child(child) { this.insert_child_at_index(child, -1); }
    insert_child_at_index(child, index) {
        child._parent?.remove_child(child);
        child._parent = this;
        if (index < 0 || index >= this._children.length)
            this._children.push(child);
        else
            this._children.splice(index, 0, child);
    }
    insert_child_below(child, sibling) {
        const index = sibling ? this._children.indexOf(sibling) : -1;
        this.insert_child_at_index(child, index < 0 ? this._children.length : index);
    }
    insert_child_above(child, sibling) {
        const index = sibling ? this._children.indexOf(sibling) : -1;
        this.insert_child_at_index(child, index < 0 ? 0 : index + 1);
    }
    remove_child(child) {
        this._children = this._children.filter(item => item !== child);
        child._parent = null;
    }
    destroy_all_children() {
        for (const child of [...this._children])
            child.destroy();
    }

    connect(signal, callback) {
        const id = this._nextId++;
        this._handlers.set(id, [signal, callback]);
        return id;
    }
    disconnect(id) { this._handlers.delete(id); }
    emit(signal, ...args) {
        for (const [name, callback] of [...this._handlers.values()]) {
            if (name === signal)
                callback(this, ...args);
        }
    }
    destroy() {
        if (this.destroyed)
            return;
        for (const child of [...this._children])
            child.destroy();
        this._parent?.remove_child(this);
        this.destroyed = true;
        this.emit('destroy');
    }
    set_style(style) { this.style = style; }
    add_style_class_name(name) { this.style_class = [...new Set([...(this.style_class ?? '').split(/\s+/).filter(Boolean), name])].join(' '); }
    remove_style_class_name(name) { this.style_class = (this.style_class ?? '').split(/\s+/).filter(item => item && item !== name).join(' '); }
}

// St.Bin and St.Button hold a single child, like their native counterparts.
class FakeBin extends FakeActor {
    constructor(properties = {}) {
        const {child, ...rest} = properties;
        super(rest);
        if (child)
            this.set_child(child);
    }

    get child() { return this.get_child(); }
    set child(value) { this.set_child(value); }
    get_child() { return this._children[0] ?? null; }
    set_child(child) {
        for (const item of [...this._children])
            this.remove_child(item);
        if (child)
            this.add_child(child);
    }
}

export const St = {
    Widget: class Widget extends FakeActor {},
    BoxLayout: class BoxLayout extends FakeActor {},
    Label: class Label extends FakeActor {
        constructor(properties = {}) {
            super({text: '', ...properties});
            this.clutter_text = new FakeActor();
        }
    },
    Icon: class Icon extends FakeActor {},
    Bin: class Bin extends FakeBin {},
    Button: class Button extends FakeBin {},
    Entry: class Entry extends FakeActor {},
};

export const Clutter = {
    Orientation: {HORIZONTAL: 0, VERTICAL: 1},
    ActorAlign: {FILL: 0, START: 1, CENTER: 2, END: 3},
};

export default which === 'Clutter' ? Clutter : St;
export {FakeActor};
