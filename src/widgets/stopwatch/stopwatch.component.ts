import {Component, Input, effect, signal, type GosWidgetContext} from '../../lib/gef.js';

interface StopwatchState {
    readonly elapsed?: number;
    readonly running?: boolean;
    readonly startedAt?: number;
    readonly laps?: readonly number[];
    readonly lapCount?: number;
    readonly [key: string]: unknown;
}

@Component({selector: 'g-os-stopwatch', templateUrl: './stopwatch.component.gtpl'})
export default class StopwatchComponent {
    @Input() context!: GosWidgetContext<Readonly<Record<string, string | number | boolean>>, StopwatchState>;

    /** Wall clock, refreshed once per second while the widget lives. */
    readonly now = signal(0);
    // Inputs are set after construction, so derived values are methods: template
    // bindings and effects still re-run when the signals they read change.
    elapsed(): number {
        return this.elapsedAt(this.context.state.get(), this.now.get());
    }

    playIcon(): string {
        return this.context.state.get().running ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
    }

    laps(): string[] {
        const state = this.context.state.get();
        const visible = (state.laps || []).slice(-3);
        const first = (state.lapCount ?? state.laps?.length ?? 0) - visible.length + 1;
        return visible.map((time, index) => `Tour ${first + index} : ${this.format(time)}`);
    }

    /** Native St.Button actors from api.button (g-os style, tooltip and error reporting), or null in the Dock. */
    readonly buttons = signal<{play: unknown; lap: unknown; reset: unknown} | null>(null);

    onInit(): void {
        const {api} = this.context;
        this.now.set(api.wallTime());
        api.every(1000, () => this.now.set(api.wallTime()));
        if (this.compact())
            return;
        const play = api.button('media-playback-start-symbolic', 'Demarrer ou mettre en pause', () => this.toggle());
        this.context.scope.add(effect(() => {
            (play as unknown as {get_child(): {icon_name: string}}).get_child().icon_name = this.playIcon();
        }));
        this.buttons.set({
            play,
            lap: api.button('list-add-symbolic', 'Enregistrer un tour', () => this.lap()),
            reset: api.button('view-refresh-symbolic', 'Reinitialiser le chronometre', () => this.reset()),
        });
    }

    desktop(): boolean {
        return this.context.target === 'desktop';
    }

    compact(): boolean {
        return this.context.target === 'dock';
    }

    iconOnly(): boolean {
        return this.context.square && this.compact();
    }

    cardClass(): string {
        return this.desktop() ? 'g-os-desktop-widget g-os-utility-widget stopwatch-widget'
            : 'g-os-utility-widget g-os-utility-dock stopwatch-widget';
    }

    format(milliseconds: number): string {
        return this.context.api.formatDuration(milliseconds);
    }

    toggle(): void {
        const {api} = this.context;
        const state = this.context.state.get();
        const now = api.wallTime();
        this.context.state.set({...state, elapsed: this.elapsedAt(state, now), running: !state.running, startedAt: now});
    }

    lap(): void {
        const state = this.context.state.get();
        this.context.state.set({...state, laps: [...(state.laps || []), this.elapsedAt(state, this.context.api.wallTime())].slice(-5),
            lapCount: (state.lapCount ?? state.laps?.length ?? 0) + 1});
    }

    reset(): void {
        this.context.state.set({...this.context.state.get(), elapsed: 0, running: false, laps: [], lapCount: 0});
    }

    private elapsedAt(state: StopwatchState, now: number): number {
        return (state.elapsed || 0) + (state.running ? now - (state.startedAt ?? now) : 0);
    }
}
