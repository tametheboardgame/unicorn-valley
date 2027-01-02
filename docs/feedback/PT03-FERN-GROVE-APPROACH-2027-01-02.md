# PT03 final integration — keep Fern's patrol clear of the Grove approach

Combined sixth native trace 53316773599 (artifact 18472414196) reproduced a real intermittent obstruction: a touch on the already-open painted Grove arch navigated towards it, but the unicorn stalled beside Fern's east patrol endpoint and remained in the Woods with Talk selected. This is not a closed lock, a missed tap, or a slow load. Fern stops moving near the player, and resident collision can cancel an obstructed pointer route.

Keep the same sole shared runtime Fern beside Lantern Clearing, moving between the existing west endpoint and (2850,800) on the painted path's north-west edge instead of (2980,820) beside the arch's direct approach. No change to quest, dialogue, triggers, gate, scene return, player collision or art.

The new test samples both the complete two-point patrol and three actual click navigation ingress paths (initial Lantern Clearing approach, patient light trail, and outside return point), proving more than the resident release distance of 108px clearance, static collision clearance and painted trail alignment. Existing real native Talk, Listen, lock, tree/heart/reward and touch arch→pool→return paths are retained unchanged for qualification.
