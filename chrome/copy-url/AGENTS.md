After writing an approved bookmark plan, rename the completed temporary file
to `bookmark-plan.json` atomically in this directory. From this directory run
`open -g -a "Google Chrome" bookmark-plan-ready.html` once if Chrome is running.
Only open the marker, never the plan. The signal requests a check and does
not confirm success. Keep the plan and any temporary copies out of Git.
