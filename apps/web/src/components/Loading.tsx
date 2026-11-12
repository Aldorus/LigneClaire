import { semanticColors } from '@ligne-claire/ui';

/**
 * Thin indeterminate loading bar — to place at the top of an area that
 * refreshes (map, list), to signal activity during the latency.
 */
export const LoadingBar = ({ visible = true }: { visible?: boolean }) => {
  return (
    <div
      className="lc-bar"
      style={{
        background: semanticColors.primarySoft,
        opacity: visible ? 1 : 0,
        transition: 'opacity .2s',
      }}
      aria-hidden={!visible}
    >
      <div className="lc-bar-fill" style={{ background: semanticColors.primary }} />
    </div>
  );
};
