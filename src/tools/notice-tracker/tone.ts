import type { NoticeItemId, NoticeTrackerResult } from '../../engine/noticeTracker'

/**
 * The countdown's colour (round 3): done when the notice is served; amber only
 * when a task's date has passed and it is not ticked; otherwise neutral, so a
 * countdown with nothing late carries no warning sign.
 */
export function noticeTone(result: NoticeTrackerResult | null, done: readonly NoticeItemId[]): 'leaf' | 'amber' | 'neutral' {
  if (result == null) return 'neutral'
  if (result.served) return 'leaf'
  return result.milestones.some((m) => m.daysUntilDue < 0 && !done.includes(m.id)) ? 'amber' : 'neutral'
}
