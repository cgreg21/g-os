// Built-in stopwatch, written as a GEF component (GTPL template + signals).
// g-os imports this module as widget.js and calls create(context) per instance.
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import {defineGosWidget, type StClutterNamespace, type StNamespace} from '../../lib/gef.js';
import StopwatchComponent from './stopwatch.component.js';
import renderStopwatch from './stopwatch.component.gtpl.js';

export const create = defineGosWidget({
    component: StopwatchComponent,
    render: renderStopwatch,
    St: St as unknown as StNamespace,
    clutter: Clutter as unknown as StClutterNamespace,
    // The header is the drag handle, as with api.card().
    dragHandle: root => (root as unknown as {get_first_child(): any}).get_first_child(),
});
