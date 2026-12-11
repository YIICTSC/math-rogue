type Lane = 0 | 1;
type CourseRally = { phase: 'read' | 'choose' | 'scored' | 'blocked'; defender: Lane; selected: Lane | null };
const RESULT_MS = 460;

/** Both input and rendering consume this same clock/state, with no aim or hit-window test. */
export function readCourseRally(tier: number, score: number, last: number, result: number, seed: number, target: number, now: number): CourseRally {
  const difficulty = tier <= 1 ? 0 : tier === 2 ? 1 : 2;
  const elapsed = last < 0 ? now : now - last - RESULT_MS;
  const phase = result < 0 ? 'blocked'
    : result > 0 || last >= 0 && elapsed < 0 ? 'scored'
      : elapsed < [400, 570, 780][difficulty] ? 'read' : 'choose';
  const answered = phase === 'scored' || phase === 'blocked';
  const ball = phase === 'scored' ? score - 1 : score;
  let defender = ((seed >>> (ball % 16)) ^ (ball & 1)) & 1;
  // Readable guarantee: before the third ball, at least one side switch.
  if (ball === 1) defender = 1 - (seed & 1);
  // One initial feint only, before the cue; once open never switch on input.
  if (difficulty === 2 && phase === 'read' && elapsed < 440) defender = 1 - defender;
  return { phase, defender: defender as Lane, selected: answered ? target as Lane : null };
}

export const pickCourse = (course: CourseRally, lane: Lane) => course.phase === 'choose' && lane !== course.defender;
