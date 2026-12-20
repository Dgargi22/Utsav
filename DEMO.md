# UTSAV 3-Minute Demo

## 0:00 - Start in local mode

1. Open `/`.
2. Explain that UTSAV uses one shared venue graph and a JavaScript simulation engine.
3. Choose **Explore festivals**.

## 0:25 - Christmas market

1. Open the Christmas organizer view.
2. Start the simulation and raise the visitor count if desired.
3. Pause, resume and reset to show the control loop.
4. Select a pathway on the 2D map and close it. Show the closure state and reopen it.
5. Switch to the visitor view, select a destination and compare shortest versus recommended routing.

## 1:20 - New Year celebration

1. Switch to the New Year festival.
2. Start the simulation and choose the countdown surge scenario.
3. Show live crowd metrics, queue activity and congestion colors.
4. Use the visitor view to choose a source and destination, then enable step-free routing.
5. Show an exit or first-aid shortcut where the venue graph provides one.

## 2:10 - Analytics and recommendations

1. Open Analytics and run the baseline/optimized comparison.
2. Explain that the values are calculated from the current venue and scenario.
3. Export CSV and JSON.
4. Open Recommendations. Request local recommendations and explain the priority cards.
5. In local mode, cloud availability is intentionally not requested; AWS mode only uses Bedrock when configured.

## 2:45 - Interactive 2D festival map

1. Open the organizer or visitor dashboard for Christmas or New Year.
2. Show route markers, crowd density, closures and the interactive map controls.
3. Finish by emphasizing that the JavaScript simulation engine drives the map.
