---
name: Recharts axes must be direct children
description: Why the Overview bar charts once rendered empty, and the rule that prevents it
---
Recharts only reads XAxis/YAxis when they are direct children of the chart. Axes wrapped in a React fragment or a conditional fragment are ignored, so bars render as a thin strip or at the wrong scale.

**Why:** the first Overview build put axes in `<>...</>` behind a ternary and both charts drew almost nothing.
**How to apply:** when a chart switches layout (vertical vs horizontal), render two separate `<BarChart>` trees instead of swapping axes inside one.
