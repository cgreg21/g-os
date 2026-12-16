<!-- Same actors and style classes as api.card(), so widget.css and the g-os theme apply unchanged. -->
<Flex direction="column" [class]="cardClass()">
  <Flex class="g-os-utility-header" [visible]="desktop()">
    <StIcon icon-name="appointment-soon-symbolic" [icon-size]="16" />
    <StLabel class="g-os-utility-title" text="Chronometre" />
  </Flex>
  <Flex direction="column" class="g-os-utility-body" [x-expand]="true">
    @if (iconOnly()) {
      <StIcon icon-name="appointment-soon-symbolic" [icon-size]="context.iconSize" />
    } @else {
      <StLabel class="g-os-utility-value" [text]="format(elapsed())" />
    }
    @if (buttons.get(); as controls) {
      <Flex direction="column">
        <Flex>
          <StBin [child]="controls.play" />
          <StBin [child]="controls.lap" />
          <StBin [child]="controls.reset" />
        </Flex>
        <Flex direction="column">
          @for (lap of laps(); track $index) {
            <StLabel [text]="lap" />
          }
        </Flex>
      </Flex>
    }
  </Flex>
</Flex>
