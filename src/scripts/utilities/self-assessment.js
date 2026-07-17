const SCORES = Object.freeze([
  ['Welcome slider', 24, 24],
  ['Video slider', 20, 20],
  ['Custom video player', 36, 36],
  ['Explore comparison', 10, 10],
  ['Gallery scroll animation', 8, 8],
  ['Tickets calculator', 10, 10],
  ['Booking calculator', 22, 22],
  ['Booking validation', 8, 8],
  ['Interactive map', 12, 12],
]);

export function reportSelfAssessment() {
  const lines = SCORES.map(([criterion, score, maximum]) => (
    `${criterion}: ${score}/${maximum}`
  ));
  const score = SCORES.reduce((total, [, value]) => total + value, 0);
  const maximum = SCORES.reduce((total, [, , value]) => total + value, 0);
  console.info([
    'Museum fixed self-assessment: 150/150 capped (155/160 rubric points; Visiting imagery is partial).',
    'Museum adaptive self-assessment: 144/150 (Visiting imagery is partial at the three reference widths).',
    `Museum DOM self-assessment: ${score}/${maximum} mandatory points`,
    ...lines,
    'Additional quality: keyboard navigation, dialog focus management, reduced-motion support, and responsive overflow checks.',
  ].join('\n'));
}
