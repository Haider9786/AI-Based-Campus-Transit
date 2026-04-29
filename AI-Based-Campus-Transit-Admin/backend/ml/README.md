# Advanced ML Modules

This directory contains the three FYP algorithms:

1. `predictive-maintenance/advancedMaintenanceModel.js`
2. `stop-suggestions/kmeansStopPlanner.js`
3. `route-optimization/routeOptimizer.js` (+ Python OR-Tools bridge)

## Required environment variables

- `GOOGLE_MAPS_API_KEY` (optional, preferred if available)
- `MAPBOX_API_KEY` (optional, used when Google key is not set)

If no traffic API key is provided, route optimization automatically uses a fallback synthetic traffic matrix.

## OR-Tools setup (Python bridge)

The route optimizer calls:

- `route-optimization/ortools_solver.py`

Install dependencies in your Python environment:

```bash
pip install ortools
```

If `ortools` is unavailable, the solver automatically falls back to a greedy heuristic.
