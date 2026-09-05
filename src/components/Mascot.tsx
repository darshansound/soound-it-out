import cheer from "@/assets/mascot-cheer.png";
import star from "@/assets/mascot-star.png";
import think from "@/assets/mascot-think.png";
import wave from "@/assets/mascot-wave.png";

const POSES = { wave, cheer, star, think } as const;

export type MascotPose = keyof typeof POSES;

type Props = {
  pose?: MascotPose;
  /** Optional speech bubble text shown beside Ellie. */
  says?: string;
  size?: number;
  className?: string;
  bounce?: boolean;
};

/** Ellie the elephant — the app's guide. */
export function Mascot({ pose = "wave", says, size = 96, className = "", bounce = false }: Props) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <img
        src={POSES[pose]}
        alt="Ellie the elephant"
        width={size}
        height={size}
        loading="lazy"
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain drop-shadow-sm ${bounce ? "animate-bounce" : ""}`}
      />
      {says && (
        <p className="relative mb-3 max-w-[15rem] rounded-2xl rounded-bl-sm bg-card px-4 py-2 text-sm font-bold shadow-sm">
          {says}
        </p>
      )}
    </div>
  );
}
