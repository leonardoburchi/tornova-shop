import styles from "./timeline.module.css";

type Clip = {
  left: number;
  width: number;
  label: string;
  color: string;
  wave?: boolean;
  keyframes?: number[];
};

/** La timeline dell'app: righello coi cue, tracce, clip e keyframe. */
export function Timeline({
  cues,
  tracks,
}: {
  cues: { left: number; label: string; color: string }[];
  tracks: { name: string; kind: string; clips: Clip[] }[];
}) {
  const playhead = 29;

  return (
    <div className={styles.tl} aria-hidden="true">
      <div className={styles.ruler}>
        {Array.from({ length: 9 }, (_, i) => (i + 1) * 10).map((pct) => (
          <span key={pct}>
            <i className={styles.tick} style={{ left: `${pct}%` }} />
            <span className={styles.tickLabel} style={{ left: `${pct}%` }}>
              {`00:0${pct / 10}:00`}
            </span>
          </span>
        ))}
        {cues.map((cue) => (
          <span
            key={cue.label}
            className={styles.cue}
            style={{ left: `${cue.left}%`, background: cue.color }}
          >
            {cue.label}
          </span>
        ))}
      </div>

      {tracks.map((track) => (
        <div key={track.name} className={styles.track}>
          <div className={styles.head}>
            <b>{track.name}</b>
            <span>{track.kind}</span>
          </div>
          <div className={styles.lane}>
            <div className={styles.playhead} style={{ left: `${playhead}%` }} />
            {track.clips.map((clip) => (
              <div
                key={clip.label}
                className={styles.clip}
                style={{ left: `${clip.left}%`, width: `${clip.width}%`, background: clip.color }}
              >
                {clip.wave && <span className={styles.wave} />}
                <span className={styles.clipLabel}>{clip.label}</span>
                {clip.keyframes?.map((kf) => (
                  <i key={kf} className={styles.keyframe} style={{ left: `${kf}%` }} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
