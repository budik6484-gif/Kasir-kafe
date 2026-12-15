import React from "react";
export function Cup({ logo = false }) {
  return (
    <svg
      aria-hidden="true"
      width={logo ? 48 : 184}
      viewBox={logo ? "29 22 110 92" : "0 0 180 144"}
      fill="none"
    >
      {!logo && (
        <>
          <ellipse cx="87" cy="116" rx="59" ry="7" fill="var(--pale)" />
          <g fill="#ffd38c" stroke="#d5955e" strokeWidth="1.2">
            <path d="M25 55q1 10 8 11-7 1-8 11-1-10-8-11 7-1 8-11M150 28q1 10 8 11-7 1-8 11-1-10-8-11 7-1 8-11" />
          </g>
          <path
            d="M46 41Q24 23 39 24Q43 24 45 29Q58 15 46 41M147 103Q140 83 151 93Q165 88 147 103"
            fill="var(--pink)"
          />
        </>
      )}
      <g
        stroke="#573831"
        strokeWidth={logo ? 5 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M110 62C146 44 147 92 112 90L113 81C134 80 131 60 115 72"
          fill="var(--pink)"
        />
        <path d="M42 54Q42 111 77 112H87Q119 109 119 54" fill="var(--pink)" />
        <ellipse cx="80.5" cy="54" rx="38.5" ry="11" fill="#fff9f2" />
        <ellipse
          cx="81"
          cy="56"
          rx="31"
          ry="7"
          fill="#ae704d"
          strokeWidth="2"
        />
        <path d="M68 81q1 7 2 0m24 0q1 7 2 0M77 86q5 7 10 0" />
        <path d="M52 69l2 8" stroke="white" />
      </g>
      <g fill="#ed838a">
        <ellipse cx="62" cy="88" rx="6" ry="3" />
        <ellipse cx="102" cy="88" rx="6" ry="3" />
      </g>
      <path fill="#ffdfbb" d="M81 60q-24-9-6-8l6 2q18-6 11 1z" />
      {!logo ? (
        <path
          stroke="#cba18c"
          strokeWidth="3"
          strokeLinecap="round"
          d="M69 35c-10-13 9-14 1-25M88 34q-5-5 1-11t1-12M104 38q-4-5 2-11"
        />
      ) : (
        <path
          fill="var(--accent)"
          d="M80 42Q58 28 73 25Q79 25 80 30Q89 19 94 28Q96 34 80 42"
        />
      )}
    </svg>
  );
}
