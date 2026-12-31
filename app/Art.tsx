export default function Art() {
  const blocks = [];
  for (let a = -10; a <= 10; a++)
    for (let b = -10; b <= 10; b++) {
      const x = 310 + (a - b) * 21,
        y = 198 + (a + b) * 11;
      if (x < 0 || x > 620 || y < 10 || y > 380) continue;
      const noise = (Math.sin(92 * a + 51 * b + 9) * 193 + 200) % 1;
      const spread = Math.exp(-((a * a + b * b) / 17));
      const h = Math.max(
        0,
        Math.round(9 * spread * (0.15 + noise * 0.85) + noise * 1.2 - 0.65),
      );
      const height = h * 18,
        top = y - height;
      const glow =
        h > 4 ? "#7deaff" : h > 2 ? "#399dff" : h ? "#2465ef" : "#153973";
      blocks.push(
        <g
          key={a + "," + b}
          opacity={Number(
            (h ? Math.min(1, 0.6 + spread) : 0.25 + noise * 0.37).toFixed(3),
          )}
          stroke="#659fff"
          strokeWidth=".65"
          strokeLinejoin="round"
        >
          {h > 0 && (
            <>
              <path
                fill="url(#left)"
                d={
                  "M" + (x - 19) + " " + top + "l19 10v" + height + "l-19 -10Z"
                }
              />
              <path
                fill="url(#right)"
                d={
                  "M" + (x + 19) + " " + top + "l-19 10v" + height + "l19 -10Z"
                }
              />
              {Array.from({ length: h - 1 }, (_, j) => (
                <path
                  key={j}
                  d={
                    "M" +
                    (x - 19) +
                    " " +
                    (top + 18 * (j + 1)) +
                    "l19 10 19 -10"
                  }
                  fill="none"
                  opacity=".65"
                />
              ))}
            </>
          )}
          <path
            fill={glow}
            stroke={h > 2 ? "#afeaff" : "#538aff"}
            d={"M" + x + " " + (top - 10) + "l19 10 -19 10 -19 -10Z"}
          />
        </g>,
      );
    }
  return (
    <svg className="art" aria-hidden viewBox="0 0 600 300">
      <defs>
        {[
          ["left", "#266dfb", "#07319e"],
          ["right", "#1040b7", "#061b5a"],
        ].map(([id, a, b]) => (
          <linearGradient id={id} key={id} x2="0" y2="1">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
      </defs>
      {Array.from({ length: 40 }, (_, i) => (
        <path
          key={i}
          stroke="#356bd6"
          opacity=".36"
          strokeWidth=".7"
          d={
            "M0 " +
            (i * 22 - 283) +
            "l600 314 M600 " +
            (i * 22 - 294) +
            "l-600 314"
          }
        />
      ))}
      {blocks}
      {[
        [135, 91],
        [269, 35],
        [432, 67],
        [501, 130],
        [90, 196],
        [395, 247],
        [535, 43],
        [205, 147],
      ].map(([x, y]) => (
        <path key={x} d={"M" + x + " " + y + "h8m-4 -4v8"} stroke="#9addff" />
      ))}
    </svg>
  );
}
