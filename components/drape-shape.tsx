/**
 * Fabric laid across the shoulders, drawn in a 400x240 box with the neckline at the top.
 * Fold shading is neutral black/white at low opacity so it never shifts the hue.
 */
const FABRIC = "M0 78C60 62 104 40 128 8c10 44 38 70 72 70s62-26 72-70c24 32 68 54 128 70v162H0z";

export function DrapeShape({ left, right = left, id }: { left: string; right?: string; id: string }) {
  return (
    <g>
      <clipPath id={`${id}-fabric`}><path d={FABRIC} /></clipPath>
      <g clipPath={`url(#${id}-fabric)`}>
        <rect width="200.5" height="240" fill={left} />
        <rect x="200" width="200" height="240" fill={right} />
        <g fill="none" strokeLinecap="round" strokeWidth="5">
          <path d="M96 60C120 130 130 180 118 250M304 60c-24 70-34 120-22 190M50 76c22 60 24 110 8 170M350 76c-22 60-24 110-8 170" stroke="#000" opacity=".07" />
          <path d="M108 54c26 74 36 126 26 196M292 54c-26 74-36 126-26 196" stroke="#FFF" opacity=".12" />
        </g>
        <path d="M128 8c10 44 38 70 72 70s62-26 72-70" fill="none" stroke="#000" strokeWidth="7" opacity=".08" />
      </g>
    </g>
  );
}
