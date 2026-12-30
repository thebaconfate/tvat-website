import { cx } from "@/components/ui/cx";
import { GROUPS, type FlagImages, type GroupKey } from "./songGroups";
import styles from "./LanguagePicker.module.css";

type Props = {
  flagImages: FlagImages;
  onPick: (group: GroupKey) => void;
  /** How many songs of each language can still be asked. Leave out for no limit. */
  remaining?: Record<GroupKey, number>;
  selected?: GroupKey;
};

/** A button with a flag for each language. */
export default function LanguagePicker({
  flagImages,
  onPick,
  remaining,
  selected,
}: Props) {
  return (
    <div className={styles.languages}>
      {GROUPS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          className={cx(styles.language, selected === key && styles.selected)}
          disabled={remaining?.[key] === 0}
          onClick={() => onPick(key)}
        >
          <img src={flagImages[key]} alt="" />
          <span className={styles.name}>{label}</span>
          {remaining && (
            <span className={styles.remaining}>
              {remaining[key] === 0 ? "klaar" : `nog ${remaining[key]}`}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
